import { clearSessionCookie } from './auth.js';
const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}
function securityHeaders(response) {
  const h = new Headers(response.headers);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('X-Frame-Options', 'DENY');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  h.set('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: h });
}
function clean(value, max) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}
function validTime(value) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
function minutes(value) { const [h, m] = value.split(':').map(Number); return h * 60 + m; }
function timeLabel(value) { return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`; }
function lagosNowParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const get = type => parts.find(p => p.type === type)?.value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

// Pure slot calculation is kept separate so boundary cases can be tested without a live database.
function buildAvailableSlots({ windows, appointments, duration, minimumStart = 0, step = 15 }) {
  if (!Number.isInteger(duration) || duration < 10 || duration > 240 || !Number.isInteger(step) || step < 5) return [];
  const slots = [];
  for (const window of windows || []) {
    if (!validTime(window.start_time) || !validTime(window.end_time)) continue;
    const start = minutes(window.start_time), end = minutes(window.end_time);
    if (end <= start) continue;
    for (let candidate = Math.ceil(start / step) * step; candidate + duration <= end; candidate += step) {
      if (candidate < minimumStart) continue;
      const candidateEnd = candidate + duration;
      const overlaps = (appointments || []).some(a => {
        if (!validTime(a.start_time) || !validTime(a.end_time)) return false;
        return candidate < minutes(a.end_time) && candidateEnd > minutes(a.start_time);
      });
      if (!overlaps) slots.push(timeLabel(candidate));
    }
  }
  return [...new Set(slots)].sort();
}

async function body(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 12000) throw new Error('Request is too large.');
  const text = await request.text();
  if (text.length > 12000) throw new Error('Request is too large.');
  try { return text ? JSON.parse(text) : {}; } catch { throw new Error('Invalid JSON.'); }
}
async function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}
async function route(request, env) {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/auth/')) {
    if (!await sameOrigin(request)) return json({ error: 'Request origin not allowed.' }, 403);
    // The earlier email-link-only flow did not meet the clinic owner's required
    // passkey + separate passphrase design. Do not issue privileged sessions with it.
    return json({ error: 'Owner sign-in is temporarily unavailable while stronger authentication is being implemented.' }, 503);
  }
  if (url.pathname.startsWith('/api/admin/')) {
    if (!await sameOrigin(request)) return json({ error: 'Request origin not allowed.' }, 403);
    if (request.method === 'GET' && url.pathname === '/api/admin/session') {
      return json({ authenticated: false, reason: 'Owner authentication is not enabled.' }, 401);
    }
    if (request.method === 'POST' && url.pathname === '/api/admin/logout') {
      return new Response(JSON.stringify({ ok: true }), { headers: { ...JSON_HEADERS, 'set-cookie': clearSessionCookie() } });
    }
    return json({ error: 'Protected clinic operations are not enabled.' }, 503);
  }
  if (request.method === 'GET' && url.pathname === '/api/health') {
    await env.DB.prepare('SELECT 1').first();
    return json({ ok: true, service: 'Bluehouse Clinic', database: 'connected', environment: env.ENVIRONMENT || 'production' });
  }
  if (request.method === 'GET' && url.pathname === '/api/appointment-types') {
    const { results } = await env.DB.prepare('SELECT id,name,description,duration_minutes FROM appointment_types WHERE active=1 ORDER BY name').all();
    return json({ appointmentTypes: results });
  }
  if (request.method === 'GET' && url.pathname === '/api/availability') {
    const date = clean(url.searchParams.get('date') || '', 10);
    const typeId = clean(url.searchParams.get('typeId') || '', 80);
    if (!validDate(date) || !typeId) return json({ error: 'Choose a valid date and appointment type.' }, 400);
    const [settings, type] = await Promise.all([
      env.DB.prepare('SELECT bookings_open,daily_limit,minimum_notice_minutes,booking_window_days,timezone FROM clinic_settings WHERE id=1').first(),
      env.DB.prepare('SELECT id,duration_minutes FROM appointment_types WHERE id=? AND active=1').bind(typeId).first()
    ]);
    if (!type) return json({ error: 'That appointment type is not available.' }, 404);
    if (!settings || !settings.bookings_open) return json({ date, available: false, reason: 'Online booking is temporarily closed.', slots: [] });
    const now = lagosNowParts();
    const daysAhead = Math.floor((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${now.date}T00:00:00Z`)) / 86400000);
    if (daysAhead < 0 || daysAhead > settings.booking_window_days) return json({ date, available: false, reason: 'This date is outside the booking window.', slots: [] });
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const [blocked, windows, booked] = await Promise.all([
      env.DB.prepare('SELECT date FROM blocked_dates WHERE date=?').bind(date).first(),
      env.DB.prepare('SELECT start_time,end_time FROM weekly_availability WHERE weekday=? AND active=1 ORDER BY start_time').bind(weekday).all(),
      env.DB.prepare("SELECT start_time,end_time FROM appointments WHERE appointment_date=? AND status='confirmed'").bind(date).all()
    ]);
    if (blocked) return json({ date, available: false, reason: 'The clinic is unavailable on this date.', slots: [] });
    const appointments = booked.results || [];
    if (appointments.length >= settings.daily_limit) return json({ date, available: false, reason: 'The daily appointment limit has been reached.', slots: [] });
    const duration = type.duration_minutes;
    const minimumStart = daysAhead === 0 ? now.minutes + settings.minimum_notice_minutes : 0;
    const slots = buildAvailableSlots({ windows: windows.results || [], appointments, duration, minimumStart });
    return json({ date, available: slots.length > 0, slots, durationMinutes: duration, timezone: settings.timezone || 'Africa/Lagos' });
  }
  if (request.method === 'GET' && url.pathname === '/api/reviews') {
    const { results } = await env.DB.prepare('SELECT first_name,rating,message,created_at FROM feedback WHERE approved=1 AND consent_to_publish=1 ORDER BY created_at DESC LIMIT 12').all();
    return json({ reviews: results });
  }
  if (request.method === 'POST' && url.pathname === '/api/feedback') {
    return json({ error: 'Feedback submission is temporarily unavailable while privacy, consent and abuse-prevention controls are completed.' }, 503);
  }
  if (request.method === 'POST' && url.pathname === '/api/appointments') {
    // Reject before parsing patient-submitted fields. No appointment form payload is needed
    // while booking creation is unavailable.
    return json({ error: 'Online booking is being prepared. Please contact reception while bookings are unavailable.' }, 503);
  }
  return json({ error: 'Not found.' }, 404);
}
export const __test = { validDate, validTime, minutes, lagosNowParts, buildAvailableSlots };

export default {
  async fetch(request, env) {
    let response;
    try { response = await route(request, env); }
    catch (error) {
      console.error('Request failed:', error?.message || 'unknown error');
      response = json({ error: 'The service could not complete that request. Please try again later.' }, 500);
    }
    return securityHeaders(response);
  }
};
