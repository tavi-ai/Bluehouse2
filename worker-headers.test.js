import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

async function call(path, options = {}) {
  return worker.fetch(new Request(`https://clinic.example${path}`, options), {});
}

test('security headers are present on success and error responses', async () => {
  const responses = [
    await call('/api/auth/request-link', { method: 'POST' }),
    await call('/api/not-a-route')
  ];
  for (const response of responses) {
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(response.headers.get('content-security-policy') || '', /default-src 'self'/);
    assert.match(response.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
  }
});

test('API responses are not cacheable', async () => {
  const response = await call('/api/auth/request-link', { method: 'POST' });
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('Worker does not grant permissive cross-origin browser access', async () => {
  const response = await call('/api/auth/request-link', {
    method: 'POST',
    headers: { origin: 'https://attacker.example' }
  });
  assert.equal(response.status, 403);
  assert.equal(response.headers.get('access-control-allow-origin'), null);
  assert.equal(response.headers.get('access-control-allow-credentials'), null);
});

test('unknown API paths fail closed', async () => {
  const response = await call('/api/admin/export-all');
  assert.equal(response.status, 503);
});

test('public API does not expose an unauthenticated staff endpoint', async () => {
  const response = await call('/api/staff/users');
  assert.equal(response.status, 404);
});
