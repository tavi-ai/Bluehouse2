import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

const env = {};
async function request(path, { method = 'GET', headers = {}, body } = {}) {
  return worker.fetch(new Request(`https://clinic.example${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  }), env);
}

test('legacy email-link endpoints cannot issue owner sessions', async () => {
  for (const path of ['/api/auth/request-link', '/api/auth/verify-link']) {
    const response = await request(path, { method: 'POST', body: { email: 'owner@example.com', token: 'a'.repeat(64) } });
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /stronger authentication/i);
    assert.equal(response.headers.get('set-cookie'), null);
  }
});

test('admin APIs remain closed even if a legacy session cookie is supplied', async () => {
  const response = await request('/api/admin/appointments', {
    headers: { cookie: '__Host-bluehouse_session=' + 'a'.repeat(64) }
  });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, 'Protected clinic operations are not enabled.');
});

test('admin session endpoint never reports an authenticated owner', async () => {
  const response = await request('/api/admin/session', {
    headers: { cookie: '__Host-bluehouse_session=' + 'a'.repeat(64) }
  });
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { authenticated: false, reason: 'Owner authentication is not enabled.' });
});

test('logout clears any legacy cookie without requiring a database', async () => {
  const response = await request('/api/admin/logout', { method: 'POST' });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
});

test('feedback submission is disabled at the Worker boundary', async () => {
  const response = await request('/api/feedback', {
    method: 'POST', body: { firstName: 'Sample', rating: 5, message: 'Sample feedback', publishConsent: true }
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /privacy, consent and abuse-prevention/i);
});

test('cross-origin authentication requests are rejected before processing', async () => {
  const response = await request('/api/auth/request-link', {
    method: 'POST', headers: { origin: 'https://attacker.example' }, body: { email: 'owner@example.com' }
  });
  assert.equal(response.status, 403);
});

test('appointment submission is rejected before patient fields are parsed', async () => {
  const response = await request('/api/appointments', { method: 'POST', body: { name: 'Sample Patient', phone: '+234000000000', email: 'sample@example.com' } });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /booking is being prepared/i);
});
