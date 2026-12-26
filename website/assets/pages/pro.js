/* Professional dashboard: appointments, weekly schedule (drives client availability), days off,
   public profile. Views by hash: #today (default), #schedule, #profile. Requires core, data. */
(function (CL) {
  'use strict';
  const me = CL.session.require('pro');
  if (!me) return;
  const expert = CL.expert(me.expertId);
  if (!expert) { location.replace(CL.url('login.html') + '?pro=1'); return; }
  const $ = id => document.getElementById(id);
  const first = expert.n.split(' ')[0];
  const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];

  $('me-name').textContent = expert.n;
  $('me-role').textContent = CL.ROLE[expert.r].body + ' verified';
  $('me-av').textContent = CL.initials(expert.n);
  $('view-public').href = CL.url('experts.html') + '?q=' + encodeURIComponent(expert.n);
  CL.$$('[data-signout]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); CL.session.signOut().then(() => { location.href = CL.url('index.html'); }, err => CL.toast(err.message, 'error')); }));

  const VIEWS = ['today', 'schedule', 'profile'];
  function route() {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    VIEWS.forEach(x => $('v-' + x).classList.toggle('on', x === v));
    CL.$$('.side nav [data-v]').forEach(a => { a.classList.toggle('on', a.dataset.v === v); if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = { today: 'Appointments', schedule: 'My schedule', profile: 'Public profile' }[v] + ' | Counsellore';
  }
  addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

  /* Appointments */
  const mine = () => CL.bookings.all().filter(b => b.expertId === expert.id && b.status !== 'cancelled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const done = b => b.status === 'completed' || CL.bookings.isPast(b);
  const tel = p => 'tel:' + String(p).replace(/\s/g, '');

  function drawAppointments() {
    const all = mine(), up = all.filter(b => !done(b)), past = all.filter(done).reverse(), today = CL.ymd(CL.today());
    let open7 = 0;
    for (let i = 1; i <= 7; i++) open7 += CL.slotsFor(expert, CL.addDays(CL.today(), i)).length;
    const h = new Date().getHours();
    $('h-today').textContent = (h < 12 ? 'Good morning, ' : h < 17 ? 'Good afternoon, ' : 'Good evening, ') + first + '.';
    $('today-sub').textContent = CL.fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + (up.length ? up.length + ' upcoming ' + (up.length === 1 ? 'call' : 'calls') : 'No calls booked yet');
    const c = $('count-up'); c.hidden = !up.length; c.textContent = up.length + ' upcoming';
    $('stats').innerHTML = [[all.filter(b => b.date === today).length, 'Calls today'], [up.length, 'Upcoming'], [past.length, 'Completed'], [open7, 'Open slots, next 7 days']]
      .map(([n, l]) => '<div class="stat"><b>' + n + '</b><span>' + l + '</span></div>').join('');
    const row = (b, isNext) => {
      const fin = done(b);
      return '<div class="bk' + (isNext ? ' bk--next' : '') + '"><div class="av ' + expert.r + '" aria-hidden="true">' + CL.initials(b.client.name) + '</div><div>' +
        (isNext ? '<p class="small muted">Next call</p><p class="when">' + CL.relDay(CL.parseYmd(b.date)) + ', ' + CL.fmtTime(b.time) + '</p>' : '') +
        '<h3>' + CL.esc(b.client.name) + ' ' + (fin ? '<span class="tag">Completed</span>' : '<span class="tag tag--teal">Confirmed</span>') + '</h3>' +
        '<p class="meta">' + (isNext ? '' : CL.fmtDate(CL.parseYmd(b.date), { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + CL.fmtTime(b.time) + ' · ') + 'Call <a href="' + tel(b.client.phone) + '"><b>' + CL.esc(b.client.phone) + '</b></a></p>' +
        '<p class="q"><b>Question:</b> ' + CL.esc(b.question) + '</p></div><div class="actions">' +
        (fin ? '' : '<a class="btn btn-primary btn-sm" href="' + tel(b.client.phone) + '">Call client</a><button type="button" class="btn btn-ghost btn-sm" data-done="' + b.id + '">Mark completed</button>') + '</div></div>';
    };
    $('appts').innerHTML = !all.length
      ? '<div class="empty-state"><h3>No bookings yet</h3><p>Clients book the times you open in your schedule. You have ' + open7 + ' open ' + (open7 === 1 ? 'slot' : 'slots') + ' in the next 7 days.</p><a class="btn btn-primary" href="#schedule">Open more slots</a></div>'
      : (up.length ? row(up[0], true) + (up.length > 1 ? '<h3 class="sec" style="margin-top:28px">Also coming up</h3><div class="bk-list">' + up.slice(1).map(b => row(b)).join('') + '</div>' : '') : '') +
        (past.length ? '<h3 class="sec" style="margin-top:28px">Completed</h3><div class="bk-list">' + past.map(b => row(b)).join('') + '</div>' : '');
  }
  $('appts').addEventListener('click', e => {
    const b = e.target.closest('[data-done]'); if (!b) return;
    b.setAttribute('aria-busy', 'true');
    CL.api('POST', '/pro/bookings/' + b.dataset.done + '/complete').then(() => {
      CL.bookings.put(Object.assign({}, CL.bookings.get(b.dataset.done), { status: 'completed' }));
      drawAppointments(); CL.toast('Marked as completed');
    }).catch(err => { b.removeAttribute('aria-busy'); CL.toast(err.message, 'error'); });
  });

  /* Schedule */
  function initialSchedule() {
    const saved = CL.scheduleFor(expert.id);
    if (saved) return JSON.parse(JSON.stringify(saved));
    const week = {}; DAYS.forEach(([d]) => { week[d] = []; });
    return { week, off: [], repeat: true };
  }
  let sched = initialSchedule(), dirty = false;
  function drawRepeat() {
    const on = sched.repeat !== false, until = sched.until || CL.ymd(CL.addDays(CL.today(), 7));
    $('sched-repeat').checked = on;
    $('sched-repeat').closest('.repeat-row').classList.toggle('on', on);
    $('repeat-note').textContent = on ? 'On: the same slots open every week until you change them.'
      : 'Off: these slots cover only the next 7 days, until ' + CL.fmtDate(CL.parseYmd(until), { weekday: 'short', day: 'numeric', month: 'short' }) + '. Turn on to repeat them every week.';
  }
  $('sched-repeat').addEventListener('change', e => { sched.repeat = e.target.checked; if (!sched.repeat) sched.until = CL.ymd(CL.addDays(CL.today(), 7)); dirty = true; drawRepeat(); drawNote(); });
  function drawWeek() {
    $('week').innerHTML = '<table><caption class="sr-only">Weekly availability. Press a time to open or close it.</caption><thead><tr><th scope="col"><span class="sr-only">Time</span></th>' +
      DAYS.map(([, l]) => '<th scope="col">' + l + '</th>').join('') + '</tr></thead><tbody>' +
      CL.SLOT_TIMES.map(t => '<tr><th scope="row">' + CL.fmtTime(t) + '</th>' + DAYS.map(([d, l]) => {
        const on = (sched.week[d] || []).includes(t);
        return '<td><button type="button" class="slot-btn" data-d="' + d + '" data-t="' + t + '" aria-pressed="' + on + '" aria-label="' + l + ' ' + CL.fmtTime(t) + ', ' + (on ? 'open' : 'closed') + '">' + (on ? 'Open' : '') + '</button></td>';
      }).join('') + '</tr>').join('') + '</tbody></table>';
    drawNote();
  }
  function drawNote() {
    const total = Object.values(sched.week).reduce((n, a) => n + a.length, 0);
    $('sched-note').textContent = total + ' open ' + (total === 1 ? 'slot' : 'slots') + ' a week.' + (dirty ? ' You have unsaved changes.' : '');
  }
  $('week').addEventListener('click', e => {
    const b = e.target.closest('.slot-btn'); if (!b) return;
    const d = b.dataset.d, t = b.dataset.t, list = sched.week[d] || (sched.week[d] = []);
    const i = list.indexOf(t); if (i >= 0) list.splice(i, 1); else list.push(t);
    const on = i < 0, day = DAYS.find(x => String(x[0]) === d)[1];
    b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Open' : '';
    b.setAttribute('aria-label', day + ' ' + CL.fmtTime(t) + ', ' + (on ? 'open' : 'closed'));
    dirty = true; drawNote();
  });
  /** Save the whole schedule. Resolves true when the server has it. */
  async function saveSchedule(next, message) {
    try {
      const r = await CL.api('PUT', '/pro/schedule', next);
      CL.store.put('schedule:' + expert.id, r.schedule); drawAppointments(); CL.toast(message); return true;
    } catch (err) { CL.toast(err.message, 'error'); return false; }
  }
  $('sched-clear').addEventListener('click', () => { DAYS.forEach(([d]) => { sched.week[d] = []; }); dirty = true; drawWeek(); });
  $('sched-save').addEventListener('click', async e => {
    if (sched.repeat !== false) delete sched.until; else sched.until = CL.ymd(CL.addDays(CL.today(), 7));
    e.target.setAttribute('aria-busy', 'true');
    if (await saveSchedule(sched, sched.repeat !== false ? 'Schedule saved. These slots now repeat every week.' : 'Schedule saved for the next 7 days.')) { dirty = false; drawRepeat(); drawNote(); }
    e.target.removeAttribute('aria-busy');
  });
  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  function drawOff() {
    const list = (sched.off || []).slice().sort();
    $('off-list').innerHTML = list.length ? list.map(d => '<li><span>' + CL.fmtDate(CL.parseYmd(d), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</span><button type="button" class="btn btn-link btn-sm" data-off="' + d + '">Remove</button></li>').join('') : '<li class="muted">No days off added.</li>';
  }
  $('off-date').min = CL.ymd(CL.addDays(CL.today(), 1));
  /* A day off is saved at once, on the last saved weekly slots, so unsaved changes above are not published by accident. */
  async function saveOff(off, message) {
    const saved = CL.scheduleFor(expert.id) || { week: {}, repeat: true };
    if (await saveSchedule(Object.assign({}, saved, { off }), message)) { sched.off = off; drawOff(); return true; }
    return false;
  }
  CL.form($('f-off'), async v => { if (await saveOff(Array.from(new Set((sched.off || []).concat(v.date))), 'Day off added')) $('f-off').reset(); });
  $('off-list').addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (b) saveOff(sched.off.filter(d => d !== b.dataset.off), 'Day off removed'); });

  /* Public profile */
  const prof = { bio: expert.bio || '', languages: expert.languages || '', years: expert.years || '3–5', specs: expert.t.slice(), subs: expert.subs || {} };
  let savedPhoto = CL.isPhoto(expert.photo) ? expert.photo : '', photo = savedPhoto, photoSource = null, photoBusy = false;
  const avatarHtml = (cls) => '<span class="av ' + expert.r + ' ' + cls + '" aria-hidden="true">' + CL.initials(expert.n) + (photo ? '<img src="' + CL.photoSrc(photo) + '" alt="">' : '') + '</span>';
  const f = $('f-pro');
  f.elements.bio.value = prof.bio; f.elements.languages.value = prof.languages; f.elements.years.value = prof.years;
  const startMajors = CL.toMajors(expert.r, prof.specs);
  const picker = CL.specPicker($('pp-specs'), expert.r, { majors: startMajors, subs: prof.subs || {} }, () => preview());
  function preview() {
    const sv = picker.value(), specs = sv.majors;
    $('bio-count').textContent = f.elements.bio.value.length;
    $('preview').innerHTML = '<div class="top">' + avatarHtml('av--lg') + '<div><h4>' + CL.esc(expert.n) + '</h4><div class="muted" style="font-size:13px">' + CL.ROLE[expert.r].label + ' · ' + CL.ROLE[expert.r].body + ' verified</div></div></div>' +
      '<p style="font-size:14px;color:var(--ink-2);margin-bottom:14px">' + (CL.esc(f.elements.bio.value) || '<span class="muted">Your bio appears here.</span>') + '</p>' +
      '<div class="tags">' + specs.map(s => '<span class="chip line">' + CL.esc(s) + '</span>').join('') + '</div>' +
      CL.handlesHtml({ subs: sv.subs }) +
      '<p class="muted" style="font-size:13px">' + CL.esc(f.elements.years.value) + ' years in practice' + (f.elements.languages.value ? ' · Speaks ' + CL.esc(f.elements.languages.value) : '') + '</p>';
  }
  f.addEventListener('input', preview); f.addEventListener('change', preview);
  CL.form(f, async v => {
    const problem = picker.problem();
    if (problem) { CL.toast(problem, 'error'); return; }
    const sv = picker.value();
    const saved = { bio: v.bio, languages: v.languages, years: v.years, specs: sv.majors, subs: sv.subs };
    await CL.api('PUT', '/pro/profile', saved);
    CL.toast('Profile saved');
  });

  /* Display photo: upload, adjust (zoom and position in a circle). It saves at once, on its own. */
  function drawPhoto() {
    $('pp-photo-av').className = 'av av--xl ' + expert.r;
    $('pp-photo-av').innerHTML = CL.initials(expert.n) + (photo ? '<img src="' + CL.photoSrc(photo) + '" alt="">' : '');
    $('pp-photo-add').textContent = photo ? 'Change photo' : 'Upload photo';
    $('pp-photo-edit').hidden = !photoSource;
    $('pp-photo-remove').hidden = !photo;
    const note = $('pp-photo-note');
    note.className = 'hint' + (photoBusy || savedPhoto ? ' photo-note-ready' : '');
    note.textContent = photoBusy ? 'Saving…' : savedPhoto ? 'This photo is on your listing.' : 'JPG, PNG or WebP, up to 8 MB. You can zoom and position it before saving.';
    const me = $('me-av'); me.innerHTML = CL.initials(expert.n) + (savedPhoto ? '<img src="' + CL.photoSrc(savedPhoto) + '" alt="">' : '');
    preview();
  }
  async function savePhoto(next) {
    if (photoBusy) return;
    photo = next; photoBusy = true; drawPhoto();
    try {
      savedPhoto = (await CL.api('PUT', '/pro/photo', { photo: next })).photo;
      if (!next) photoSource = null;
      CL.toast(next ? 'Photo saved. Clients see it on your listing.' : 'Photo removed from your listing.');
    } catch (e) { CL.toast(e.message, 'error'); }
    photo = savedPhoto; photoBusy = false; drawPhoto();
  }
  $('pp-photo-file').addEventListener('change', e => CL.photo.pick(e.target, savePhoto, img => { photoSource = img; }));
  $('pp-photo-edit').addEventListener('click', () => { if (photoSource) CL.photo.crop(photoSource, savePhoto); });
  $('pp-photo-remove').addEventListener('click', () => savePhoto(''));

  route(); drawAppointments(); drawWeek(); drawRepeat(); drawOff(); drawPhoto();
})(window.CL);
