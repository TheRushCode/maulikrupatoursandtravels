import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import mongoose from 'mongoose';

const ownerPassword = randomUUID();
let db, api, directory, base, uri;
async function freePort() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  return port;
}
function launch(command, args, env = process.env) {
  const child = spawn(command, args, { env, windowsHide: true, stdio: 'ignore' });
  return child;
}
async function stop(child) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill();
  await exited;
}
before(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'sahyadri-test-'));
  const mongoPort = await freePort();
  uri = 'mongodb://127.0.0.1:' + mongoPort + '/travel_test';
  db = launch('mongod', ['--replSet', 'testset', '--dbpath', directory, '--bind_ip', '127.0.0.1', '--port', String(mongoPort)]);
  await once(db, 'spawn');
  await mongoose.connect(uri + "?directConnection=true", { serverSelectionTimeoutMS: 20000 });
  await mongoose.connection.db.admin().command({ replSetInitiate: { _id: 'testset', members: [{ _id: 0, host: '127.0.0.1:' + mongoPort }] } });
  for (let i = 0; i < 100; i++) {
    if ((await mongoose.connection.db.admin().command({ hello: 1 })).isWritablePrimary) break;
    await delay(100);
  }
  const port = await freePort();
  base = 'http://127.0.0.1:' + port;
  api = launch(process.execPath, [path.join(import.meta.dirname, 'server.js')], {
    ...process.env, NODE_ENV: 'test', SEED_TEST_FLEET: 'true', MONGO_URI: uri, JWT_SECRET: randomUUID(), ADMIN_PASSWORD: ownerPassword, PORT: String(port),
  });
  await once(api, 'spawn');
  for (let i = 0; i < 100; i++) {
    if (api.exitCode !== null) throw new Error('API exited during startup');
    if (await fetch(base + '/api/health').then(r => r.ok).catch(() => false)) return;
    await delay(100);
  }
  throw new Error('API readiness timed out');
});
after(async () => {
  await stop(api);
  await mongoose.disconnect();
  await stop(db);
  if (directory) {
    const target = path.resolve(directory);
    assert.equal(path.dirname(target), path.resolve(tmpdir()));
    assert.match(path.basename(target), /^sahyadri-test-/);
    await rm(target, { recursive: true, force: true, maxRetries: 5 });
  }
});
function request(endpoint, method = 'GET', body, token, requestKey) {
  return fetch(base + '/api' + endpoint, { method, headers: {
    'Content-Type': 'application/json', ...(requestKey && { 'Idempotency-Key': requestKey }), ...(token && { Authorization: 'Bearer ' + token }),
  }, body: body && JSON.stringify(body) });
}
test('customer quote, owner workflow, public calendar and fleet updates', async () => {
  const fleet = await (await request('/vehicles')).json();
  assert.equal(fleet.length, 2);
  const input = { vehicleId: 'force-cruiser', tripType: 'round_trip', startDate: '2099-06-01',
    returnDate: '2099-06-02', passengers: 4, estimatedKm: 100, customerName: 'Test Guest',
    customerPhone: '9000000000', pickupLocation: 'Pune', destination: 'Nashik' };
  const key = randomUUID();
  const race = await Promise.all([1,2].map(() => request('/bookings', 'POST', { ...input, startDate: '2099-08-01', returnDate: '2099-08-03' })));
  assert.deepEqual(race.map(r => r.status).sort(), [201, 409]);
  const submitted = await request('/bookings', 'POST', input, undefined, key);
  assert.equal(submitted.status, 201);
  const booking = await submitted.json();
  assert.equal(booking.totalEstimatedFare, 11800);
  assert.equal(booking.billableKm, 600);
  const tracked = await request('/tracking', 'POST', { code: booking.trackingCode });
  assert.equal(tracked.status, 200);
  const summary = await tracked.json();
  assert.equal(summary.status, 'pending');
  assert.equal(summary.customerPhone, undefined);
  assert.equal((await request('/tracking', 'POST', { code: booking.id })).status, 404);
  assert.equal((await request('/bookings', 'POST', { ...input, passengers: 3 }, undefined, key)).status, 409);
  const retry = await request('/bookings', 'POST', input, undefined, key);
  assert.equal((await retry.json()).id, booking.id);
  assert.equal(booking.requestKey, undefined);
  assert.equal((await request('/bookings', 'POST', { ...input, totalEstimatedFare: 100 })).status, 409);
  assert.equal((await request('/bookings', 'POST', { ...input, passengers: 13 })).status, 400);
  assert.equal((await request('/bookings')).status, 401);
  const login = await request('/auth/login', 'POST', { password: ownerPassword });
  const { token } = await login.json();
  assert.ok(token);
  const bookings = await (await request('/bookings', 'GET', undefined, token)).json();
  assert.equal(bookings.length, 2);
  assert.equal(bookings[0].id, booking.id);
  const updated = await request('/bookings/' + booking.id, 'PATCH', { status: 'confirmed' }, token);
  assert.equal((await updated.json()).status, 'confirmed');
  const block = { vehicleId: input.vehicleId, date: input.startDate, reason: 'Private owner note' };
  assert.equal((await request('/blocked-dates', 'POST', block, token)).status, 409);
  assert.equal((await request('/bookings/' + booking.id, 'PATCH', { status: 'cancelled' }, token)).status, 200);
  assert.equal((await request('/bookings/' + booking.id, 'PATCH', { status: 'confirmed' }, token)).status, 409);
  assert.equal((await request('/blocked-dates', 'POST', block, token)).status, 201);
  const publicDates = await (await request('/blocked-dates')).json();
  assert.deepEqual(publicDates, [{ vehicleId: input.vehicleId, date: input.startDate }]);
  const privateDates = await (await request('/admin/blocked-dates', 'GET', undefined, token)).json();
  assert.equal(privateDates[0].reason, block.reason);
  const availability = await request('/availability?vehicleId=force-cruiser&startDate=2099-08-02&returnDate=2099-08-02');
  assert.deepEqual(await availability.json(), { available: false });
  assert.equal((await request('/vehicles/' + input.vehicleId, 'PUT', { status: 'maintenance' }, token)).status, 409);
  const winner = await race.find(r => r.status === 201).json();
  await request('/bookings/' + winner.id, 'PATCH', { status: 'cancelled' }, token);
  await request('/vehicles/' + input.vehicleId, 'PUT', { status: 'maintenance' }, token);
  assert.equal((await request('/bookings', 'POST', input)).status, 400);
  assert.equal((await request('/bookings/' + booking.id, 'DELETE', undefined, token)).status, 200);
  const manual = { ...input, vehicleId: 'tempo-traveller' };
  assert.equal((await request('/admin/bookings', 'POST', manual)).status, 401);
  const recorded = await request('/admin/bookings', 'POST', manual, token);
  assert.equal(recorded.status, 201);
  assert.equal((await recorded.json()).source, 'owner');
  assert.equal((await request('/auth/logout', 'POST', {}, token)).status, 204);
  assert.equal((await request('/bookings', 'GET', undefined, token)).status, 401);
});
