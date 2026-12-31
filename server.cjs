// Built-in Node HTTP + SQLite server. No npm dependencies required.
// node:sqlite is experimental in some Node 22 releases; use a current Node 22+ / 24 build.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}
loadEnv();
const PORT = Number(process.env.PORT || 3000);
const PUBLIC = path.join(__dirname, 'public');
const DATA = path.join(__dirname, 'data');
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'bluehouse.sqlite'));
db.exec(`PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS appointments (
 id INTEGER PRIMARY KEY AUTOINCREMENT, reference TEXT NOT NULL UNIQUE,
 patient_name TEXT NOT NULL, phone TEXT NOT NULL, visit_type TEXT NOT NULL,
 visit_note TEXT NOT NULL DEFAULT '', visit_date TEXT NOT NULL, visit_time TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'Pending', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS feedback (
 id INTEGER PRIMARY KEY AUTOINCREMENT, first_name TEXT NOT NULL, rating INTEGER NOT NULL,
 message TEXT NOT NULL, consent_to_contact INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 consent_to_publish INTEGER NOT NULL DEFAULT 0, approved INTEGER NOT NULL DEFAULT 0
);`);
const feedbackColumns=db.prepare('PRAGMA table_info(feedback)').all().map(c=>c.name);
if(!feedbackColumns.includes('consent_to_publish')) db.exec('ALTER TABLE feedback ADD COLUMN consent_to_publish INTEGER NOT NULL DEFAULT 0');
if(!feedbackColumns.includes('approved')) db.exec('ALTER TABLE feedback ADD COLUMN approved INTEGER NOT NULL DEFAULT 0');
const rate = new Map();
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
const json = (res, status, data) => { res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' }); res.end(JSON.stringify(data)); };
function headers(res) {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
}
function rateLimited(req) {
  const ip = req.socket.remoteAddress || 'unknown'; const now = Date.now();
  const item = rate.get(ip) || { start:now, count:0 };
  if (now - item.start > 60000) { item.start=now; item.count=0; }
  item.count++; rate.set(ip,item); return item.count > 35;
}
async function handle(req,res) {
  headers(res);
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/') && rateLimited(req)) return json(res,429,{error:'Too many requests. Please wait a moment and try again.'});
  if (req.method === 'GET' && url.pathname === '/api/health') return json(res,200,{ok:true,service:'Bluehouse prototype',database:'connected'});
  if (req.method === 'POST' && url.pathname === '/api/appointments') return json(res,503,{error:'Online booking is not enabled in this prototype. Please contact the clinic directly.'});
  if (req.method === 'GET' && url.pathname === '/api/reviews') { const reviews=db.prepare('SELECT first_name,rating,message,created_at FROM feedback WHERE approved=1 AND consent_to_publish=1 ORDER BY created_at DESC LIMIT 12').all(); return json(res,200,{reviews}); }
  if (req.method === 'POST' && url.pathname === '/api/feedback') return json(res,503,{error:'Feedback submission is not enabled in this prototype.'});
  if (url.pathname.startsWith('/api/staff/')) return json(res,501,{error:'The staff desk is disabled in this prototype. Secure individual accounts are still being built.'});
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res,405,{error:'Method not allowed.'});
  let rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname === '/staff' ? '/staff.html' : url.pathname);
  const file = path.resolve(PUBLIC, '.'+rel);
  if (!file.startsWith(PUBLIC + path.sep) && file !== path.join(PUBLIC,'index.html')) return json(res,403,{error:'Forbidden'});
  fs.stat(file,(err,stat)=>{
    if(err || !stat.isFile()) { const fallback=path.join(PUBLIC,'index.html');return fs.createReadStream(fallback).on('error',()=>{res.writeHead(404);res.end('Not found')}).pipe(res); }
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':path.extname(file)==='.html'?'no-store':'public, max-age=3600'});
    if(req.method==='HEAD')return res.end(); fs.createReadStream(file).pipe(res);
  });
}
http.createServer((req,res)=>handle(req,res).catch(e=>{console.error(e);if(!res.headersSent)json(res,500,{error:'Unexpected server error.'});else res.end();})).listen(PORT,'127.0.0.1',()=>console.log(`Bluehouse prototype running at http://127.0.0.1:${PORT}`));
