import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('public contact configuration contains the clinic-approved public contact details', () => {
  const source = read('public/clinic-config.js');
  const context = { window: {} };
  vm.runInNewContext(source, context);
  assert.equal(context.window.BLUEHOUSE_CONFIG.whatsappNumber, '2348060606287');
  assert.equal(context.window.BLUEHOUSE_CONFIG.clinicPhone, '2348060606287');
  assert.equal(context.window.BLUEHOUSE_CONFIG.streetAddress, 'No. 34 Warri/Sapele Road, Uvwie LGA, Delta State, Nigeria');
  assert.match(context.window.BLUEHOUSE_CONFIG.openingHoursText, /8:00 AM/);
  assert.equal(context.window.BLUEHOUSE_CONFIG.doctorDisplayName, 'Dr. Ovie Edemadide');
});

test('homepage includes local search metadata and a descriptive page title', () => {
  const html = read('public/index.html');
  assert.match(html, /Bluehouse Clinic \| Uvwie, Warri, Delta State/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /name="description"/);
  assert.match(html, /Warri\/Sapele Road/);
});

test('the exact clinic phone, street address and opening time are published', () => {
  const html = read('public/index.html');
  assert.match(html, /No\. 34 Warri\/Sapele Road/);
  assert.match(html, /Uvwie LGA, Delta State, Nigeria/);
  assert.match(html, /0806 060 6287/);
  assert.match(html, /tel:\+2348060606287/);
  assert.match(html, /Opens at <strong>8:00 AM<\/strong>/);
  assert.match(html, /data-phone/);
  assert.match(html, /data-whatsapp/);
});

test('enquiry opens WhatsApp without collecting patient information or claiming to book', () => {
  const html = read('public/index.html');
  const app = read('public/app.js');
  assert.match(html, /Message the clinic/);
  assert.match(html, /Opening time: 8:00 AM/);
  assert.match(app, /https:\/\/wa\.me\//);
  assert.match(app, /encodeURIComponent\(message\)/);
  assert.doesNotMatch(app, /FormData|fetch\(.*appointments/);
  assert.doesNotMatch(html, /<form|<input|<textarea/);
  assert.doesNotMatch(html, /appointment confirmed|booking confirmed/i);
});

test('doctor identity and clinic-approved experience wording are displayed without invented qualifications', () => {
  const html = read('public/index.html');
  assert.match(html, /Dr\. Ovie <span>Edemadide<\/span>/);
  assert.match(html, /reliably certified medical practitioner with over 20 years of experience/);
  assert.doesNotMatch(html, /MBBS\s*[·-]|MDCN\s*[·-]|specialist in|consultant cardiologist/i);
});

test('unconfirmed clinical services, fabricated testimonials and unreviewed health articles are not published', () => {
  const html = read('public/index.html');
  assert.doesNotMatch(html, /General medicine|Routine check-ups|Blood pressure & sugar|Follow-up visits/);
  assert.doesNotMatch(html, /patient review|five stars|★★★★★|testimonial/i);
  assert.doesNotMatch(html, /Hypertension|Malaria|Blood glucose|WHO health information/);
  assert.match(html, /ask about the care available/);
});

test('site avoids external font dependencies and links to the supplied address', () => {
  const html = read('public/index.html');
  const css = read('public/styles.css');
  const server = read('server.cjs');
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.doesNotMatch(css, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.doesNotMatch(server, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.match(html, /Open directions/);
  assert.match(html, /google\.com\/maps\/search/);
});

test('the visual system avoids stock clinic images and excessive decorative card patterns', () => {
  const html = read('public/index.html');
  const css = read('public/styles.css');
  assert.doesNotMatch(html, /clinic-reception\.webp|clinic-consultation\.webp|<img\b/i);
  assert.match(html, /PORTRAIT TO BE ADDED/);
  assert.match(html, /LOCATION ILLUSTRATION · NOT A LIVE MAP/);
  assert.doesNotMatch(html, /✨|🌟|💙|🩺|🚀/u);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /:focus-visible/);
  assert.doesNotMatch(css, /font-style:italic/);
});

test('marketing-only Cloudflare config has no backend or database binding', () => {
  const config = read('wrangler.marketing.toml');
  assert.match(config, /name = "bluehouse-clinic-site"/);
  assert.match(config, /directory = "\.\/public"/);
  assert.doesNotMatch(config, /^main\s*=/m);
  assert.doesNotMatch(config, /d1_databases|database_id|binding\s*=\s*"DB"/);
});

test('static marketing site does not request a reviews or booking API', () => {
  const app = read('public/app.js');
  assert.doesNotMatch(app, /fetch\(|XMLHttpRequest|\/api\/reviews|\/api\/appointments/);
  assert.match(app, /Contact destinations are read from the public clinic configuration/);
});

test('public static deployment excludes unfinished staff and admin pages', () => {
  const ignore = read('public/.assetsignore');
  assert.match(ignore, /staff\.html/);
  assert.match(ignore, /staff\.js/);
  assert.match(ignore, /admin\//);
});
