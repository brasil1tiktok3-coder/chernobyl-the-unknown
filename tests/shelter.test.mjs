import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true }
});
after(() => server.close());

const { getShelterAction } = await server.ssrLoadModule('/src/shelter.ts');

test('enter only when close to the door', () => {
  assert.equal(getShelterAction(false, 0), 'enter');
  assert.equal(getShelterAction(false, 5.99), 'enter');
  assert.equal(getShelterAction(false, 6), null);
  assert.equal(getShelterAction(false, 20), null);
});

test('leave from anywhere inside the shelter', () => {
  assert.equal(getShelterAction(true, 0), 'leave');
  assert.equal(getShelterAction(true, 20), 'leave');
});
