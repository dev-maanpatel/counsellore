/* Sign in, create account (verified by a WhatsApp code), password reset, professional sign-in.
   Static build: passwords are not checked and accounts live in this browser. A client account only
   works once its WhatsApp number is verified (CL.otp in core.js). On the live site each handler
   posts to the matching endpoint and redirects on success. */
(function (CL) {
  'use strict';
  const isPro = CL.qs('pro') === '1';
  const VIEWS = ['signed', 'in', 'up', 'otp', 'forgot', 'resend', 'sent'];
  const $ = id => document.getElementById(id);
  const flags = CL.store.get('userFlags', {});

  function nextUrl(fallback) {
    const n = CL.qs('next');
    return n && /^[a-z0-9-]+\.html(\?[^#]*)?(#[a-z-]+)?$/i.test(n) ? CL.url(n) : CL.url(fallback);
  }
  function show(v) {
    VIEWS.forEach(x => { $('v-' + x).hidden = x !== v; });
    $('tabs').hidden = !(v === 'in' || v === 'up') || isPro;
    CL.$$('[role="tab"]').forEach(t => t.setAttribute('aria-selected', String(t.id === 'tab-' + v)));
  }
  CL.$$('[role="tab"]').forEach(t => t.addEventListener('click', () => show(t.id.replace('tab-', ''))));
  CL.$$('[data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
  CL.$$('[data-show]').forEach(b => b.addEventListener('click', () => {
    const i = $(b.dataset.show), showing = i.type === 'text';
    i.type = showing ? 'password' : 'text'; b.textContent = showing ? 'Show' : 'Hide'; b.setAttribute('aria-pressed', String(!showing));
  }));

  if (isPro) {
    document.title = 'Professional sign in | Counsellore';
    $('in-title').textContent = 'Professional sign in.';
    $('in-sub').textContent = 'Manage your schedule, see your bookings and update your profile.';
    $('pitch-h').textContent = 'Your schedule, clients and calls, in one place.';
    $('pitch-list').innerHTML = '<li>See every booking with the client\'s question</li><li>Open and close slots for any day</li><li>Keep your public profile up to date</li>';
    $('pro-who').hidden = false;
    const sel = $('in-pro');
    sel.innerHTML = '<option value="">Choose your profile</option>' + CL.EXPERTS_ALL.slice().sort((a, b) => a.n.localeCompare(b.n))
      .map(e => '<option value="' + e.id + '">' + CL.esc(e.n) + ' (' + CL.ROLE[e.r].short + ')' + (e.status === 'suspended' ? ', suspended' : '') + '</option>').join('');
    sel.setAttribute('data-rules', 'required'); sel.setAttribute('data-msg-required', 'Choose your profile');
    const sw = $('switch');
    sw.href = CL.url('for-professionals.html') + '#apply';
    sw.innerHTML = '<div><b>Not on Counsellore yet?</b><span>Apply to join as a CA, CS or Lawyer</span></div><span class="btn btn-ghost btn-sm">Apply</span>';
  }

  const existing = CL.session.get();
  if (existing && (!isPro || existing.role === 'pro')) {
    $('signed-as').textContent = 'Signed in as ' + (existing.name || existing.email) + ' (' + existing.email + ').';
    $('signed-go').href = CL.url(existing.role === 'pro' ? 'pro-dashboard.html' : 'account.html');
    $('signed-go').textContent = existing.role === 'pro' ? 'Go to my dashboard' : 'Go to my account';
    show('signed');
  } else {
    show(location.hash === '#signup' && !isPro ? 'up' : 'in');
  }
  $('signed-out').addEventListener('click', () => { CL.session.signOut(); CL.toast('Signed out'); show('in'); });

  const fail = msg => { CL.toast(msg, 'error'); };

  CL.form($('f-in'), async v => {
    const email = v.email.toLowerCase();
    if (isPro) {
      const e = CL.expert(v.expertId);
      if (e.status === 'suspended') return fail('This profile is suspended. Write to ' + CL.SUPPORT_EMAIL + ' for help.');
      CL.session.signIn({ name: e.n, email, role: 'pro' }); CL.session.update({ expertId: e.id });
      location.href = nextUrl('pro-dashboard.html');
      return;
    }
    if ((flags[email] || {}).blocked) return fail('This account has been suspended. Write to ' + CL.SUPPORT_EMAIL + ' for help.');
    const acc = CL.store.get('accounts', {})[email];
    if (!acc) {
      fail('There is no account for ' + email + '. Create one below, or check the email.');
      $('up-email').value = email; show('up'); $('up-name').focus();
      return;
    }
    /* Accounts with a password must match it. Older demo accounts made before passwords keep the one typed now. */
    if (acc.pw) {
      if (!(await CL.pw.check(v.password, acc.pw))) return fail('The email or password is not right. Use Forgot password to set a new one.');
    } else {
      const pw = await CL.pw.hash(v.password);
      if (pw) { const all = CL.store.get('accounts', {}); all[email] = Object.assign({}, all[email], { pw }); CL.store.set('accounts', all); }
    }
    if (acc.verified !== true) {
      if (!acc.phone) return fail('This account has no WhatsApp number. Write to ' + CL.SUPPORT_EMAIL + ' for help.');
      verify(email, acc.phone, 'Your account is not verified yet. Enter the code we send to your WhatsApp to finish.');
      return;
    }
    finish(email, false);
  });

  /** Mark the account verified (if needed), sign in and go on. */
  function finish(email, justVerified) {
    const all = CL.store.get('accounts', {}), acc = all[email];
    const now = new Date().toISOString();
    all[email] = Object.assign({}, acc, { lastSignIn: now }, justVerified ? { verified: true, verifiedAt: now } : {});
    CL.store.set('accounts', all);
    CL.session.signIn({ name: acc.name, email, phone: acc.phone, role: 'client' });
    if (justVerified) CL.toast('Number verified. Your account is ready.');
    setTimeout(() => { location.href = nextUrl('account.html'); }, justVerified ? 600 : 0);
  }

  /** Show the WhatsApp code step for an account. */
  function verify(email, phone, intro) {
    $('otp-h').textContent = 'Verify your WhatsApp number';
    $('otp-sub').textContent = intro;
    show('otp');
    CL.otpForm($('otp-host'), {
      phone, id: 'su-otp', submitLabel: 'Verify and sign in',
      onVerified: () => finish(email, true),
      onChangeNumber: () => { $('up-email').value = email; show('up'); $('up-phone').focus(); }
    });
  }

  CL.form($('f-up'), async v => {
    const email = v.email.toLowerCase();
    if ((flags[email] || {}).blocked) return fail('This email cannot be used. Write to ' + CL.SUPPORT_EMAIL + ' for help.');
    const all = CL.store.get('accounts', {});
    if (all[email] && all[email].verified === true) {
      fail('There is already an account for ' + email + '. Sign in instead.');
      $('in-email').value = email; show('in'); $('in-pass').focus();
      return;
    }
    /* New, or never verified: (re)create it unverified and send the code. */
    const pw = await CL.pw.hash(v.password);
    all[email] = Object.assign({ createdAt: new Date().toISOString() }, all[email], { name: v.name, phone: CL.normalisePhone(v.phone), verified: false }, pw ? { pw } : {});
    CL.store.set('accounts', all);
    verify(email, v.phone, 'Last step: enter the code we send to your WhatsApp. Your account works once the number is verified.');
  });
  const sent = msg => { $('sent-msg').textContent = msg; show('sent'); };
  /* Forgot password: a code on the account's WhatsApp, then a new password. */
  CL.form($('f-forgot'), v => {
    const email = v.email.toLowerCase(), acc = CL.store.get('accounts', {})[email];
    if ((flags[email] || {}).blocked) return fail('This account has been suspended. Write to ' + CL.SUPPORT_EMAIL + ' for help.');
    if (!acc || !acc.phone) return fail('There is no account for ' + email + '. Check the email, or create an account.');
    $('otp-h').textContent = 'Set a new password';
    $('otp-sub').textContent = 'Enter the code we send to the WhatsApp number on your account, then choose a new password.';
    show('otp');
    CL.otpForm($('otp-host'), {
      phone: acc.phone, id: 'fp-otp', submitLabel: 'Save password and sign in',
      after: CL.pw.fields('fp-otp', 'New password'), check: CL.pw.problem,
      onVerified: async form => {
        const pw = await CL.pw.hash(form.elements.password.value);
        const all = CL.store.get('accounts', {}); all[email] = Object.assign({}, all[email], pw ? { pw } : {});
        CL.store.set('accounts', all);
        CL.toast('Password changed');
        finish(email, all[email].verified !== true);
      }
    });
  });
  CL.form($('f-resend'), v => sent('If ' + v.email + ' is waiting for verification, we have sent a new link to it.'));
})(window.CL);
