(() => {
  const { $, $$, esc, calm } = UI;
  const q = new URLSearchParams(location.search), form = $('#form'), biz = BFS.business;
  const pre = BFS.tutor(q.get('tutor'));
  const s = { step: 0, subject: '', year: null, tutor: '', mode: '', date: '', time: '', month: BFS.firstDay().slice(0, 7), taken: [] };
  const panels = $$('.panel'), steps = $$('.progress li');
  const TICK = '<svg class="tick" viewBox="0 0 24 24" fill="none" stroke="#264660" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>';
  const pick = (name, value, colour, title, sub, on) => `<label class="pick c-${colour}"><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${TICK}</label>`;
  const err = (id, msg) => { const e = $('#' + id); e.textContent = msg; e.hidden = !msg; };

  /* ---------- Session card ---------- */
  function card() {
    const t = BFS.tutor(s.tutor), v = {
      subject: s.subject && BFS.subject(s.subject).name, year: s.year !== null && BFS.yearName(s.year), tutor: t && t.name, mode: s.mode,
      date: s.date && BFS.dateName(s.date, { weekday: 'short' }), time: s.time && BFS.timeName(s.time), student: form.student.value.trim()
    };
    $$('.card dd').forEach(d => {
      const n = v[d.dataset.k] || '';
      if (d.textContent !== n) { d.textContent = n; d.classList.remove('new'); if (n) { void d.offsetWidth; d.classList.add('new'); } }
    });
  }

  function go(n, focus = true) {
    s.step = n;
    panels.forEach((p, i) => { p.hidden = i !== n; p.classList.toggle('show', i === n); });
    steps.forEach((l, i) => { l.classList.toggle('done', i < n); i === n ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
    if (n === 1) drawTutors();
    if (n === 2) loadTimes();
    if (focus) {
      $('h2', panels[n]).focus({ preventScroll: true });
      const y = $('.progress').getBoundingClientRect().top + scrollY - 110;
      if (scrollY > y) scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
    }
  }

  /* ---------- Step 1: subject and year ---------- */
  const subjects = pre ? BFS.subjects.filter(x => pre.subjects.includes(x.id)) : BFS.subjects;
  if (subjects.some(x => x.id === q.get('subject'))) s.subject = q.get('subject');
  $('#subjects').innerHTML = subjects.map(x => pick('subject', x.id, x.colour, x.name, BFS.yearRange(x.years), x.id === s.subject)).join('');
  if (pre) {
    $('#with').hidden = false;
    $('#with').innerHTML = `Showing the subjects ${esc(pre.name)} teaches. <a class="link" href="book.html">See all subjects</a>`;
  }
  function drawYears() {
    const sel = form.year, x = BFS.subject(s.subject);
    if (!x) { sel.innerHTML = '<option value="">Choose a subject first</option>'; sel.disabled = true; return; }
    let [a, b] = x.years;
    if (pre) { a = Math.max(a, pre.years[0]); b = Math.min(b, pre.years[1]); }
    if (s.year !== null && (s.year < a || s.year > b)) s.year = null;
    sel.disabled = false;
    sel.innerHTML = '<option value="">Choose a year level</option>' + Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}" ${s.year === a + i ? 'selected' : ''}>${BFS.yearName(a + i)}</option>`).join('');
  }
  drawYears();

  /* ---------- Step 2: tutor ---------- */
  function drawTutors() {
    const list = BFS.tutors.filter(t => BFS.canTeach(t, s.subject, s.year));
    if (!list.some(t => t.id === s.tutor)) setTutor(pre && list.includes(pre) ? pre.id : list.length === 1 ? list[0].id : '');
    $('#tutors').innerHTML = list.length ? list.map(t => pick('tutor', t.id, t.colour, t.name + (t.sample ? ' (sample profile)' : ''), t.line, t.id === s.tutor)).join('') : '<p>No tutor covers this subject at that year level yet. Go back and try another year or subject.</p>';
    $('[data-next]', panels[1]).disabled = !list.length;
    drawModes(); card();
  }
  function setTutor(id) {
    s.tutor = id; s.date = s.time = ''; s.taken = []; s.month = BFS.firstDay().slice(0, 7);
    const t = BFS.tutor(id);
    if (!t || !t.modes.includes(s.mode)) s.mode = t && t.modes.length === 1 ? t.modes[0] : '';
  }
  function drawModes() {
    const t = BFS.tutor(s.tutor);
    $('#modeBox').hidden = !t;
    if (t) $('#modes').innerHTML = t.modes.map(m => pick('mode', m, 'blue', m, '', m === s.mode)).join('');
  }

  /* ---------- Step 3: date and time ---------- */
  const free = iso => BFS.slotsFor(BFS.tutor(s.tutor), iso).filter(t => !s.taken.includes(iso + 'T' + t));
  async function loadTimes() {
    const id = s.tutor;
    err('e-time', ''); $('#calbox').setAttribute('aria-busy', 'true');
    try {
      const r = await fetch('/api/availability?tutor=' + encodeURIComponent(id));
      if (!r.ok) throw 0;
      const d = await r.json();
      if (id !== s.tutor) return;
      s.taken = d.taken;
    } catch { err('e-time', 'We could not check the latest bookings. You can still choose a time and we will check it when you book.'); }
    $('#calbox').removeAttribute('aria-busy');
    if (s.time && !free(s.date).includes(s.time)) s.time = '';
    drawCal(); card();
  }
  function drawCal() {
    const [y, m] = s.month.split('-').map(Number), first = s.month + '-01', pad = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7, len = new Date(Date.UTC(y, m, 0)).getUTCDate();
    $('#month').textContent = BFS.dateName(first, { weekday: undefined, day: undefined, year: 'numeric' });
    $('#prev').disabled = s.month <= BFS.firstDay().slice(0, 7);
    $('#next').disabled = s.month >= BFS.lastDay().slice(0, 7);
    let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d}</span>`).join('') + '<i></i>'.repeat(pad);
    for (let d = 1; d <= len; d++) {
      const iso = s.month + '-' + String(d).padStart(2, '0'), n = free(iso).length;
      h += `<button type="button" data-date="${iso}" aria-label="${BFS.dateName(iso)}, ${n ? n + (n === 1 ? ' time' : ' times') + ' free' : 'unavailable'}" aria-pressed="${iso === s.date}" ${n ? '' : 'disabled'}>${d}</button>`;
    }
    $('#days').innerHTML = h;
    drawSlots();
  }
  function drawSlots() {
    $('#slotTitle').textContent = s.date ? BFS.dateName(s.date, { weekday: 'short' }) : 'Pick a green day';
    $('#slots').innerHTML = s.date ? free(s.date).map((t, i) => `<button type="button" data-time="${t}" style="--i:${i}" aria-pressed="${t === s.time}">${BFS.timeName(t)}</button>`).join('') : '<p>The free start times for that day will show here.</p>';
  }
  $('#zone').textContent = `Sessions run for ${biz.sessionMinutes} minutes. Times are ${biz.timezoneLabel}.`;
  const shift = n => { const [y, m] = s.month.split('-').map(Number); s.month = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); drawCal(); };
  $('#prev').addEventListener('click', () => shift(-1));
  $('#next').addEventListener('click', () => shift(1));
  $('#days').addEventListener('click', e => { const b = e.target.closest('[data-date]'); if (!b || b.disabled) return; s.date = b.dataset.date; s.time = ''; $$('[data-date]').forEach(x => x.setAttribute('aria-pressed', x === b)); drawSlots(); card(); });
  $('#slots').addEventListener('click', e => { const b = e.target.closest('[data-time]'); if (!b) return; s.time = b.dataset.time; $$('[data-time]').forEach(x => x.setAttribute('aria-pressed', x === b)); err('e-time', ''); card(); });

  /* ---------- Input and validation ---------- */
  form.addEventListener('change', e => {
    const { name, value } = e.target;
    if (name === 'subject') { s.subject = value; drawYears(); }
    if (name === 'year') s.year = value === '' ? null : Number(value);
    if (name === 'tutor') { setTutor(value); drawModes(); }
    if (name === 'mode') s.mode = value;
    card();
  });
  form.student.addEventListener('input', card);
  const rules = {
    student: v => v ? '' : 'Enter the student’s name.',
    contact: v => v ? '' : 'Enter your name.',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email address like name@example.com.',
    phone: v => v.replace(/\D/g, '').length >= 8 ? '' : 'Enter a phone number with at least 8 digits.'
  };
  const checkField = k => { const m = rules[k](form[k].value.trim()); err('e-' + k, m); form[k].setAttribute('aria-invalid', !!m); return !m; };
  Object.keys(rules).forEach(k => form[k].addEventListener('input', () => { if (form[k].getAttribute('aria-invalid') === 'true') checkField(k); }));
  const valid = [
    () => { const m = !s.subject ? 'Choose a subject to continue.' : s.year === null ? 'Choose a year level to continue.' : ''; err('e-subject', m); return !m; },
    () => { const m = !s.tutor ? 'Choose a tutor to continue.' : !s.mode ? 'Choose how you would like to meet.' : ''; err('e-tutor', m); return !m; },
    () => { const m = !s.date ? 'Choose a day to continue.' : !s.time ? 'Choose a start time to continue.' : ''; err('e-time', m); return !m; },
    () => { const bad = Object.keys(rules).filter(k => !checkField(k)); if (bad.length) form[bad[0]].focus(); return !bad.length; }
  ];
  $$('[data-next]').forEach(b => b.addEventListener('click', () => { if (valid[s.step]()) go(s.step + 1); }));
  $$('[data-back]').forEach(b => b.addEventListener('click', () => go(s.step - 1)));

  /* ---------- Send ---------- */
  let sending = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (s.step < 3) { $('[data-next]', panels[s.step]).click(); return; }
    if (sending || !valid[3]()) return;
    const btn = $('#send'); sending = true; btn.disabled = true; btn.textContent = 'Booking…'; err('e-send', '');
    let r, d = {};
    try {
      r = await fetch('/api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject: s.subject, year: s.year, tutor: s.tutor, mode: s.mode, date: s.date, time: s.time, student: form.student.value, contact: form.contact.value, email: form.email.value, phone: form.phone.value, notes: form.notes.value, website: form.website.value }) });
      d = await r.json();
    } catch { /* handled below */ }
    sending = false; btn.disabled = false; btn.textContent = 'Book this session';
    if (r && r.status === 409) { s.time = ''; card(); go(2); await loadTimes(); return err('e-time', d.error); }
    if (!r || !r.ok || !d.ref) return err('e-send', d.error || 'Your booking was not sent because we could not reach the booking system. Please try again in a moment.');
    finish(d.ref);
  });

  function finish(ref) {
    const t = BFS.tutor(s.tutor);
    $('.progress').hidden = form.hidden = true;
    const box = $('#done'); box.hidden = false;
    $('#doneText').textContent = `${form.student.value.trim()} is booked in with ${t.name} on ${BFS.dateName(s.date)} at ${BFS.timeName(s.time)}.`;
    $('#ref').textContent = ref;
    $('.card').insertAdjacentHTML('beforeend', '<div class="stamp">Booked</div>');
    $('#ics').addEventListener('click', () => {
      const z = toUTC(s.date, s.time), f = x => x.toISOString().replace(/[-:]|\.\d{3}/g, '');
      const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Built For Study//Booking//EN', 'BEGIN:VEVENT', 'UID:' + ref + '@built-for-study', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(z), 'DTEND:' + f(new Date(+z + biz.sessionMinutes * 6e4)), `SUMMARY:${BFS.subject(s.subject).name} tutoring with ${t.name}`, `DESCRIPTION:Built For Study booking ${ref} (${s.mode})`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })), download: ref + '.ics' });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('h2', box).focus({ preventScroll: true }); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    if (!calm) {
      const c = ['#6e9e74', '#f4c968', '#5886a2', '#8fc398'], R = Math.random;
      const el = document.createElement('div'); el.className = 'confetti'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = Array.from({ length: 60 }, (_, i) => `<svg viewBox="-26 -90 52 92" style="--x:${R() * 100}%;--s:${12 + R() * 16}px;--t:${2.4 + R() * 2.4}s;--d:${R() * .9 + .3}s;--dx:${R() * 240 - 120}px;--r:${R() * 1080 - 540}deg"><path d="M0 0C-26-22-24-62 0-88C24-62 26-22 0 0Z" fill="${c[i % 4]}"/></svg>`).join('');
      document.body.append(el); setTimeout(() => el.remove(), 6500);
    }
  }
  // Turn a local time in the business timezone into a real moment, including daylight saving
  function toUTC(date, time) {
    const guess = new Date(`${date}T${time}:00Z`);
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: biz.timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(guess).map(x => [x.type, x.value]));
    return new Date(+guess - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - +guess));
  }
  go(0, false); card();
})();
