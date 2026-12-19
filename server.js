/* Built For Study: serves the website and stores bookings.
   Run with:  node server.js     Then open http://localhost:4321
   Bookings are saved in data/bookings.json */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const BFS = require('./public/js/data.js');

const PORT = Number(process.env.PORT) || 4321;
const HOST = process.env.HOST || '127.0.0.1'; // set HOST=0.0.0.0 when hosting it
const PUBLIC = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'bookings.json');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg'
};

// A damaged bookings file stops the server here, so it can never be overwritten.
let bookings = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : [];

function save(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(list, null, 2), { mode: 0o600 });
  fs.renameSync(FILE + '.tmp', FILE);
}

function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function createBooking(b, res) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return json(res, 400, { error: 'That booking could not be read.' });
  if (b.website) return json(res, 400, { error: 'That booking could not be accepted.' }); // spam trap
  const text = (k, max) => (typeof b[k] === 'string' ? b[k].trim().slice(0, max) : '');
  const tutor = BFS.tutor(b.tutor);
  const year = b.year;
  const c = { student: text('student', 80), contact: text('contact', 80), email: text('email', 160), phone: text('phone', 30), notes: text('notes', 1000) };

  if (!tutor || !Number.isInteger(year) || !BFS.canTeach(tutor, b.subject, year)) return json(res, 400, { error: 'That tutor does not teach this subject and year level. Please choose again.' });
  if (!tutor.modes.includes(b.mode)) return json(res, 400, { error: 'Please choose how you would like to meet.' });
  if (typeof b.date !== 'string' || !BFS.slotsFor(tutor, b.date).includes(b.time)) return json(res, 400, { error: 'That time is not available. Please choose another.' });
  if (!c.student || !c.contact) return json(res, 400, { error: 'Please fill in both names.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) return json(res, 400, { error: 'Please check the email address.' });
  if (c.phone.replace(/\D/g, '').length < 8) return json(res, 400, { error: 'Please check the phone number.' });
  if (bookings.some(x => x.status !== 'cancelled' && x.tutor === tutor.id && x.date === b.date && x.time === b.time)) {
    return json(res, 409, { error: 'Someone has just taken that time. Please choose another.' });
  }
  const booking = {
    ref: 'BFS-' + crypto.randomBytes(4).toString('hex').toUpperCase(), status: 'booked', created: new Date().toISOString(),
    tutor: tutor.id, tutorName: tutor.name, subject: b.subject, year, date: b.date, time: b.time, mode: b.mode, ...c
  };
  const next = bookings.concat(booking);
  try { save(next); } catch (e) {
    console.error('Could not save booking:', e.message);
    return json(res, 500, { error: 'We could not save that booking. Please try again.' });
  }
  bookings = next;
  console.log(`New booking ${booking.ref}: ${booking.tutorName}, ${booking.date} ${booking.time}`);
  json(res, 201, { ref: booking.ref });
}

http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  let url, pathname;
  try { url = new URL(req.url, 'http://x'); pathname = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end('Bad request'); }

  if (pathname === '/api/availability' && req.method === 'GET') {
    const id = url.searchParams.get('tutor');
    return json(res, 200, { taken: bookings.filter(b => b.tutor === id && b.status !== 'cancelled').map(b => b.date + 'T' + b.time) });
  }
  if (pathname === '/api/bookings' && req.method === 'POST') {
    if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'Expected JSON.' });
    const chunks = []; let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size <= 10000) chunks.push(c);
    });
    req.on('end', () => {
      if (size > 10000) return json(res, 413, { error: 'That message is too long.' });
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return json(res, 400, { error: 'That booking could not be read.' }); }
      createBooking(body, res);
    });
    return;
  }
  if (pathname.startsWith('/api/')) return json(res, 404, { error: 'Not found' });
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }

  if (pathname === '/') pathname = '/index.html';
  if (!path.extname(pathname)) pathname += '.html';
  const file = path.join(PUBLIC, pathname);
  if (!file.startsWith(PUBLIC + path.sep) || pathname.includes('\0')) { res.writeHead(404); return res.end('Not found'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><title>Page not found</title><p>That page does not exist. <a href="/">Go to the homepage</a>'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
}).listen(PORT, HOST, () => console.log(`Built For Study is running at http://localhost:${PORT}`));
