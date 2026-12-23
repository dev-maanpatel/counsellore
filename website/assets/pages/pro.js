/* Professional dashboard: appointments, weekly schedule (drives client availability), days off,
   public profile. Views by hash: #today (default), #schedule, #profile. Requires core, data. */
(function (CL) {
  'use strict';
  const me = CL.session.require('pro');
  if (!me) return;
  const expert = CL.expert(me.expertId);
  if (!expert || expert.status === 'suspended') { CL.session.signOut(); location.replace(CL.url('login.html') + '?pro=1'); return; }
  const $ = id => document.getElementById(id);
  const first = expert.n.split(' ')[0];
  const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];

  $('me-name').textContent = expert.n;
  $('me-role').textContent = CL.ROLE[expert.r].body + ' verified';
  $('me-av').textContent = CL.initials(expert.n);
  $('view-public').href = CL.url('experts.html') + '?q=' + encodeURIComponent(expert.n);
  CL.$$('[data-signout]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); CL.session.signOut(); location.href = CL.url('index.html'); }));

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
    CL.bookings.update(b.dataset.done, { status: 'completed', completedAt: new Date().toISOString() });
    drawAppointments(); CL.toast('Marked as completed');
  });

  /* Schedule */
  function initialSchedule() {
    const saved = CL.scheduleFor(expert.id);
    if (saved) return JSON.parse(JSON.stringify(saved));
    const week = {}; DAYS.forEach(([d]) => { week[d] = []; });
    for (let i = 1; i <= 21; i++) {
      const date = CL.addDays(CL.today(), i), day = date.getDay();
      if (!week[day].length) week[day] = CL.slotsFor(expert, date).concat(CL.bookings.taken(expert.id, CL.ymd(date))).sort();
    }
    return { week, off: [] };
  }
  let sched = initialSchedule(), dirty = false;
  /* Saved schedules from before this option kept repeating; a brand-new schedule starts as one week only. */
  if (sched.repeat === undefined) sched.repeat = !!CL.scheduleFor(expert.id);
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
  $('sched-clear').addEventListener('click', () => { DAYS.forEach(([d]) => { sched.week[d] = []; }); dirty = true; drawWeek(); });
  $('sched-save').addEventListener('click', () => {
    if (sched.repeat !== false) delete sched.until; else sched.until = CL.ymd(CL.addDays(CL.today(), 7));
    CL.store.set('schedule:' + expert.id, sched); drawRepeat(); dirty = false; drawNote(); drawAppointments(); CL.toast(sched.repeat !== false ? 'Schedule saved. These slots now repeat every week.' : 'Schedule saved for the next 7 days.'); });
  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  function drawOff() {
    const list = (sched.off || []).slice().sort();
    $('off-list').innerHTML = list.length ? list.map(d => '<li><span>' + CL.fmtDate(CL.parseYmd(d), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</span><button type="button" class="btn btn-link btn-sm" data-off="' + d + '">Remove</button></li>').join('') : '<li class="muted">No days off added.</li>';
  }
  $('off-date').min = CL.ymd(CL.addDays(CL.today(), 1));
  CL.form($('f-off'), v => { sched.off = Array.from(new Set((sched.off || []).concat(v.date))); CL.store.set('schedule:' + expert.id, sched); $('f-off').reset(); drawOff(); drawAppointments(); CL.toast('Day off added'); });
  $('off-list').addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (!b) return; sched.off = sched.off.filter(d => d !== b.dataset.off); CL.store.set('schedule:' + expert.id, sched); drawOff(); drawAppointments(); CL.toast('Day off removed'); });

  /* Public profile */
  const profKey = 'proProfile:' + expert.id;
  const prof = Object.assign({ bio: '', languages: '', years: '3–5', specs: expert.t.slice(), photo: '' }, CL.store.get(profKey, {}));
  let photo = CL.isPhoto(prof.photo) ? prof.photo : '', photoSource = null, photoDirty = false;
  const avatarHtml = (cls) => '<span class="av ' + expert.r + ' ' + cls + '" aria-hidden="true">' + CL.initials(expert.n) + (photo ? '<img src="' + photo + '" alt="">' : '') + '</span>';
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
  CL.form(f, v => {
    const problem = picker.problem();
    if (problem) { CL.toast(problem, 'error'); return; }
    const sv = picker.value();
    const saved = { bio: v.bio, languages: v.languages, years: v.years, specs: sv.majors, subs: sv.subs };
    if (photo) saved.photo = photo;
    if (!CL.store.set(profKey, saved)) { CL.toast('Could not save. Try a smaller photo.', 'error'); return; }
    const hadPhotoChange = photoDirty; photoDirty = false; drawPhoto();
    CL.toast(hadPhotoChange ? (photo ? 'Profile and photo saved. Your listing shows the new photo.' : 'Profile saved. Your photo has been removed.') : 'Profile saved');
  });

  /* Display photo: upload, adjust (zoom and position in a circle), preview, then save with the profile. */
  const OUT = 320;
  function drawPhoto() {
    $('pp-photo-av').className = 'av av--xl ' + expert.r;
    $('pp-photo-av').innerHTML = CL.initials(expert.n) + (photo ? '<img src="' + photo + '" alt="">' : '');
    $('pp-photo-add').textContent = photo ? 'Change photo' : 'Upload photo';
    $('pp-photo-edit').hidden = !photoSource;
    $('pp-photo-remove').hidden = !photo;
    const note = $('pp-photo-note');
    note.className = 'hint' + (photoDirty ? ' photo-note-ready' : '');
    note.textContent = photoDirty ? (photo ? 'New photo ready. Check the preview, then save your profile to publish it.' : 'Photo removed. Save your profile to update your listing.')
      : 'JPG, PNG or WebP, up to 8 MB. You can zoom and position it before saving.';
    const me = $('me-av'); me.innerHTML = CL.initials(expert.n) + (CL.isPhoto(CL.store.get(profKey, {}).photo) ? '<img src="' + CL.store.get(profKey, {}).photo + '" alt="">' : '');
    preview();
  }
  function cropper(img) {
    const d = document.createElement('dialog');
    d.className = 'dialog'; d.setAttribute('aria-labelledby', 'crop-h');
    d.innerHTML = '<div class="dialog__head"><div><h2 id="crop-h">Adjust your photo</h2><p>Drag to position your face in the circle. Use the slider to zoom.</p></div><button type="button" class="icon-btn" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="dialog__body crop"><div class="crop-frame"><canvas width="' + OUT + '" height="' + OUT + '" aria-label="Photo crop area" role="img"></canvas></div>' +
      '<label class="crop-zoom" for="crop-z">Zoom <input type="range" id="crop-z" min="1" max="3" step="0.01" value="1"></label></div>' +
      '<div class="dialog__foot"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button type="button" class="btn btn-primary" id="crop-ok">Use this photo</button></div>';
    document.body.appendChild(d);
    const cv = d.querySelector('canvas'), ctx = cv.getContext('2d'), zoom = d.querySelector('#crop-z');
    const base = Math.max(OUT / img.width, OUT / img.height);
    let z = 1, x = 0, y = 0;
    const clamp = () => {
      const w = img.width * base * z, h = img.height * base * z;
      x = Math.min(0, Math.max(OUT - w, x)); y = Math.min(0, Math.max(OUT - h, y));
    };
    const draw = () => { clamp(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, OUT, OUT); ctx.drawImage(img, x, y, img.width * base * z, img.height * base * z); };
    x = (OUT - img.width * base) / 2; y = (OUT - img.height * base) / 2; draw();
    zoom.addEventListener('input', () => {
      const nz = Number(zoom.value), cx = OUT / 2, cy = OUT / 2;
      x = cx - (cx - x) * nz / z; y = cy - (cy - y) * nz / z; z = nz; draw();
    });
    let drag = null;
    const frame = d.querySelector('.crop-frame'), scale = () => OUT / frame.getBoundingClientRect().width;
    frame.addEventListener('pointerdown', e => { drag = { px: e.clientX, py: e.clientY, x, y }; frame.setPointerCapture(e.pointerId); });
    frame.addEventListener('pointermove', e => { if (!drag) return; const k = scale(); x = drag.x + (e.clientX - drag.px) * k; y = drag.y + (e.clientY - drag.py) * k; draw(); });
    frame.addEventListener('pointerup', () => { drag = null; });
    frame.addEventListener('keydown', e => {
      const step = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
      if (step) { e.preventDefault(); x += step[0]; y += step[1]; draw(); }
    });
    frame.tabIndex = 0; frame.setAttribute('aria-label', 'Photo position. Use the arrow keys to move it.');
    d.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => d.close()));
    d.addEventListener('close', () => d.remove());
    d.querySelector('#crop-ok').addEventListener('click', () => {
      photo = cv.toDataURL('image/jpeg', 0.85); photoDirty = true; d.close(); drawPhoto();
    });
    d.showModal();
  }
  $('pp-photo-file').addEventListener('change', e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { CL.toast('Choose a JPG, PNG or WebP image', 'error'); return; }
    if (file.size > 8 * 1024 * 1024) { CL.toast('Choose an image under 8 MB', 'error'); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); if (img.width < 120 || img.height < 120) { CL.toast('That image is too small. Use one at least 300 pixels wide.', 'error'); return; } photoSource = img; cropper(img); };
    img.onerror = () => { URL.revokeObjectURL(url); CL.toast('That image could not be read', 'error'); };
    img.src = url;
  });
  $('pp-photo-edit').addEventListener('click', () => { if (photoSource) cropper(photoSource); });
  $('pp-photo-remove').addEventListener('click', () => { photo = ''; photoSource = null; photoDirty = true; drawPhoto(); });

  route(); drawAppointments(); drawWeek(); drawRepeat(); drawOff(); drawPhoto();
})(window.CL);
