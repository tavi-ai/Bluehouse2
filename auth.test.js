import test from 'node:test';
import assert from 'node:assert/strict';
import { randomToken, sha256, safeEqual, cookieValue, sessionCookie, clearSessionCookie } from '../src/auth.js';

test('login tokens are cryptographically random-looking and 256 bits', () => {
  const token = randomToken();
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.notEqual(token, randomToken());
});
test('SHA-256 hashes are deterministic and do not expose the input', async () => {
  const hash = await sha256('example-token');
  assert.equal(hash, await sha256('example-token'));
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, 'example-token');
});
test('constant-time comparison accepts equal strings and rejects mismatches', () => {
  assert.equal(safeEqual('abc123', 'abc123'), true);
  assert.equal(safeEqual('abc123', 'abc124'), false);
  assert.equal(safeEqual('abc', 'abcd'), false);
});
test('cookie parser reads named cookie without matching partial names', () => {
  assert.equal(cookieValue('other=x; __Host-bluehouse_session=abc123', '__Host-bluehouse_session'), 'abc123');
  assert.equal(cookieValue('__Host-bluehouse_session_extra=no', '__Host-bluehouse_session'), '');
});
test('session cookie is HttpOnly, Secure and SameSite Strict', () => {
  const value = sessionCookie('a'.repeat(64), 28800);
  assert.match(value, /HttpOnly/); assert.match(value, /Secure/); assert.match(value, /SameSite=Strict/);
  assert.match(clearSessionCookie(), /Max-Age=0/);
});
