/* Shared behaviour and effects for every page */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Header, menu, footer details ---------- */
  const head = $('.head'), menu = $('.menu'), nav = $('.nav');
  const stuck = () => head.classList.toggle('stuck', scrollY > 8);
  addEventListener('scroll', stuck, { passive: true }); stuck();
  const setMenu = open => { menu.setAttribute('aria-expanded', open); nav.classList.toggle('open', open); };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
  document.addEventListener('click', e => { if (!head.contains(e.target)) setMenu(false); });

  const b = BFS.business, contact = $('#contact');
  const rows = [
    b.email && `<li><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></li>`,
    b.phone && `<li><a href="tel:${esc(b.phone.replace(/[^\d+]/g, ''))}">${esc(b.phone)}</a></li>`,
    b.location && `<li>${esc(b.location)}</li>`
  ].filter(Boolean);
  if (rows.length) contact.innerHTML = rows.join('');
  $('#yr').textContent = new Date().getFullYear();

  /* ---------- Tutor artwork: each tutor gets their own plant ---------- */
  const LEAF = 'M0 0C-26-22-24-62 0-88C24-62 26-22 0 0Z';
  function emblem(t) {
    if (t.photo) return `<img src="${esc(t.photo)}" alt="Photo of ${esc(t.name)}">`;
    const n = BFS.tutors.indexOf(t), pairs = 2 + (n % 3), spread = 42 + (n * 13) % 30, fat = .75 + ((n * 7) % 5) / 9;
    const dark = t.colour !== 'yellow';
    const a = dark ? '#f4c968' : '#3d6b4a', c = dark && t.colour !== 'blue' ? '#fdf9ee' : '#264660';
    let s = `<path d="M110 250V${250 - 46 * pairs - 34}" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
    for (let i = 0; i < pairs; i++) for (const d of [-1, 1]) {
      s += `<path d="${LEAF}" transform="translate(110 ${232 - i * 46 - (d > 0 ? 14 : 0)}) rotate(${d * (spread - i * 6)}) scale(${fat * (1 - i * .1)} ${1 - i * .08})" fill="${(i + (d > 0)) % 2 ? a : 'none'}" stroke="${(i + (d > 0)) % 2 ? a : c}" stroke-width="4" stroke-linejoin="round"/>`;
    }
    s += `<path d="${LEAF}" transform="translate(110 ${250 - 46 * pairs - 26}) scale(${fat * .85} .72)" fill="${a}" stroke="${a}" stroke-width="4"/>`;
    return `<svg viewBox="0 -28 220 290" fill="none" aria-hidden="true">${s}</svg>`;
  }
  const cover = (t, tag, attrs) => `<${tag} class="cover c-${t.colour}" ${attrs}><span class="pages"></span><span class="front">${t.sample ? '<span class="tag">Sample profile</span>' : ''}<span class="emblem">${emblem(t)}</span><span class="nm">${esc(t.name)}</span><span class="sj">${t.subjects.map(s => esc(BFS.subject(s).name)).join(', ')}</span></span></${tag}>`;
  const tilt = root => {
    if (calm || !matchMedia('(hover: hover)').matches) return;
    $$('.cover', root).forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - .5) * 12).toFixed(1)); c.style.setProperty('--rx', ((.5 - y) * 10).toFixed(1));
        c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', 0); c.style.setProperty('--rx', 0); });
    });
  };
  window.UI = { $, $$, esc, calm, emblem, cover, tilt };

  /* ---------- Homepage content that comes from data.js ---------- */
  const stack = $('.stack');
  if (stack) {
    const w = [84, 92, 80, 90, 86, 94, 82, 96], x = [6, 2, 11, 4, 9, 1, 8, 2], k = [-3, 2, -2, 3, -2, 2, -3, 1], n = BFS.subjects.length;
    stack.innerHTML = BFS.subjects.map((s, i) => `<a class="spine c-${s.colour}" href="tutors.html?subject=${s.id}" style="--w:${w[i % 8]}%;--x:${x[i % 8]}%;--tilt:${k[i % 8]};--lag:${(n - 1 - i) * 80}ms"><b>${esc(s.name)}</b><span><i>${esc(s.blurb)}</i>${BFS.yearRange(s.years)}</span></a>`).join('');
  }
  const peek = $('#peek');
  if (peek) { peek.innerHTML = BFS.tutors.slice(0, 3).map((t, i) => `<div data-rise style="--i:${i}">${cover(t, 'a', `href="tutors.html?tutor=${t.id}"`)}</div>`).join(''); tilt(peek); }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-rise], .stack, .big, .hour').forEach(e => io.observe(e));

  /* ---------- Hero: layers follow the pointer ---------- */
  const stage = $('.hero .stage');
  if (stage && !calm) {
    $('.hero').addEventListener('pointermove', e => {
      stage.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3));
      stage.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
    });
    const g = ['π', 'x²', 'Aa', '∑', '?', '√', 'H₂O', '&', '÷', '“', '∞', '!'], col = ['#3a6681', '#3d6b4a', '#264660', '#d9a432'];
    $('.glyphs').innerHTML = g.map((c, i) => {
      const a = (-160 + (i * 67) % 140) * Math.PI / 180, d = 210 + (i * 53) % 120;
      return `<span style="--s:${22 + (i * 11) % 26}px;--c:${col[i % 4]};--x:${Math.round(Math.cos(a) * d)}px;--y:${Math.round(Math.sin(a) * d)}px;--r:${(i * 47) % 60 - 30}deg;--dur:${8 + i % 4}s;--del:${2.6 + i * .8}s">${c}</span>`;
    }).join('');
  }

  /* ---------- Scroll-driven pieces ---------- */
  const jobs = [];
  const grow = $('.grow');
  if (grow) {
    const leaves = $$('.lf', grow);
    if (calm) leaves.forEach(l => l.classList.add('on'));
    else jobs.push(() => {
      const r = grow.getBoundingClientRect(), p = clamp((innerHeight * .68 - r.top) / r.height);
      grow.style.setProperty('--p', p.toFixed(4));
      leaves.forEach(l => l.classList.toggle('on', p * 100 > parseFloat(l.style.getPropertyValue('--at'))));
    });
  }

  /* ---------- Particles: a question mark becomes a sprouting book ---------- */
  const click = $('.click');
  if (click) {
    const cv = $('canvas', click), ctx = cv.getContext('2d'), lines = $$('.lines > div', click);
    let W, H, P = [], visible = false, prog = calm ? 1 : 0, shown = prog, mouse = null, dpr;
    const S = 420;
    const sample = draw => {
      const c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d', { willReadFrequently: true }); draw(g);
      const d = g.getImageData(0, 0, S, S).data, out = [];
      for (let y = 0; y < S; y += 3) for (let x = 0; x < S; x += 3) { const i = (y * S + x) * 4; if (d[i + 3] > 140) out.push([x / S - .5, y / S - .5, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`]); }
      for (let i = out.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    };
    const build = () => {
      const q = sample(g => { g.fillStyle = '#82a9bf'; g.font = '700 430px "Libre Bodoni", Didot, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', S / 2, S / 2 + 12); });
      const s = sample(g => {
        g.scale(S / 440, S / 440); g.translate(-292, -290);
        const f = (c, d) => { g.fillStyle = c; g.fill(new Path2D(d)); };
        f('#5886a2', 'M326 548L366 463H658L698 548Z');
        f('#f4c968', 'M352 528Q440 492 508 538L508 520Q440 470 360 506ZM672 528Q584 492 516 538L516 520Q584 470 664 506Z');
        f('#fdf9ee', 'M372 503L398 441Q460 432 507 466V524Q450 488 372 503ZM652 503L626 441Q564 432 517 466V524Q574 488 652 503Z');
        f('#f4c968', 'M368 560L512 612L650 560V598L512 650L368 598Z'); f('#82a9bf', 'M350 608L512 662L676 600V640L512 700L350 648Z');
        g.strokeStyle = '#8fc398'; g.lineWidth = 9; g.stroke(new Path2D('M511 492Q515 460 511 435Q508 405 513 385'));
        f('#8fc398', 'M512 389C500 345 522 330 556 327C560 365 545 388 512 389ZM500 415C462 418 447 400 445 369C482 369 502 384 500 415ZM519 430C520 400 540 391 571 393C566 424 548 434 519 430Z');
      });
      const n = innerWidth < 720 ? 1100 : 2400;
      P = Array.from({ length: n }, (_, i) => ({ a: q[i % q.length], b: s[i % s.length], t: Math.random() * .4, ang: Math.random() * 6.28, far: .15 + Math.random() * .55, r: 1.1 + Math.random() * 1.7, ox: 0, oy: 0, w: Math.random() * 6.28 }));
    };
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
    const paint = now => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const small = W <= 900, k = small ? Math.min(W * .86, H * .5) : Math.min(W * .5, H * .86), cx = small ? W / 2 : W * .72, cy = small ? H * .36 : H * .52;
      const m = clamp((shown - .2) / .55);
      for (const p of P) {
        let t = clamp((m - p.t) / .6); t = t * t * (3 - 2 * t);
        const sw = Math.sin(t * Math.PI) * p.far, an = p.ang + t * 2.4, br = calm ? 0 : Math.sin(now / 900 + p.w) * .004;
        let x = cx + (p.a[0] + (p.b[0] - p.a[0]) * t + Math.cos(an) * sw + br) * k, y = cy + (p.a[1] + (p.b[1] - p.a[1]) * t + Math.sin(an) * sw + br) * k, tx = 0, ty = 0;
        if (mouse) { const dx = x - mouse[0], dy = y - mouse[1], d = Math.hypot(dx, dy) || 1; if (d < 110) { const f = (110 - d) * .55; tx = dx / d * f; ty = dy / d * f; } }
        p.ox += (tx - p.ox) * .12; p.oy += (ty - p.oy) * .12;
        ctx.fillStyle = t < .5 ? p.a[2] : p.b[2];
        ctx.beginPath(); ctx.arc(x + p.ox, y + p.oy, p.r, 0, 6.29); ctx.fill();
      }
    };
    const say = () => { const i = shown < .3 ? 0 : shown < .7 ? 1 : 2; lines.forEach((l, j) => l.classList.toggle('on', i === j)); };
    const loop = now => { if (!visible) return; shown += (prog - shown) * .1; say(); paint(now); requestAnimationFrame(loop); };
    const start = () => {
      size(); build(); say(); paint(0);
      if (calm) return;
      new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) requestAnimationFrame(loop); }).observe(click);
      const pin = $('.pin', click);
      pin.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; });
      pin.addEventListener('pointerleave', () => { mouse = null; });
      jobs.push(() => { const r = click.getBoundingClientRect(); prog = clamp(-r.top / (r.height - innerHeight)); });
      tick();
    };
    addEventListener('resize', () => { size(); paint(0); });
    Promise.race([document.fonts.load('700 100px "Libre Bodoni"'), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(start);
  }
  let queued = false;
  const tick = () => { queued = false; jobs.forEach(j => j()); };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); tick();

  /* ---------- About page: explore the logo ---------- */
  const disc = $('.disc');
  if (disc) {
    const btns = $$('.parts button');
    const pick = x => { btns.forEach(y => y.setAttribute('aria-pressed', x === y)); disc.dataset.on = x.dataset.part; };
    btns.forEach(x => x.addEventListener('click', () => pick(x)));
    pick(btns[0]);
    $$('.part', disc).forEach(p => { p.style.cursor = 'pointer'; p.addEventListener('click', () => pick(btns.find(x => p.classList.contains('p-' + x.dataset.part)))); });
  }
})();
