(() => {
  const { $, $$, esc, cover, emblem, tilt, calm } = UI;
  const q = new URLSearchParams(location.search);
  const grid = $('#grid'), chips = $('#chips'), year = $('#year'), count = $('#count'), dlg = $('#profile');
  let subject = BFS.subject(q.get('subject')) ? q.get('subject') : '';

  chips.innerHTML = [{ id: '', name: 'All subjects' }, ...BFS.subjects].map(s => `<button type="button" data-id="${s.id}">${esc(s.name)}</button>`).join('');
  year.innerHTML = '<option value="">Any year level</option>' + Array.from({ length: 13 }, (_, y) => `<option value="${y}">${BFS.yearName(y)}</option>`).join('');
  grid.innerHTML = BFS.tutors.map((t, i) => `<div data-id="${t.id}" style="view-transition-name:tutor-${i}">${cover(t, 'button', `type="button" aria-haspopup="dialog" data-open="${t.id}"`)}</div>`).join('');
  tilt(grid);

  function apply() {
    const y = year.value === '' ? null : Number(year.value);
    let n = 0;
    $$('button', chips).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === subject));
    $$('[data-id]', grid).forEach(el => {
      const t = BFS.tutor(el.dataset.id);
      const subs = subject ? [subject] : t.subjects;
      const ok = subs.some(s => y === null ? t.subjects.includes(s) : BFS.canTeach(t, s, y));
      el.hidden = !ok; if (ok) n++;
    });
    count.textContent = n === 1 ? '1 tutor' : n + ' tutors';
    count.hidden = !n; $('#none').hidden = n > 0;
  }
  function change() {
    if (!document.startViewTransition || calm || document.hidden) return apply();
    let t;
    try { t = document.startViewTransition({ update: apply, types: ['shelf'] }); } catch { t = document.startViewTransition(apply); }
    t.ready.catch(() => {}); // a quick second click skips the first animation; the filter still applies
  }
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { subject = b.dataset.id; change(); } });
  year.addEventListener('change', change);
  $('#reset').addEventListener('click', () => { subject = ''; year.value = ''; change(); $('button', chips).focus(); });
  apply();

  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function open(id) {
    const t = BFS.tutor(id); if (!t) return;
    const days = [1, 2, 3, 4, 5, 6, 0].filter(d => (t.hours[d] || []).length);
    const book = 'book.html?tutor=' + t.id + (subject && t.subjects.includes(subject) ? '&subject=' + subject : '');
    $('#spread').innerHTML = `<div class="two"><div class="left c-${t.colour}">${t.sample ? '<span class="tag">Sample profile</span>' : ''}<div class="emblem">${emblem(t)}</div><h2 id="pname">${esc(t.name)}</h2><p>${esc(t.line)}</p></div>
      <div class="right"><p class="lead">${esc(t.bio)}</p>
      <div><h3>Subjects</h3><ul>${t.subjects.map(s => { const x = BFS.subject(s); return `<li><b>${esc(x.name)}</b><span>${BFS.yearRange([Math.max(x.years[0], t.years[0]), Math.min(x.years[1], t.years[1])])}</span></li>`; }).join('')}</ul></div>
      <div><h3>Usual start times</h3><ul>${days.map(d => `<li><b>${DAYS[d]}</b><span>${BFS.timeName(t.hours[d][0])} to ${BFS.timeName(t.hours[d][t.hours[d].length - 1])}</span></li>`).join('')}</ul></div>
      <p>${t.modes.join(' or ')}</p><a class="btn" href="${book}">Book with ${esc(t.name.split(' ')[0])}</a></div></div>`;
    dlg.showModal(); dlg.scrollTop = 0;
  }
  grid.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open); });
  $('.close', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  if (q.get('tutor')) open(q.get('tutor'));
})();
