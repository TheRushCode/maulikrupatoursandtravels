import { after, before } from 'node:test';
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

export const ownerPassword = randomUUID();
let db, api, directory, uri;
export let base;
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
