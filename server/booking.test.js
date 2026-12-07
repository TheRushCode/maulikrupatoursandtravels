import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { base, ownerPassword } from './localTestServer.js';

function request(endpoint, method = 'GET', body, token, requestKey) {
  return fetch(base + '/api' + endpoint, { method, headers: {
    'Content-Type': 'application/json', ...(requestKey && { 'Idempotency-Key': requestKey }), ...(token && { Authorization: 'Bearer ' + token }),
  }, body: body && JSON.stringify(body) });
}
test('customer quote, owner workflow, public calendar and fleet updates', async () => {
  const fleet = await (await request('/vehicles')).json();
  assert.equal(fleet.length, 2);
  const { default: mongoose } = await import('mongoose');
  await mongoose.connection.collection('vehicles').deleteOne({ id: 'force-cruiser' });
  assert.equal((await request('/admin/vehicles/force-cruiser', 'POST', {})).status, 401);
  const setupLogin = await request('/auth/login', 'POST', { password: ownerPassword });
  const { token: setupToken } = await setupLogin.json();
  assert.equal((await request('/admin/vehicles/force-cruiser', 'POST', {}, setupToken)).status, 200);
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
