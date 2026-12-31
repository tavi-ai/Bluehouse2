import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const port = 31873;
const base = `http://127.0.0.1:${port}`;

test('local prototype refuses patient-data writes and disables shared-key staff APIs', async t => {
  const child = spawn(process.execPath, ['server.cjs'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: String(port), ADMIN_KEY: 'this-legacy-key-must-not-enable-the-desk' },
    stdio: 'ignore'
  });
  t.after(() => child.kill('SIGTERM'));

  let ready = false;
  for (let i = 0; i < 40; i++) {
    if (child.exitCode !== null) break;
    try {
      const response = await fetch(`${base}/api/health`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(100);
  }
  assert.equal(ready, true, 'prototype server should start on loopback');

  const booking = await fetch(`${base}/api/appointments`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Demo Patient' })
  });
  assert.equal(booking.status, 503);

  const feedback = await fetch(`${base}/api/feedback`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ firstName: 'Demo', rating: 5, message: 'Sample feedback' })
  });
  assert.equal(feedback.status, 503);

  const staff = await fetch(`${base}/api/staff/appointments`, { headers: { 'x-admin-key': 'this-legacy-key-must-not-enable-the-desk' } });
  assert.equal(staff.status, 501);

  const page = await fetch(`${base}/staff`);
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Staff access is not available yet/);
  assert.doesNotMatch(html, /ADMIN_KEY|Staff access key/i);
});
