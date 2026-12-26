/* Counsellore booking dialog: choose a slot, add your details, verify WhatsApp (new clients), review and pay, confirmation.
   Who needs a code: someone not signed in whose email has no account yet. Verifying creates their
   account and signs them in. Someone not signed in whose email already has an account books without
   a code, the booking goes to that account, and they are not signed in (they sign in to see it).
   Also handles "notify me" for experts without open slots and rescheduling an existing booking.
   Requires core.js and data.js.

   Paying: the server holds the slot, CL.pay() opens the payment window, the server checks the payment
   and only then confirms the booking. Razorpay Checkout goes into CL.pay(). */
(function (CL) {
  'use strict';

  const DAYS_AHEAD = 14;
  const ICON = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
  };

  /** Pay for a held booking. order comes from the server; resolves with what the server needs to check the payment. */
  CL.pay = async (order, booking) => {
    if (order.mode === 'demo') return { demo: true }; /* test site: no money moves */
    throw new Error('Online payment is not available right now. Please message us on WhatsApp to book.');
  };

  let dlg, st;

  function ensureDialog() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'dialog booking';
    dlg.setAttribute('aria-labelledby', 'bk-title');
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => {
      document.body.style.overflow = '';
      if (st && st.onClose) st.onClose(st);
      if (st && st.returnFocus) st.returnFocus.focus();
    });
    return dlg;
  }

  function head(e, sub) {
    return '<div class="dialog__head"><div style="display:flex;gap:14px;align-items:center">' + CL.avatar(e, 'lg') +
      '<div><h2 id="bk-title" tabindex="-1">' + CL.esc(e.n) + '</h2><p>' + CL.ROLE[e.r].label + ', verified with ' + CL.ROLE[e.r].body + (sub ? '. ' + sub : '') + '</p></div></div>' +
      '<button type="button" class="icon-btn" data-close aria-label="Close">' + ICON.close + '</button></div>';
  }

  function render() {
    const e = st.e;
    let html = '';
    if (st.step === 'slot' && !CL.nextSlot(e)) st.step = 'notify';

    if (st.step === 'slot') {
      const days = [];
      for (let i = 1; i <= DAYS_AHEAD; i++) { const d = CL.addDays(CL.today(), i); days.push({ d, slots: CL.slotsFor(e, d) }); }
      if (!st.date) {
        const first = days.find(x => x.slots.length);
        if (!first) { st.step = 'notify'; render(); return; }
        st.date = CL.ymd(first.d);
      }
      const sel = days.find(x => CL.ymd(x.d) === st.date) || days[0];
      html = head(e, st.rescheduleId ? 'Choose a new time' : '') +
        '<div class="dialog__body">' +
        '<h3 class="bk-label" id="bk-days">Day</h3><div class="bk-days" role="group" aria-labelledby="bk-days">' +
        days.map(x => {
          const ymd = CL.ymd(x.d), on = ymd === st.date, none = !x.slots.length;
          return '<button type="button" class="bk-day" data-date="' + ymd + '" aria-pressed="' + on + '"' + (none ? ' disabled' : '') + '>' +
            '<span>' + CL.fmtDate(x.d, { weekday: 'short' }) + '</span><b>' + x.d.getDate() + '</b><span>' + CL.fmtDate(x.d, { month: 'short' }) + '</span>' +
            '<span class="sr-only">' + (none ? 'no times free' : x.slots.length + ' times free') + '</span></button>';
        }).join('') + '</div>' +
        '<h3 class="bk-label" id="bk-times">Time on ' + CL.fmtDate(sel.d, { weekday: 'long', day: 'numeric', month: 'long' }) + '</h3>' +
        '<div class="bk-times" role="group" aria-labelledby="bk-times">' +
        sel.slots.map(t => '<button type="button" class="bk-time" data-time="' + t + '" aria-pressed="' + (t === st.time) + '">' + CL.fmtTime(t) + '</button>').join('') + '</div>' +
        '<p class="hint" style="margin-top:14px">Calls last up to ' + CL.settings().callMinutes + ' minutes. ' + CL.esc(e.n.split(' ')[0]) + ' calls you at the start of your slot. Times are in IST.</p>' +
        '</div><div class="dialog__foot"><span><b class="figure">' + CL.money(CL.FEE) + '</b> <span class="muted small">including GST</span></span>' +
        '<button type="button" class="btn btn-primary" data-next' + (st.time ? '' : ' disabled') + '>' + (st.rescheduleId ? 'Move my booking' : 'Continue') + '</button></div>';
    }

    if (st.step === 'notify') {
      const alt = CL.EXPERTS.filter(x => x.r === e.r && x.id !== e.id && CL.nextSlot(x)).slice(0, 3);
      html = head(e, 'No free times right now') + '<div class="dialog__body">' +
        '<form id="bk-notify" class="stack" style="--stack:0">' +
        '<p style="margin-bottom:18px">We will message you on WhatsApp when ' + CL.esc(e.n.split(' ')[0]) + ' opens new slots.</p>' +
        '<div class="field"><label for="bk-n-phone">WhatsApp number</label><input class="input" id="bk-n-phone" placeholder="e.g. 98765 43210" name="phone" type="tel" autocomplete="tel" inputmode="tel" data-rules="required phone" data-msg-required="Enter your WhatsApp number" value="' + CL.esc((CL.session.get() || {}).phone || '') + '"></div>' +
        '<button class="btn btn-primary" type="submit">Notify me</button></form>' +
        (alt.length ? '<h3 class="bk-label" style="margin-top:28px">Or book someone free sooner</h3><ul class="bk-alt">' + alt.map(x => {
          const n = CL.nextSlot(x);
          return '<li>' + CL.avatar(x, 'sm') + '<div><b>' + CL.esc(x.n) + '</b><span>' + CL.esc(x.t.join(', ')) + '. Next: ' + CL.relDay(n.date) + ', ' + CL.fmtTime(n.time) + '</span></div><button type="button" class="btn btn-ghost btn-sm" data-switch="' + x.id + '">Book</button></li>';
        }).join('') + '</ul>' : '') + '</div>';
    }

    if (st.step === 'notified') {
      html = head(e) + '<div class="dialog__body bk-done"><span class="bk-done__icon">' + ICON.check + '</span><h3>You are on the list</h3><p>We will message ' + CL.esc(st.notifyPhone) + ' on WhatsApp as soon as ' + CL.esc(e.n.split(' ')[0]) + ' opens new slots.</p></div>' +
        '<div class="dialog__foot"><span></span><button type="button" class="btn btn-primary" data-close>Done</button></div>';
    }

    if (st.step === 'details') {
      const s = CL.session.get() || {}, d = st.details || {};
      html = head(e, CL.relDay(CL.parseYmd(st.date)) + ' at ' + CL.fmtTime(st.time)) +
        '<form id="bk-details"><div class="dialog__body">' +
        '<div class="field"><label for="bk-q">What do you need help with?</label><textarea class="input" id="bk-q" name="question" rows="4" data-rules="required min" data-min="20" data-msg-required="Tell the expert briefly what your question is" placeholder="For example: I received an intimation under section 143(1) for FY 2025-26 showing a demand. Is it correct?">' + CL.esc(d.question || st.prefillQuestion || '') + '</textarea><p class="hint">Only ' + CL.esc(e.n.split(' ')[0]) + ' sees this, so they can prepare for your call.</p></div>' +
        '<div class="field"><label for="bk-name">Full name</label><input class="input" id="bk-name" placeholder="e.g. Rahul Sharma" name="name" autocomplete="name" data-rules="required" value="' + CL.esc(d.name || s.name || '') + '"></div>' +
        '<div class="grid-2"><div class="field"><label for="bk-phone">Phone for the call</label><input class="input" id="bk-phone" placeholder="e.g. 98765 43210" name="phone" type="tel" inputmode="tel" autocomplete="tel" data-rules="required phone" data-msg-required="Enter the number the expert should call" value="' + CL.esc(d.phone || s.phone || '') + '"></div>' +
        '<div class="field"><label for="bk-email">Email</label><input class="input" id="bk-email" placeholder="e.g. name@example.com" name="email" type="email" autocomplete="email" data-rules="required email" data-msg-required="Enter your email for the invoice" value="' + CL.esc(d.email || s.email || '') + '"' + (s.email ? ' readonly' : '') + '>' + (s.email ? '' : '<p class="hint">Have an account? <a href="' + CL.url('login.html') + '?next=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html') + '">Sign in first</a> to see this booking with your others.</p>') + '</div></div>' +
        '<label class="check"><input type="checkbox" id="bk-terms" name="terms" data-rules="checked" data-msg-checked="Agree to the terms to continue"' + (d.terms ? ' checked' : '') + '> <span>I agree to the <a href="' + CL.url('terms.html') + '" target="_blank" rel="noopener">terms of use</a> and <a href="' + CL.url('refund.html') + '" target="_blank" rel="noopener">refund policy</a>.</span></label>' +
        '</div><div class="dialog__foot"><button type="button" class="btn btn-link" data-back="slot">Change time</button><button type="submit" class="btn btn-primary">Review and pay</button></div></form>';
    }

    if (st.step === 'verify') {
      html = head(e, 'Verify your number and set a password') + '<div class="dialog__body"><p style="margin-bottom:14px">This creates your Counsellore account for <b>' + CL.esc(st.details.email) + '</b>. Enter the code from WhatsApp and choose a password, so you can sign in later to see this booking and its invoice.</p><div id="bk-otp-host"></div></div>' +
        '<div class="dialog__foot"><button type="button" class="btn btn-link" data-back="details">Edit details</button><span></span></div>';
    }

    if (st.step === 'pay') {
      const d = st.details;
      html = head(e, 'Review your booking') + '<div class="dialog__body">' +
        '<dl class="bk-summary">' +
        '<div><dt>When</dt><dd>' + CL.fmtDate(CL.parseYmd(st.date), { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + CL.fmtTime(st.time) + ' IST</dd></div>' +
        '<div><dt>Expert calls</dt><dd>' + CL.esc(CL.normalisePhone(d.phone)) + '</dd></div>' +
        '<div><dt>Invoice to</dt><dd>' + CL.esc(d.name) + ', ' + CL.esc(d.email) + '</dd></div>' +
        '<div><dt>Your question</dt><dd>' + CL.esc(d.question) + '</dd></div>' +
        '<div class="bk-total"><dt>Consultation fee</dt><dd><b class="figure">' + CL.money(CL.FEE) + '</b> including GST</dd></div>' +
        '</dl>' + (st.existing ? '<p class="bk-note">' + CL.esc(d.email) + ' already has a Counsellore account. This booking will be added to it. Sign in afterwards to see it and its invoice.</p>' : '') + '<p class="hint">Payment is processed securely online: cards, UPI and net banking. If the expert does not join, you get a full refund under our <a href="' + CL.url('refund.html') + '" target="_blank" rel="noopener">refund policy</a>.</p>' +
        '<p class="error-text" id="bk-pay-error" hidden></p></div>' +
        '<div class="dialog__foot"><button type="button" class="btn btn-link" data-back="details">Edit details</button><button type="button" class="btn btn-primary" data-pay>Pay ' + CL.money(CL.FEE) + '</button></div>';
    }

    if (st.step === 'done') {
      const b = st.booking;
      html = head(e) + '<div class="dialog__body bk-done"><span class="bk-done__icon">' + ICON.check + '</span>' +
        '<h3>' + (st.rescheduled ? 'Booking moved' : 'Booking confirmed') + '</h3>' +
        '<p><b>' + CL.fmtDate(CL.parseYmd(b.date), { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + CL.fmtTime(b.time) + ' IST.</b> ' +
        CL.esc(e.n.split(' ')[0]) + ' will call you on ' + CL.esc(b.client.phone) + '.</p>' +
        '<p class="muted small">Booking ' + b.id + (b.invoiceNo ? '. Invoice ' + b.invoiceNo : '') + '</p>' +
        (st.existing && !CL.session.get() ? '<p class="bk-note">Added to the account for ' + CL.esc(b.client.email) + '. Sign in to see it with your invoice.</p>' : '') + '</div>' +
        '<div class="dialog__foot"><button type="button" class="btn btn-ghost" data-ics>' + ICON.cal + 'Add to calendar</button>' +
        (st.existing && !CL.session.get()
          ? '<a class="btn btn-primary" href="' + CL.url('login.html') + '?next=account.html">Sign in to see it</a></div>'
          : '<a class="btn btn-primary" href="' + CL.url('account.html') + '">View my bookings</a></div>');
    }

    dlg.innerHTML = html;
    wire();
    const h = dlg.querySelector('#bk-title'); if (h && st.focusTitle) h.focus();
    st.focusTitle = true;
  }

  /** Someone else took this time: mark it taken here and let the visitor choose again. */
  function lostSlot() {
    CL.store.put('taken', CL.store.get('taken', []).concat({ expertId: st.e.id, date: st.date, time: st.time }));
    st.time = null; st.date = null; st.step = 'slot'; render(); CL.toast('That time was just taken. Choose another one.', 'error');
  }

  function wire() {
    CL.$$('[data-close]', dlg).forEach(b => b.addEventListener('click', () => dlg.close()));
    CL.$$('.bk-day', dlg).forEach(b => b.addEventListener('click', () => { st.date = b.dataset.date; st.time = null; st.focusTitle = false; render(); dlg.querySelector('.bk-day[aria-pressed="true"]').focus(); }));
    CL.$$('.bk-time', dlg).forEach(b => b.addEventListener('click', () => { st.time = b.dataset.time; st.focusTitle = false; render(); dlg.querySelector('.bk-time[aria-pressed="true"]').focus(); }));
    CL.$$('[data-back]', dlg).forEach(b => b.addEventListener('click', () => { st.step = b.dataset.back; render(); }));
    CL.$$('[data-switch]', dlg).forEach(b => b.addEventListener('click', () => { st = Object.assign({}, st, { e: CL.expert(b.dataset.switch), step: 'slot', date: null, time: null }); render(); }));

    const next = dlg.querySelector('[data-next]');
    if (next) next.addEventListener('click', async () => {
      if (!st.time) return;
      if (st.rescheduleId) {
        next.setAttribute('aria-busy', 'true');
        try {
          const r = await CL.api('POST', '/bookings/' + st.rescheduleId + '/move', { date: st.date, time: st.time });
          st.booking = CL.bookings.put(r.booking); st.rescheduled = true; st.step = 'done'; render(); CL.toast('Booking moved');
        } catch (ex) { next.removeAttribute('aria-busy'); CL.toast(ex.message, 'error'); if (ex.code === 'slot_taken') lostSlot(); }
        return;
      }
      st.step = 'details'; render();
    });

    const nf = dlg.querySelector('#bk-notify');
    if (nf) CL.form(nf, async v => {
      const r = await CL.api('POST', '/notify', { expertId: st.e.id, phone: v.phone });
      st.notifyPhone = r.phone; st.step = 'notified'; render();
    });

    const df = dlg.querySelector('#bk-details');
    if (df) CL.form(df, async v => {
      st.details = v; st.existing = false; st.otp = null;
      if (!CL.session.get()) {
        /* New client: verify their WhatsApp number. If the email already has an account, the booking is added to it. */
        try { st.otp = await CL.api('POST', '/auth/register', { name: v.name, email: v.email, phone: v.phone }); }
        catch (ex) { if (ex.code !== 'exists') throw ex; st.existing = true; }
      }
      st.step = st.otp ? 'verify' : 'pay';
      render();
    });

    const otpHost = dlg.querySelector('#bk-otp-host');
    if (otpHost) CL.otpForm(otpHost, {
      id: 'bk-otp', submitLabel: 'Create account and continue',
      after: CL.pw.fields('bk-otp'), check: CL.pw.problem,
      /* The first code was sent with the details; "Resend" asks for a new one. */
      send: async () => { const d = st.details, first = st.otp; st.otp = null; return first || CL.api('POST', '/auth/register', { name: d.name, email: d.email, phone: d.phone }); },
      verify: (ref, code, form) => CL.api('POST', '/auth/register/verify', { ref, code, password: form.elements.password.value }),
      onChangeNumber: () => { st.step = 'details'; render(); setTimeout(() => { const f = dlg.querySelector('#bk-phone'); if (f) f.focus(); }, 0); },
      onVerified: r => { CL.session.update(r.session); st.step = 'pay'; render(); CL.toast('Number verified. Your account is ready.'); }
    });

    const pay = dlg.querySelector('[data-pay]');
    if (pay) pay.addEventListener('click', async () => {
      if (pay.getAttribute('aria-busy') === 'true') return; /* one click, one payment */
      pay.setAttribute('aria-busy', 'true');
      const err = dlg.querySelector('#bk-pay-error'), d = st.details; err.hidden = true;
      let hold = null, paid = null;
      try {
        hold = await CL.api('POST', '/bookings', { expertId: st.e.id, date: st.date, time: st.time, question: d.question, name: d.name, email: d.email, phone: d.phone, fee: CL.FEE });
        paid = await CL.pay(hold.payment, { id: hold.id, name: d.name, email: d.email, phone: d.phone, expert: st.e.n });
        const confirm = () => CL.api('POST', '/bookings/' + hold.id + '/confirm', { key: hold.key, payment: paid });
        /* The payment is made: if the connection drops now, try again before showing an error. */
        const r = await confirm().catch(ex => { if (ex.status && ex.status < 500) throw ex; return new Promise(ok => setTimeout(ok, 2000)).then(confirm); });
        st.booking = CL.bookings.put(r.booking); st.step = 'done'; render();
        if (st.onBooked) st.onBooked(r.booking);
      } catch (ex) {
        if (hold && !paid) CL.api('POST', '/bookings/' + hold.id + '/release', { key: hold.key }).catch(() => {});
        pay.removeAttribute('aria-busy');
        if (ex.code === 'verify_first') { st.step = 'details'; render(); }
        err.textContent = paid && !(ex.status >= 400 && ex.status < 500) ? 'We could not confirm your booking just now. Do not pay again. Message us on WhatsApp with booking ' + hold.id + ' and we will sort it out.' : ex.message;
        err.hidden = false;
        if (ex.code === 'slot_taken') lostSlot();
      }
    });

    const ics = dlg.querySelector('[data-ics]');
    if (ics) ics.addEventListener('click', () => {
      const b = st.booking, e = CL.expert(b.expertId);
      CL.download('counsellore-' + b.id + '.ics', CL.ics({ uid: b.id, title: 'Counsellore call with ' + e.n, date: b.date, time: b.time, minutes: b.minutes,
        description: CL.ROLE[e.r].label + ' ' + e.n + ' will call you on ' + b.client.phone + '. Booking ' + b.id + '.' }), 'text/calendar');
    });
  }

  CL.Booking = {
    /** Open the booking dialog. opts: { expertId, rescheduleId, prefillQuestion, onBooked, onClose } */
    open(opts) {
      const e = CL.expert(opts.expertId);
      if (!e) { CL.toast('That expert could not be found', 'error'); return; }
      ensureDialog();
      st = { e, step: 'slot', date: opts.date || null, time: opts.time || null, rescheduleId: opts.rescheduleId || null, prefillQuestion: opts.prefillQuestion || '',
        onBooked: opts.onBooked, onClose: opts.onClose, returnFocus: document.activeElement, focusTitle: true };
      render();
      dlg.showModal();
      document.body.style.overflow = 'hidden';
    }
  };

  /* Deep links: ?book=<expertId> opens the dialog on load. */
  const deep = CL.qs('book');
  if (deep && CL.expert(deep)) CL.Booking.open({ expertId: deep });
})(window.CL);
