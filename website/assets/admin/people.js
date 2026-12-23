/* Admin portal: Appointments, Professionals, Clients. Requires admin.js. */
(function (CL) {
  'use strict';
  const A = CL.Admin;
  const $ = id => document.getElementById(id);
  const tel = p => 'tel:' + String(p || '').replace(/\s/g, '');

  /* ================= Appointments ================= */
  const apf = { q: '', state: 'all', when: 'all', expert: '' };

  A.view('appointments', (el, arg) => {
    const all = CL.bookings.all();
    el.innerHTML = A.head('appointments', 'Appointments', 'Every consultation booked on the website. Open one to call, move, complete, cancel or refund it.',
      '<button type="button" class="btn btn-ghost" id="ap-csv"' + (all.length ? '' : ' disabled') + '>Export CSV</button>') +
      '<div class="toolbar">' + A.search('ap-q', 'Search by client, expert, phone or booking ID', apf.q) +
      A.select('ap-state', 'Status', [['all', 'All statuses'], ['upcoming', 'Upcoming'], ['completed', 'Completed'], ['cancelled', 'Cancelled']], apf.state) +
      A.select('ap-when', 'When', [['all', 'Any date'], ['today', 'Today'], ['week', 'Next 7 days'], ['past', 'Past']], apf.when) +
      A.select('ap-expert', 'Expert', [['', 'All experts']].concat(CL.EXPERTS_ALL.slice().sort((a, b) => a.n.localeCompare(b.n)).map(e => [e.id, e.n])), apf.expert) +
      '<span class="count" id="ap-n"></span></div><div id="ap-list"></div>';

    const draw = () => {
      const today = CL.ymd(CL.today()), week = CL.ymd(CL.addDays(CL.today(), 7));
      const rows = CL.bookings.all().filter(b => {
        if (apf.state !== 'all' && A.state(b) !== apf.state) return false;
        if (apf.expert && b.expertId !== apf.expert) return false;
        if (apf.when === 'today' && b.date !== today) return false;
        if (apf.when === 'week' && (b.date < today || b.date > week)) return false;
        if (apf.when === 'past' && !CL.bookings.isPast(b)) return false;
        return A.match(apf.q, b.id, b.invoiceNo, b.client.name, b.client.email, b.client.phone, A.expertName(b.expertId), b.question);
      }).sort((a, b) => {
        const ua = A.state(a) === 'upcoming', ub = A.state(b) === 'upcoming';
        if (ua !== ub) return ua ? -1 : 1;
        return ua ? (a.date + a.time).localeCompare(b.date + b.time) : (b.date + b.time).localeCompare(a.date + a.time);
      });
      $('ap-n').textContent = rows.length + (rows.length === 1 ? ' appointment' : ' appointments');
      $('ap-list').innerHTML = !all.length ? A.empty('No appointments yet', 'When a client books a consultation on the website, it appears here.', '<a class="btn btn-ghost" href="../experts.html" target="_blank" rel="noopener">Open the expert directory</a>')
        : !rows.length ? A.empty('No appointments match', 'Try a different search or filter.')
        : '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">When</th><th scope="col">Client</th><th scope="col">Expert</th><th scope="col">Question</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
          rows.map(b => '<tr class="clickable" data-open="' + b.id + '"><td data-label="When" class="nowrap"><b>' + CL.fmtDate(CL.parseYmd(b.date), { day: 'numeric', month: 'short' }) + '</b><span class="sub">' + CL.fmtTime(b.time) + '</span></td>' +
            '<td data-label="Client"><b>' + CL.esc(b.client.name) + '</b><span class="sub">' + CL.esc(b.client.phone) + '</span></td>' +
            '<td data-label="Expert">' + CL.esc(A.expertName(b.expertId)) + '</td>' +
            '<td data-label="Question"><div class="clip">' + CL.esc(b.question) + '</div></td>' +
            '<td data-label="Status">' + A.stateTag(b) + '</td>' +
            '<td class="acts"><button type="button" class="btn btn-ghost btn-sm" data-open="' + b.id + '">Open</button></td></tr>').join('') +
          '</tbody></table></div>';
    };
    const bind = (id, key, ev) => $(id).addEventListener(ev || 'change', e => { apf[key] = e.target.value.trim(); draw(); });
    bind('ap-q', 'q', 'input'); bind('ap-state', 'state'); bind('ap-when', 'when'); bind('ap-expert', 'expert');
    $('ap-list').addEventListener('click', e => { const t = e.target.closest('[data-open]'); if (t) openBooking(t.dataset.open); });
    $('ap-csv').addEventListener('click', () => {
      A.csv('counsellore-appointments.csv', ['Booking ID', 'Invoice', 'Date', 'Time', 'Status', 'Client', 'Email', 'Phone', 'Expert', 'Question', 'Fee', 'Payment ID', 'Paid at', 'Refund'],
        CL.bookings.all().map(b => [b.id, b.invoiceNo, b.date, b.time, A.state(b), b.client.name, b.client.email, b.client.phone, A.expertName(b.expertId), b.question, b.fee,
          b.payment && b.payment.paymentId, b.payment && b.payment.paidAt, b.refund ? b.refund.status : '']));
      A.log('Exported appointments');
    });
    draw();
    if (arg) openBooking(arg);
  });

  function openBooking(id) {
    const b = CL.bookings.get(id);
    if (!b) { CL.toast('That booking no longer exists', 'error'); return; }
    const e = CL.expert(b.expertId), state = A.state(b), refunded = b.refund && b.refund.status === 'refunded';
    const notes = b.adminNotes || [];
    A.dialog({
      wide: true,
      title: CL.esc(b.client.name) + ' with ' + CL.esc(e ? e.n : 'a removed expert'),
      sub: A.slot(b) + ' IST · ' + (b.minutes || 30) + ' minutes',
      body: '<p style="margin-bottom:16px">' + A.stateTag(b) + (b.rescheduledAt ? ' <span class="tag">Moved ' + A.d(b.rescheduledAt) + '</span>' : '') + '</p>' +
        '<div class="quote"><b>Question:</b> ' + CL.esc(b.question) + '</div>' +
        '<dl class="kv">' +
        '<dt>Client</dt><dd>' + CL.esc(b.client.name) + '<br><a href="mailto:' + CL.esc(b.client.email) + '">' + CL.esc(b.client.email) + '</a> · <a href="' + tel(b.client.phone) + '">' + CL.esc(b.client.phone) + '</a></dd>' +
        '<dt>Expert</dt><dd>' + (e ? CL.esc(e.n) + ', ' + CL.ROLE[e.r].label + (e.status !== 'active' ? ' <span class="tag tag--red">Suspended</span>' : '') : 'Removed') + '</dd>' +
        '<dt>Booking ID</dt><dd>' + CL.esc(b.id) + '</dd>' +
        '<dt>Booked</dt><dd>' + A.dt(b.createdAt) + '</dd>' +
        '<dt>Payment</dt><dd>' + (b.payment ? A.money(b.fee) + ' via ' + CL.esc(b.payment.method || 'Razorpay') + ', ' + CL.esc(b.payment.paymentId) + '<br><a href="../invoice.html?id=' + encodeURIComponent(b.id) + '&admin=1" target="_blank" rel="noopener">Invoice ' + CL.esc(b.invoiceNo) + '</a>' : 'Not paid') + '</dd>' +
        (b.status === 'cancelled' ? '<dt>Cancelled</dt><dd>' + A.dt(b.cancelledAt) + ' by ' + (b.cancelledBy === 'admin' ? 'an admin' : 'the client') + (b.cancelReason ? '<br>' + CL.esc(b.cancelReason) : '') + '</dd>' : '') +
        (b.refund ? '<dt>Refund</dt><dd>' + A.money(b.fee) + ' refunded ' + A.dt(b.refund.at) + (b.refund.reason ? '<br>' + CL.esc(b.refund.reason) : '') + '</dd>' : '') +
        '</dl>' +
        '<h3 style="font-size:16px;margin:22px 0 8px">Internal notes</h3>' +
        (notes.length ? '<ul class="mini" style="margin-bottom:12px">' + notes.map(n => '<li><div class="grow">' + CL.esc(n.text) + '<span style="display:block">' + CL.esc(n.by) + ', ' + A.dt(n.at) + '</span></div></li>').join('') + '</ul>' : '<p class="empty-line">Only admins see these notes.</p>') +
        '<form method="post" id="bk-note" style="display:flex;gap:8px;align-items:flex-start;margin-top:8px"><label class="sr-only" for="bk-note-t">Add a note</label><input class="input" id="bk-note-t" name="text" placeholder="Add a note, for example: called the client to confirm" data-rules="required" data-msg-required="Write the note first" style="flex:1"><button class="btn btn-ghost" type="submit">Add note</button></form>',
      foot: '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        (state === 'upcoming' ? '<button type="button" class="btn btn-ghost" id="bk-move">Move</button><button type="button" class="btn btn-ghost" id="bk-done">Mark completed</button><button type="button" class="btn btn-ghost" id="bk-cancel" style="color:var(--red)">Cancel</button>' : '') +
        (b.payment && !refunded ? '<button type="button" class="btn btn-ghost" id="bk-refund">Refund</button>' : '') +
        '</div><a class="btn btn-primary" href="' + tel(b.client.phone) + '">Call client</a>',
      onMount: d => {
        CL.form(d.querySelector('#bk-note'), v => {
          CL.bookings.update(b.id, { adminNotes: notes.concat({ text: v.text.trim(), by: A.me.email, at: new Date().toISOString() }) });
          A.log('Added a note to booking', b.id); openBooking(b.id);
        });
        const on = (sel, fn) => { const x = d.querySelector(sel); if (x) x.addEventListener('click', fn); };
        on('#bk-done', () => { CL.bookings.update(b.id, { status: 'completed', completedAt: new Date().toISOString() }); A.log('Marked booking completed', b.id + ', ' + b.client.name); CL.toast('Marked as completed'); A.refresh(); openBooking(b.id); });
        on('#bk-move', () => moveBooking(b));
        on('#bk-cancel', () => A.dialog({
          title: 'Cancel this call?',
          sub: CL.esc(b.client.name) + ' with ' + CL.esc(A.expertName(b.expertId)) + ', ' + A.slot(b),
          body: '<form method="post" id="cx-form"><div class="f"><label for="cx-reason">Reason</label><textarea class="input" id="cx-reason" name="reason" rows="3" data-rules="required" data-msg-required="Add a reason. The client sees it in their cancellation message."></textarea></div>' +
            (b.payment ? '<label class="check"><input type="checkbox" name="refund" checked> Refund ' + A.money(b.fee) + ' to the client</label>' : '') + '</form>',
          foot: '<button type="button" class="btn btn-ghost" data-close>Keep the booking</button><button type="button" class="btn btn-danger" id="cx-yes">Cancel the call</button>',
          onMount: d2 => {
            const f = d2.querySelector('#cx-form');
            CL.form(f, v => {
              const now = new Date().toISOString();
              const patch = { status: 'cancelled', cancelledAt: now, cancelledBy: 'admin', cancelReason: v.reason.trim() };
              if (v.refund) patch.refund = { status: 'refunded', at: now, by: A.me.email, reason: 'Cancelled by Counsellore: ' + v.reason.trim() };
              CL.bookings.update(b.id, patch);
              A.log('Cancelled booking' + (v.refund ? ' and refunded' : ''), b.id + ', ' + b.client.name + ': ' + v.reason.trim());
              CL.toast('Call cancelled' + (v.refund ? ' and refunded' : '')); A.refresh(); openBooking(b.id);
            });
            d2.querySelector('#cx-yes').addEventListener('click', () => f.requestSubmit());
          }
        }));
        on('#bk-refund', () => A.confirm({
          title: 'Refund ' + A.money(b.fee) + '?', message: 'The full fee goes back to ' + CL.esc(b.client.name) + ' through Razorpay. The invoice is marked refunded. This cannot be undone here.',
          reason: 'Reason for the refund', yes: 'Refund ' + A.money(b.fee), danger: true,
          onYes: reason => {
            CL.bookings.update(b.id, { refund: { status: 'refunded', at: new Date().toISOString(), by: A.me.email, reason } });
            A.log('Refunded booking', b.id + ', ' + A.money(b.fee) + ': ' + reason); CL.toast('Refund recorded'); A.refresh(); openBooking(b.id);
          }
        }));
      }
    });
  }

  function moveBooking(b) {
    const e = CL.expert(b.expertId);
    A.dialog({
      title: 'Move this call', sub: 'Currently ' + A.slot(b) + '. The client and ' + CL.esc(e ? e.n : 'the expert') + ' should agree the new time first.',
      body: '<form method="post" id="mv-form" class="form-grid"><div class="f"><label for="mv-date">New date</label><input class="input" type="date" id="mv-date" name="date" min="' + CL.ymd(CL.today()) + '" value="' + b.date + '" data-rules="required" data-msg-required="Choose a date"></div>' +
        '<div class="f"><label for="mv-time">New time</label><select class="input" id="mv-time" name="time">' + CL.SLOT_TIMES.map(t => '<option value="' + t + '"' + (t === b.time ? ' selected' : '') + '>' + CL.fmtTime(t) + '</option>').join('') + '</select></div>' +
        '<p class="hint full" id="mv-hint"></p></form>',
      foot: '<button type="button" class="btn btn-ghost" data-close>Back</button><button type="button" class="btn btn-primary" id="mv-yes">Move the call</button>',
      onMount: d => {
        const f = d.querySelector('#mv-form'), hint = d.querySelector('#mv-hint');
        const check = () => {
          const taken = CL.bookings.taken(b.expertId, f.elements.date.value).filter((t, i, arr) => !(f.elements.date.value === b.date && t === b.time));
          const clash = taken.includes(f.elements.time.value);
          hint.textContent = clash ? 'The expert already has a call at that time.' : 'The expert has no other call at that time.';
          hint.style.color = clash ? 'var(--red)' : '';
          return !clash;
        };
        f.addEventListener('change', check); check();
        CL.form(f, v => {
          if (!check()) { CL.toast('Choose a time when the expert is free', 'error'); return; }
          if (new Date(v.date + 'T' + v.time) < new Date()) { CL.toast('Choose a time in the future', 'error'); return; }
          CL.bookings.update(b.id, { date: v.date, time: v.time, rescheduledAt: new Date().toISOString() });
          A.log('Moved booking', b.id + ' to ' + v.date + ' ' + v.time); CL.toast('Call moved'); A.refresh(); openBooking(b.id);
        });
        d.querySelector('#mv-yes').addEventListener('click', () => f.requestSubmit());
      }
    });
  }
  A.openBooking = openBooking;

  /* ================= Professionals ================= */
  const prf = { tab: 'applications', q: '', role: '' };

  A.view('professionals', (el, arg) => {
    if (['applications', 'listed', 'decided'].includes(arg)) prf.tab = arg;
    const apps = CL.store.get('applications', []);
    const pending = apps.filter(a => a.status === 'pending'), decided = apps.filter(a => a.status !== 'pending');
    CL.loadExperts();
    el.innerHTML = A.head('professionals', 'Professionals', 'Review applications, and manage who is listed on the website.',
      '<a class="btn btn-ghost" href="../for-professionals.html#apply" target="_blank" rel="noopener">Open the application form</a>') +
      '<div class="tabs-row" role="tablist" aria-label="Professionals">' +
      [['applications', 'Applications', pending.length], ['listed', 'Listed', CL.EXPERTS_ALL.length], ['decided', 'Past decisions', decided.length]]
        .map(([k, l, n]) => '<button type="button" role="tab" aria-selected="' + (prf.tab === k) + '" data-tab="' + k + '">' + l + '<span class="n">' + n + '</span></button>').join('') +
      '</div><div class="toolbar">' + A.search('pr-q', 'Search by name, email or membership number', prf.q) +
      A.select('pr-role', 'Profession', [['', 'All professions'], ['ca', 'Chartered Accountants'], ['cs', 'Company Secretaries'], ['lawyer', 'Lawyers']], prf.role) +
      '<span class="count" id="pr-n"></span></div><div id="pr-list"></div>';

    const draw = () => {
      const q = prf.q, role = prf.role, list = $('pr-list');
      if (prf.tab === 'listed') {
        const rows = CL.EXPERTS_ALL.filter(e => (!role || e.r === role) && A.match(q, e.n, e.id, e.t.join(' '))).sort((a, b) => a.n.localeCompare(b.n));
        $('pr-n').textContent = rows.length + ' listed';
        const bks = CL.bookings.all();
        list.innerHTML = '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Professional</th><th scope="col">Specialisations</th><th scope="col">Next free slot</th><th scope="col" class="num">Upcoming</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
          rows.map(e => {
            const n = CL.nextSlot(e), up = bks.filter(b => b.expertId === e.id && A.state(b) === 'upcoming').length;
            return '<tr class="clickable" data-pro="' + e.id + '"><td data-label="Professional"><div class="who">' + CL.avatar(e) + '<div><b>' + CL.esc(e.n) + '</b><span>' + CL.ROLE[e.r].label + '</span></div></div></td>' +
              '<td data-label="Specialisations"><div class="clip">' + CL.esc(e.t.join(', ')) + '</div></td>' +
              '<td data-label="Next free slot" class="nowrap">' + (n ? CL.relDay(n.date) + ', ' + CL.fmtTime(n.time) : '<span class="muted">Fully booked</span>') + '</td>' +
              '<td data-label="Upcoming calls" class="num">' + up + '</td>' +
              '<td data-label="Status">' + (e.status === 'active' ? '<span class="tag tag--teal">Listed</span>' : '<span class="tag tag--red">Suspended</span>') + '</td>' +
              '<td class="acts"><button type="button" class="btn btn-ghost btn-sm" data-pro="' + e.id + '">Open</button></td></tr>';
          }).join('') + '</tbody></table></div>';
        return;
      }
      const src = prf.tab === 'applications' ? pending : decided;
      const rows = src.filter(a => (!role || a.profession === role) && A.match(q, a.name, a.email, a.membership, a.ref, a.phone))
        .sort((a, b) => String(b.decidedAt || b.submittedAt).localeCompare(String(a.decidedAt || a.submittedAt)));
      $('pr-n').textContent = rows.length + (rows.length === 1 ? ' application' : ' applications');
      list.innerHTML = !src.length ? (prf.tab === 'applications'
          ? A.empty('No applications to review', 'When a CA, CS or lawyer applies on the Join page, their application waits here for you to approve or reject.')
          : A.empty('No decisions yet', 'Approved and rejected applications are kept here.'))
        : !rows.length ? A.empty('No applications match', 'Try a different search or filter.')
        : '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Applicant</th><th scope="col">Membership</th><th scope="col">Contact</th><th scope="col">' + (prf.tab === 'applications' ? 'Applied' : 'Decision') + '</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
          rows.map(a => '<tr class="clickable" data-app="' + a.ref + '"><td data-label="Applicant"><div class="who"><span class="av ' + a.profession + '" aria-hidden="true">' + CL.initials(a.name) + '</span><div><b>' + CL.esc(a.name) + '</b><span>' + CL.ROLE[a.profession].label + '</span></div></div></td>' +
            '<td data-label="Membership">' + CL.ROLE[a.profession].body + ' ' + CL.esc(a.membership) + '</td>' +
            '<td data-label="Contact"><span class="sub" style="color:var(--ink)">' + CL.esc(a.email) + '</span><span class="sub">' + CL.esc(a.phone) + '</span></td>' +
            '<td data-label="' + (prf.tab === 'applications' ? 'Applied' : 'Decision') + '" class="nowrap">' + (a.status === 'pending' ? A.ago(a.submittedAt) : (a.status === 'approved' ? '<span class="tag tag--teal">Approved</span>' : '<span class="tag tag--red">Rejected</span>') + '<span class="sub">' + A.d(a.decidedAt) + '</span>') + '</td>' +
            '<td class="acts"><button type="button" class="btn ' + (a.status === 'pending' ? 'btn-primary' : 'btn-ghost') + ' btn-sm" data-app="' + a.ref + '">' + (a.status === 'pending' ? 'Review' : 'Open') + '</button></td></tr>').join('') +
          '</tbody></table></div>';
    };
    el.querySelectorAll('[data-tab]').forEach(t => t.addEventListener('click', () => { location.hash = 'professionals/' + t.dataset.tab; }));
    $('pr-q').addEventListener('input', e => { prf.q = e.target.value.trim(); draw(); });
    $('pr-role').addEventListener('change', e => { prf.role = e.target.value; draw(); });
    $('pr-list').addEventListener('click', e => {
      const a = e.target.closest('[data-app]'), p = e.target.closest('[data-pro]');
      if (a) openApplication(a.dataset.app); else if (p) openPro(p.dataset.pro);
    });
    draw();
  });

  const saveApps = fn => { const apps = CL.store.get('applications', []); fn(apps); CL.store.set('applications', apps); CL.loadExperts(); };
  const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

  function openApplication(ref) {
    const a = CL.store.get('applications', []).find(x => x.ref === ref);
    if (!a) return;
    const R = CL.ROLE[a.profession];
    A.dialog({
      wide: true, title: CL.esc(a.name), sub: R.label + ' · applied ' + A.dt(a.submittedAt) + ' · ref ' + CL.esc(a.ref),
      body: (a.status !== 'pending' ? '<p style="margin-bottom:16px">' + (a.status === 'approved' ? '<span class="tag tag--teal">Approved</span>' : '<span class="tag tag--red">Rejected</span>') + ' ' + A.dt(a.decidedAt) + ' by ' + CL.esc(a.decidedBy || 'an admin') + (a.reason ? '<br><span class="muted">' + CL.esc(a.reason) + '</span>' : '') + '</p>' : '') +
        '<dl class="kv">' +
        '<dt>' + R.body + ' membership</dt><dd><b>' + CL.esc(a.membership) + '</b><br><span class="hint">Check this number against the ' + R.body + ' member register before approving.</span></dd>' +
        '<dt>Email</dt><dd><a href="mailto:' + CL.esc(a.email) + '">' + CL.esc(a.email) + '</a></dd>' +
        '<dt>Phone</dt><dd><a href="' + tel(a.phone) + '">' + CL.esc(a.phone) + '</a></dd>' +
        (a.dob ? '<dt>Date of birth</dt><dd>' + CL.esc(a.dob) + '</dd>' : '') +
        '<dt>Years in practice</dt><dd>' + CL.esc(a.years || '') + '</dd>' +
        '<dt>Languages</dt><dd>' + CL.esc(a.languages || '') + '</dd>' +
        '<dt>Specialisations</dt><dd>' + ((a.specialisations || []).map(s => '<div style="margin-bottom:8px"><span class="tag tag--teal">' + CL.esc(s) + '</span>' + ((a.subs || {})[s] && a.subs[s].length ? '<div class="sub" style="margin-top:4px;font-size:13px;color:var(--muted)">' + a.subs[s].map(x => CL.esc(x)).join(' · ') + '</div>' : '') + '</div>').join('') || '<span class="muted">None chosen</span>') + '</dd>' +
        (a.gstin ? '<dt>GSTIN</dt><dd>' + CL.esc(a.gstin) + '</dd>' : '') +
        '<dt>Bio</dt><dd>' + CL.esc(a.bio || '') + '</dd>' +
        '<dt>Documents</dt><dd>' + ((a.documents || []).length ? '<ul class="doc-list">' + a.documents.map(d => '<li><span>' + CL.esc(d.type) + '</span><span class="muted">' + CL.esc(d.name) + ', ' + Math.max(1, Math.round(d.size / 1024)) + ' KB</span></li>').join('') + '</ul><p class="hint" style="margin-top:6px">On the live site the files open from secure storage. This build keeps only their names.</p>' : '<span class="muted">None uploaded</span>') + '</dd>' +
        '</dl>',
      foot: a.status === 'pending'
        ? '<button type="button" class="btn btn-ghost" id="app-reject" style="color:var(--red)">Reject</button><button type="button" class="btn btn-primary" id="app-approve">Approve and list</button>'
        : (a.status === 'approved' ? '<span></span><button type="button" class="btn btn-ghost" id="app-pro">Open their listing</button>' : '<span></span><button type="button" class="btn btn-ghost" data-close>Close</button>'),
      onMount: d => {
        const on = (sel, fn) => { const x = d.querySelector(sel); if (x) x.addEventListener('click', fn); };
        on('#app-pro', () => openPro(a.expertId));
        on('#app-approve', () => A.confirm({
          title: 'Approve ' + CL.esc(a.name) + '?',
          message: 'They will be listed on the website as a verified ' + R.label + ' and can sign in to the professional dashboard to open slots. Confirm you have checked their ' + R.body + ' membership.',
          yes: 'Approve and list',
          onYes: () => {
            let id = 'pro-' + slugify(a.name);
            if (CL.expert(id)) id += '-' + a.ref.slice(-4).toLowerCase();
            const now = new Date().toISOString();
            saveApps(apps => { const x = apps.find(y => y.ref === ref); Object.assign(x, { status: 'approved', expertId: id, decidedAt: now, decidedBy: A.me.email }); });
            const listed = CL.store.get('listed', {}); listed[id] = { n: a.name, r: a.profession, t: (a.specialisations || []).slice(0, 5), subs: a.subs || {}, bio: a.bio || '', joined: now };
            CL.store.set('listed', listed); CL.loadExperts();
            A.log('Approved professional', a.name + ' (' + R.short + ', ' + a.membership + ')');
            CL.toast(a.name + ' is now listed'); A.refresh(); openApplication(ref);
          }
        }));
        on('#app-reject', () => A.confirm({
          title: 'Reject ' + CL.esc(a.name) + '\'s application?', message: 'They will not be listed. Tell them why so they can reapply with the right details.',
          reason: 'Reason', reasonHint: 'For example: the membership number does not match the name on the register.', yes: 'Reject application', danger: true,
          onYes: reason => {
            saveApps(apps => { const x = apps.find(y => y.ref === ref); Object.assign(x, { status: 'rejected', reason, decidedAt: new Date().toISOString(), decidedBy: A.me.email }); });
            A.log('Rejected application', a.name + ': ' + reason); CL.toast('Application rejected'); A.refresh(); A.close();
          }
        }));
      }
    });
  }

  function openPro(id) {
    CL.loadExperts();
    const e = CL.expert(id);
    if (!e) return;
    const bks = CL.bookings.all().filter(b => b.expertId === id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const up = bks.filter(b => A.state(b) === 'upcoming');
    const sched = CL.scheduleFor(id), prof = CL.store.get('proProfile:' + id, {});
    const slots7 = [1, 2, 3, 4, 5, 6, 7].reduce((n, i) => n + CL.slotsFor(e, CL.addDays(CL.today(), i)).length, 0);
    const earned = bks.filter(b => b.payment && b.status !== 'cancelled' && !(b.refund && b.refund.status === 'refunded')).reduce((s, b) => s + b.fee, 0);
    A.dialog({
      wide: true, title: CL.esc(e.n), sub: CL.ROLE[e.r].label + (e.joined ? ' · joined ' + A.d(e.joined) : '') + (CL.isBase(id) ? '' : ' · approved through the portal'),
      body: '<p style="margin-bottom:16px">' + (e.status === 'active' ? '<span class="tag tag--teal">Listed</span>' : '<span class="tag tag--red">Suspended</span>') + '</p>' +
        '<div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:20px"><div class="kpi"><b>' + up.length + '</b><span>Upcoming calls</span></div><div class="kpi"><b>' + slots7 + '</b><span>Open slots, next 7 days</span></div><div class="kpi"><b>' + A.money(earned) + '</b><span>Fees collected</span></div></div>' +
        '<dl class="kv"><dt>Specialisations</dt><dd>' + e.t.map(s => '<div style="margin-bottom:8px"><span class="tag tag--teal">' + CL.esc(s) + '</span>' + ((e.subs || {})[s] ? '<div style="margin-top:4px;font-size:13px;color:var(--muted)">' + e.subs[s].map(x => CL.esc(x)).join(' · ') + '</div>' : '') + '</div>').join('') + '</dd>' +
        (prof.bio ? '<dt>Bio</dt><dd>' + CL.esc(prof.bio) + '</dd>' : '') + (prof.languages ? '<dt>Languages</dt><dd>' + CL.esc(prof.languages) + '</dd>' : '') +
        '<dt>Schedule</dt><dd>' + (sched ? 'Set by the professional' + ((sched.off || []).length ? ', ' + sched.off.length + ' days off' : '') : 'Default weekly pattern') + '</dd>' +
        (e.status !== 'active' ? '<dt>Suspended</dt><dd>' + CL.esc((CL.store.get('proStatusNote', {})[id] || {}).reason || '') + '</dd>' : '') + '</dl>' +
        '<h3 style="font-size:16px;margin:22px 0 8px">Calls</h3>' +
        (bks.length ? '<ul class="mini">' + bks.slice(0, 12).map(b => '<li><div class="grow"><b>' + CL.esc(b.client.name) + '</b><span class="clip" style="display:block">' + CL.esc(b.question) + '</span></div>' + A.stateTag(b) + '<button type="button" class="btn btn-link btn-sm" data-bk="' + b.id + '">' + CL.fmtDate(CL.parseYmd(b.date), { day: 'numeric', month: 'short' }) + ', ' + CL.fmtTime(b.time) + '</button></li>').join('') + '</ul>' : '<p class="empty-line">No calls booked yet.</p>'),
      foot: '<a class="btn btn-ghost" href="../experts.html?q=' + encodeURIComponent(e.n) + '" target="_blank" rel="noopener">See their listing</a>' +
        (e.status === 'active' ? '<button type="button" class="btn btn-ghost" id="pro-suspend" style="color:var(--red)">Suspend</button>' : '<button type="button" class="btn btn-primary" id="pro-restore">Reactivate</button>'),
      onMount: d => {
        d.querySelectorAll('[data-bk]').forEach(x => x.addEventListener('click', () => openBooking(x.dataset.bk)));
        const setStatus = (status, reason) => {
          const st = CL.store.get('proStatus', {}), notes = CL.store.get('proStatusNote', {});
          if (status === 'active') { delete st[id]; delete notes[id]; } else { st[id] = status; notes[id] = { reason, at: new Date().toISOString(), by: A.me.email }; }
          CL.store.set('proStatus', st); CL.store.set('proStatusNote', notes); CL.loadExperts();
        };
        const s = d.querySelector('#pro-suspend');
        if (s) s.addEventListener('click', () => A.confirm({
          title: 'Suspend ' + CL.esc(e.n) + '?',
          message: 'They disappear from the website, nobody can book them and they cannot sign in to their dashboard.' + (up.length ? ' <b>They have ' + up.length + ' upcoming ' + (up.length === 1 ? 'call' : 'calls') + '.</b> Those stay booked: move, reassign or cancel them from Appointments.' : ''),
          reason: 'Reason (kept in the activity log)', yes: 'Suspend', danger: true,
          onYes: reason => { setStatus('suspended', reason); A.log('Suspended professional', e.n + ': ' + reason); CL.toast(e.n + ' is suspended'); A.refresh(); openPro(id); }
        }));
        const r = d.querySelector('#pro-restore');
        if (r) r.addEventListener('click', () => { setStatus('active'); A.log('Reactivated professional', e.n); CL.toast(e.n + ' is listed again'); A.refresh(); openPro(id); });
      }
    });
  }

  /* ================= Clients ================= */
  const clf = { q: '', status: 'all' };
  /** Everyone who has an account or has booked, merged by email. */
  A.clients = () => {
    const acc = CL.store.get('accounts', {}), flags = CL.store.get('userFlags', {}), map = {};
    Object.keys(acc).forEach(email => { map[email] = { email, name: acc[email].name || '', phone: acc[email].phone || '', createdAt: acc[email].createdAt, lastSignIn: acc[email].lastSignIn, hasAccount: true, verified: acc[email].verified === true, verifiedAt: acc[email].verifiedAt, bookings: [] }; });
    CL.bookings.all().forEach(b => {
      const c = map[b.client.email] || (map[b.client.email] = { email: b.client.email, name: b.client.name, phone: b.client.phone, createdAt: b.createdAt, hasAccount: false, bookings: [] });
      c.bookings.push(b);
      if (!c.name) c.name = b.client.name; if (!c.phone) c.phone = b.client.phone;
    });
    return Object.values(map).map(c => Object.assign(c, {
      blocked: !!(flags[c.email] || {}).blocked, flag: flags[c.email] || null,
      spent: c.bookings.filter(b => b.payment && !(b.refund && b.refund.status === 'refunded')).reduce((s, b) => s + b.fee, 0)
    }));
  };

  A.view('clients', (el, arg) => {
    const all = A.clients();
    el.innerHTML = A.head('clients', 'Clients', 'Everyone who has signed up or booked a call. Block an account to stop it signing in and booking.',
      '<button type="button" class="btn btn-ghost" id="cl-csv"' + (all.length ? '' : ' disabled') + '>Export CSV</button>') +
      '<div class="toolbar">' + A.search('cl-q', 'Search by name, email or phone', clf.q) +
      A.select('cl-status', 'Status', [['all', 'All clients'], ['booked', 'Have booked'], ['never', 'Never booked'], ['unverified', 'Number not verified'], ['blocked', 'Blocked']], clf.status) +
      '<span class="count" id="cl-n"></span></div><div id="cl-list"></div>';
    const draw = () => {
      const rows = A.clients().filter(c => {
        if (clf.status === 'booked' && !c.bookings.length) return false;
        if (clf.status === 'never' && c.bookings.length) return false;
        if (clf.status === 'blocked' && !c.blocked) return false;
        if (clf.status === 'unverified' && (!c.hasAccount || c.verified)) return false;
        return A.match(clf.q, c.name, c.email, c.phone);
      }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      $('cl-n').textContent = rows.length + (rows.length === 1 ? ' client' : ' clients');
      $('cl-list').innerHTML = !all.length ? A.empty('No clients yet', 'People who create an account or book a call on the website appear here.')
        : !rows.length ? A.empty('No clients match', 'Try a different search or filter.')
        : '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Client</th><th scope="col">Phone</th><th scope="col">Joined</th><th scope="col" class="num">Calls</th><th scope="col" class="num">Paid</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
          rows.map(c => '<tr class="clickable" data-cl="' + CL.esc(c.email) + '"><td data-label="Client"><div class="who"><span class="av" aria-hidden="true">' + CL.initials(c.name || c.email) + '</span><div><b>' + CL.esc(c.name || 'No name') + '</b><span>' + CL.esc(c.email) + '</span></div></div></td>' +
            '<td data-label="Phone" class="nowrap">' + CL.esc(c.phone || '') + '</td><td data-label="Joined" class="nowrap">' + A.d(c.createdAt) + '</td>' +
            '<td data-label="Calls" class="num">' + c.bookings.length + '</td><td data-label="Paid" class="num">' + A.money(c.spent) + '</td>' +
            '<td data-label="Status">' + (c.blocked ? '<span class="tag tag--red">Blocked</span>' : !c.hasAccount ? '<span class="tag">No account</span>' : c.verified ? '<span class="tag tag--teal">Verified</span>' : '<span class="tag tag--gold">Not verified</span>') + '</td>' +
            '<td class="acts"><button type="button" class="btn btn-ghost btn-sm" data-cl="' + CL.esc(c.email) + '">Open</button></td></tr>').join('') +
          '</tbody></table></div>';
    };
    $('cl-q').addEventListener('input', e => { clf.q = e.target.value.trim(); draw(); });
    $('cl-status').addEventListener('change', e => { clf.status = e.target.value; draw(); });
    $('cl-list').addEventListener('click', e => { const t = e.target.closest('[data-cl]'); if (t) openClient(t.dataset.cl); });
    $('cl-csv').addEventListener('click', () => {
      A.csv('counsellore-clients.csv', ['Name', 'Email', 'Phone', 'Joined', 'Number verified', 'Calls', 'Paid', 'Status'], A.clients().map(c => [c.name, c.email, c.phone, c.createdAt, c.verified ? (c.verifiedAt || 'yes') : 'no', c.bookings.length, c.spent, c.blocked ? 'blocked' : 'active']));
      A.log('Exported clients');
    });
    draw();
    if (arg) openClient(arg);
  });

  function openClient(email) {
    const c = A.clients().find(x => x.email === email);
    if (!c) return;
    const bks = c.bookings.slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    A.dialog({
      wide: true, title: CL.esc(c.name || c.email), sub: c.hasAccount ? 'Account created ' + A.d(c.createdAt) + (c.lastSignIn ? ' · last signed in ' + A.ago(c.lastSignIn) : '') : 'Booked as a guest',
      body: (c.blocked ? '<p style="margin-bottom:16px"><span class="tag tag--red">Blocked</span> ' + A.dt(c.flag.at) + (c.flag.reason ? '<br><span class="muted">' + CL.esc(c.flag.reason) + '</span>' : '') + '</p>' : '') +
        '<dl class="kv"><dt>Email</dt><dd><a href="mailto:' + CL.esc(c.email) + '">' + CL.esc(c.email) + '</a></dd>' +
        '<dt>Phone</dt><dd>' + (c.phone ? '<a href="' + tel(c.phone) + '">' + CL.esc(c.phone) + '</a>' : '<span class="muted">Not given</span>') + '</dd>' +
        (c.hasAccount ? '<dt>WhatsApp verified</dt><dd>' + (c.verified ? 'Yes' + (c.verifiedAt ? ', ' + A.dt(c.verifiedAt) : '') : '<span class="tag tag--gold">Not yet</span> They cannot sign in until they enter the code sent to their WhatsApp.') + '</dd>' : '') +
         
        '<dt>Paid in total</dt><dd>' + A.money(c.spent) + '</dd></dl>' +
        '<h3 style="font-size:16px;margin:22px 0 8px">Calls</h3>' +
        (bks.length ? '<ul class="mini">' + bks.map(b => '<li><div class="grow"><b>' + CL.esc(A.expertName(b.expertId)) + '</b><span class="clip" style="display:block">' + CL.esc(b.question) + '</span></div>' + A.stateTag(b) + '<button type="button" class="btn btn-link btn-sm" data-bk="' + b.id + '">' + CL.fmtDate(CL.parseYmd(b.date), { day: 'numeric', month: 'short' }) + ', ' + CL.fmtTime(b.time) + '</button></li>').join('') + '</ul>' : '<p class="empty-line">No calls booked.</p>'),
      foot: '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (c.hasAccount ? '<button type="button" class="btn btn-ghost" id="cl-del" style="color:var(--red)">Delete account</button>' : '') +
        (c.hasAccount && !c.verified ? '<button type="button" class="btn btn-ghost" id="cl-verify">Mark as verified</button>' : '') + '</div>' +
        (c.blocked ? '<button type="button" class="btn btn-primary" id="cl-unblock">Unblock</button>' : '<button type="button" class="btn btn-ghost" id="cl-block">Block</button>'),
      onMount: d => {
        d.querySelectorAll('[data-bk]').forEach(x => x.addEventListener('click', () => openBooking(x.dataset.bk)));
        const flags = () => CL.store.get('userFlags', {});
        const on = (sel, fn) => { const x = d.querySelector(sel); if (x) x.addEventListener('click', fn); };
        on('#cl-block', () => A.confirm({
          title: 'Block ' + CL.esc(c.name || c.email) + '?', message: 'They cannot sign in or book. Calls already booked stay booked: cancel them from Appointments if needed.',
          reason: 'Reason (kept in the activity log)', yes: 'Block', danger: true,
          onYes: reason => { const f = flags(); f[email] = { blocked: true, reason, at: new Date().toISOString(), by: A.me.email }; CL.store.set('userFlags', f); A.log('Blocked client', email + ': ' + reason); CL.toast('Client blocked'); A.refresh(); openClient(email); }
        }));
        on('#cl-verify', () => A.confirm({
          title: 'Mark ' + CL.esc(c.name || c.email) + ' as verified?', message: 'Do this only if you have confirmed ' + CL.esc(c.phone || 'their number') + ' belongs to them, for example on a call. They can then sign in without a WhatsApp code.',
          reason: 'How you confirmed it (kept in the activity log)', yes: 'Mark as verified',
          onYes: reason => { const acc = CL.store.get('accounts', {}); acc[email] = Object.assign({}, acc[email], { verified: true, verifiedAt: new Date().toISOString(), verifiedBy: A.me.email }); CL.store.set('accounts', acc); A.log('Verified client by hand', email + ': ' + reason); CL.toast('Marked as verified'); A.refresh(); openClient(email); }
        }));
        on('#cl-unblock', () => { const f = flags(); delete f[email]; CL.store.set('userFlags', f); A.log('Unblocked client', email); CL.toast('Client unblocked'); A.refresh(); openClient(email); });
        on('#cl-del', () => A.confirm({
          title: 'Delete this account?', message: 'Their sign-in, saved profile and preferences are deleted. Booking and invoice records are kept, because the law requires us to keep tax records. This cannot be undone.',
          yes: 'Delete account', danger: true,
          onYes: () => {
            const acc = CL.store.get('accounts', {}); delete acc[email]; CL.store.set('accounts', acc);
            CL.store.remove('profile:' + email); CL.store.remove('prefs:' + email);
            const s = CL.session.get(); if (s && s.email === email) CL.session.signOut();
            A.log('Deleted client account', email); CL.toast('Account deleted'); A.refresh();
          }
        }));
      }
    });
  }
})(window.CL);
