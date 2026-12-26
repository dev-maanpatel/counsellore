/* Client account: consultations (reschedule, cancel, calendar), invoices, profile, notifications, data.
   Views by hash: #consults (default), #invoices, #profile. Requires core, data, booking. */
(function (CL) {
  'use strict';
  const me = CL.session.require('client');
  if (!me) return;
  const $ = id => document.getElementById(id);
  const CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" width="16" height="16"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';

  function paintMe() {
    const s = CL.session.get();
    $('me-name').textContent = s.name || s.email;
    $('me-email').textContent = s.email;
    $('me-av').textContent = CL.initials(s.name || s.email);
  }
  paintMe();
  CL.$$('[data-signout]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); CL.session.signOut().then(() => { location.href = CL.url('index.html'); }, err => CL.toast(err.message, 'error')); }));

  /* Routing */
  const VIEWS = ['consults', 'invoices', 'profile'];
  function route() {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'consults';
    VIEWS.forEach(x => $('v-' + x).classList.toggle('on', x === v));
    CL.$$('.side nav [data-v]').forEach(a => { a.classList.toggle('on', a.dataset.v === v); if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = { consults: 'Your consultations', invoices: 'Invoices', profile: 'Profile and settings' }[v] + ' | Counsellore';
  }
  addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

  /* Confirm dialog */
  const dlg = $('confirm');
  CL.$$('[data-close]', dlg).forEach(b => b.addEventListener('click', () => dlg.close()));
  function confirmBox({ title, message, yes, no, onYes }) {
    $('confirm-h').textContent = title; $('confirm-msg').textContent = message;
    $('confirm-yes').textContent = yes; $('confirm-no').textContent = no || 'Keep it';
    $('confirm-yes').onclick = () => { dlg.close(); onYes(); };
    dlg.showModal();
  }

  /* Consultations */
  const mine = () => CL.bookings.all().slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const when = b => CL.fmtDate(CL.parseYmd(b.date), { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + CL.fmtTime(b.time);
  const isDone = b => b.status === 'completed' || CL.bookings.isPast(b);

  function row(b, isNext) {
    const e = CL.expert(b.expertId) || { id: '', n: 'Expert', r: 'ca', t: [] };
    const cancelled = b.status === 'cancelled', done = !cancelled && isDone(b), refunded = b.refund && b.refund.status === 'refunded';
    const status = cancelled ? '<span class="tag tag--red">Cancelled' + (refunded ? ', refunded' : '') + '</span>' : done ? '<span class="tag">Completed</span>' : '<span class="tag tag--teal">Confirmed</span>';
    const actions = cancelled || done
      ? '<a class="btn btn-ghost btn-sm" href="' + CL.url('invoice.html') + '?id=' + encodeURIComponent(b.id) + '">Invoice</a>' + (e.id ? '<button type="button" class="btn btn-primary btn-sm" data-again="' + e.id + '">Book again</button>' : '')
      : '<button type="button" class="btn btn-ghost btn-sm" data-ics="' + b.id + '">' + CAL + ' Add to calendar</button><button type="button" class="btn btn-ghost btn-sm" data-move="' + b.id + '">Reschedule</button><button type="button" class="btn btn-link btn-sm" data-cancel="' + b.id + '">Cancel</button>';
    return '<div class="bk' + (isNext ? ' bk--next' : '') + '">' + CL.avatar(e) + '<div>' +
      (isNext ? '<p class="small muted">Your next call</p><p class="when">' + when(b) + '</p>' : '') +
      '<h3>' + CL.esc(e.n) + ' ' + status + '</h3>' +
      '<p class="meta">' + (isNext ? CL.ROLE[e.r].label + ' will call ' + CL.esc(b.client.phone) : when(b) + '. ' + CL.ROLE[e.r].label) + '</p>' +
      '<p class="q">' + CL.esc(b.question) + '</p></div><div class="actions">' + actions + '</div></div>';
  }

  function drawConsults() {
    const all = mine(), first = (CL.session.get().name || '').split(' ')[0];
    const up = all.filter(b => b.status !== 'cancelled' && !isDone(b));
    const past = all.filter(b => b.status === 'cancelled' || isDone(b)).reverse();
    const c = $('count-up'); c.hidden = !up.length; c.textContent = up.length + ' upcoming';
    $('consults-sub').textContent = 'Hello ' + first + '. ' + (all.length ? up.length + ' upcoming, ' + past.length + ' past.' : 'Your consultations will appear here.');
    if (!all.length) {
      $('consults').innerHTML = '<div class="empty-state"><h3>No consultations yet</h3><p>Book a verified CA, CS or lawyer for ' + CL.money(CL.FEE) + '. They call you at the time you choose.</p><a class="btn btn-primary" href="' + CL.url('experts.html') + '">Find an expert</a></div>';
      return;
    }
    $('consults').innerHTML =
      (up.length ? row(up[0], true) + (up.length > 1 ? '<h3 class="sec" style="margin-top:28px">Also coming up</h3><div class="bk-list">' + up.slice(1).map(b => row(b)).join('') + '</div>' : '')
        : '<div class="empty-state" style="margin-bottom:28px"><h3>Nothing booked right now</h3><p>Need another answer? Book a call with any expert.</p><a class="btn btn-primary" href="' + CL.url('experts.html') + '">Find an expert</a></div>') +
      (past.length ? '<h3 class="sec" style="margin-top:28px">Past consultations</h3><div class="bk-list">' + past.map(b => row(b)).join('') + '</div>' : '');
  }

  $('consults').addEventListener('click', e => {
    const again = e.target.closest('[data-again]'), ics = e.target.closest('[data-ics]'), move = e.target.closest('[data-move]'), cancel = e.target.closest('[data-cancel]');
    if (again) CL.Booking.open({ expertId: again.dataset.again, onClose: () => { drawConsults(); drawInvoices(); } });
    if (ics) {
      const b = CL.bookings.get(ics.dataset.ics), ex = CL.expert(b.expertId);
      CL.download('counsellore-' + b.id + '.ics', CL.ics({ uid: b.id, title: 'Counsellore call with ' + ex.n, date: b.date, time: b.time, minutes: b.minutes,
        description: CL.ROLE[ex.r].label + ' ' + ex.n + ' will call you on ' + b.client.phone + '. Booking ' + b.id + '.' }), 'text/calendar');
    }
    if (move) {
      const b = CL.bookings.get(move.dataset.move);
      CL.Booking.open({ expertId: b.expertId, rescheduleId: b.id, onClose: () => { drawConsults(); drawInvoices(); } });
    }
    if (cancel) {
      const b = CL.bookings.get(cancel.dataset.cancel), ex = CL.expert(b.expertId);
      confirmBox({ title: 'Cancel your call with ' + ex.n + '?',
        message: 'Under our refund policy, the fee is not refunded when you cancel a scheduled call. If the time no longer works, you can reschedule instead at no cost.',
        yes: 'Cancel the call', no: 'Keep my booking',
        onYes: async () => {
          try { CL.bookings.put((await CL.api('POST', '/bookings/' + b.id + '/cancel')).booking); drawConsults(); drawInvoices(); CL.toast('Call cancelled'); }
          catch (err) { CL.toast(err.message, 'error'); }
        } });
    }
  });

  /* Invoices */
  function drawInvoices() {
    const paid = mine().filter(b => b.payment).reverse();
    $('invoices').innerHTML = paid.length
      ? '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Invoice</th><th scope="col">Paid on</th><th scope="col">Consultation</th><th scope="col">Amount</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
        paid.map(b => {
          const ex = CL.expert(b.expertId);
          return '<tr><td data-label="Invoice"><b>' + CL.esc(b.invoiceNo) + '</b></td><td data-label="Paid on" class="nowrap">' + CL.fmtDate(new Date(b.payment.paidAt), { day: 'numeric', month: 'short', year: 'numeric' }) + '</td>' +
            '<td data-label="Consultation">' + CL.esc(ex ? ex.n : '') + ', ' + CL.fmtDate(CL.parseYmd(b.date), { day: 'numeric', month: 'short' }) + (b.refund && b.refund.status === 'refunded' ? ' <span class="tag tag--red">Refunded</span>' : '') + '</td><td data-label="Amount" class="nowrap">' + CL.money(b.fee) + '</td>' +
            '<td data-label=""><a class="btn btn-ghost btn-sm" href="' + CL.url('invoice.html') + '?id=' + encodeURIComponent(b.id) + '">View invoice</a></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<div class="empty-state"><h3>No invoices yet</h3><p>Your GST invoice appears here as soon as you pay for a consultation.</p><a class="btn btn-primary" href="' + CL.url('experts.html') + '">Find an expert</a></div>';
  }

  /* Profile */
  const pf = $('f-profile');
  function fillProfile() {
    const s = CL.session.get();
    pf.elements.name.value = s.name || ''; pf.elements.phone.value = s.phone || ''; pf.elements.email.value = s.email;
  }
  /* A new phone number must be verified on WhatsApp before it is saved. */
  function verifyPhone(phone) {
    const d = document.createElement('dialog');
    d.className = 'dialog'; d.setAttribute('aria-labelledby', 'vp-h');
    d.innerHTML = '<div class="dialog__head"><div><h2 id="vp-h">Verify your new number</h2><p>Your number is only changed once you enter the code.</p></div><button type="button" class="icon-btn" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="dialog__body" id="vp-host"></div>';
    document.body.appendChild(d);
    d.querySelector('[data-close]').addEventListener('click', () => d.close());
    d.addEventListener('close', () => d.remove());
    d.showModal();
    CL.otpForm(d.querySelector('#vp-host'), { id: 'vp-otp', submitLabel: 'Verify number',
      send: () => CL.api('POST', '/account/phone', { phone }), verify: (ref, code) => CL.api('POST', '/account/phone/verify', { ref, code }),
      onVerified: r => { CL.session.update({ phone: r.phone }); d.close(); fillProfile(); CL.toast('Number changed'); } });
  }
  CL.form(pf, async v => {
    const s = CL.session.get(), newPhone = CL.normalisePhone(v.phone);
    if (v.name !== s.name) { CL.session.update(await CL.api('PATCH', '/account', { name: v.name })); paintMe(); }
    if (newPhone !== s.phone) { verifyPhone(newPhone); return; }
    CL.toast('Changes saved');
  });
  const prefs = Object.assign({ remind: true, deadlines: true, guides: false }, CL.store.get('prefs', {}));
  CL.$$('[data-pref]').forEach(i => {
    i.checked = !!prefs[i.dataset.pref];
    i.addEventListener('change', async () => {
      const next = Object.assign({}, prefs, { [i.dataset.pref]: i.checked });
      try { await CL.api('PUT', '/account/prefs', next); Object.assign(prefs, next); CL.toast(i.checked ? 'Turned on' : 'Turned off'); }
      catch (err) { i.checked = !i.checked; CL.toast(err.message, 'error'); }
    });
  });
  $('data-download').addEventListener('click', () => {
    CL.download('counsellore-my-data.json', JSON.stringify({ exportedAt: new Date().toISOString(), profile: CL.session.get(), notifications: prefs, consultations: mine() }, null, 2), 'application/json');
  });
  $('data-delete').addEventListener('click', () => confirmBox({
    title: 'Delete your account?', message: 'This deletes your sign-in, profile and preferences. Records of paid consultations and their invoices are kept, because tax law requires us to keep them. It cannot be undone. Download your data first if you want a copy.',
    yes: 'Delete my account', no: 'Keep my account',
    onYes: async () => {
      try { await CL.api('DELETE', '/account'); location.href = CL.url('index.html'); }
      catch (err) { CL.toast(err.message, 'error'); }
    }
  }));

  route(); drawConsults(); drawInvoices(); fillProfile();
})(window.CL);
