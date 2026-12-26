/* Sign in, create account (verified by a WhatsApp code), password reset, professional sign-in, and
   one-time setup links from an admin (#setup=...). Everything is checked by the server. */
(function (CL) {
  'use strict';
  const isPro = CL.qs('pro') === '1';
  const VIEWS = ['signed', 'in', 'up', 'otp', 'forgot'];
  const $ = id => document.getElementById(id);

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
  } else if (!location.hash.startsWith('#setup=')) {
    show(location.hash === '#signup' && !isPro ? 'up' : 'in');
  }
  $('signed-out').addEventListener('click', () => { CL.session.signOut().then(() => { CL.toast('Signed out'); show('in'); }, e => CL.toast(e.message, 'error')); });

  const role = isPro ? 'pro' : 'client';
  const go = r => { location.href = nextUrl(r === 'pro' ? 'pro-dashboard.html' : 'account.html'); };

  CL.form($('f-in'), async v => {
    const r = await CL.api('POST', '/auth/login', { email: v.email, password: v.password, remember: v.remember, role });
    go(r.role);
  });

  function step(title, text, opts) {
    $('otp-h').textContent = title; $('otp-sub').textContent = text;
    show('otp');
    CL.otpForm($('otp-host'), opts);
  }

  CL.form($('f-up'), async v => {
    const send = () => CL.api('POST', '/auth/register', { name: v.name, email: v.email, phone: v.phone, password: v.password });
    let first;
    try { first = await send(); }
    catch (e) {
      if (e.code === 'exists') { $('in-email').value = v.email; show('in'); $('in-pass').focus(); }
      throw e;
    }
    step('Verify your WhatsApp number', 'Last step: enter the code we send to your WhatsApp. Your account works once the number is verified.', {
      id: 'su-otp', submitLabel: 'Verify and sign in',
      send: async () => { const r = first; first = null; return r || send(); },
      verify: (ref, code) => CL.api('POST', '/auth/register/verify', { ref, code }),
      onVerified: () => { CL.toast('Number verified. Your account is ready.'); setTimeout(() => go('client'), 600); },
      onChangeNumber: () => { show('up'); $('up-phone').focus(); }
    });
  });

  /* A link from an admin: choose a password, once. */
  if (location.hash.startsWith('#setup=')) {
    const token = location.hash.slice(7);
    history.replaceState(null, '', location.pathname + location.search);
    $('otp-h').textContent = 'Choose your password'; $('otp-sub').textContent = 'You will use it with your email to sign in to Counsellore.';
    show('otp');
    $('otp-host').innerHTML = '<form method="post" id="f-setup">' + CL.pw.fields('setup', 'New password') + '<button class="btn btn-primary btn-lg btn-block" type="submit">Save password</button></form>';
    CL.form($('f-setup'), async (v, form) => {
      const problem = CL.pw.problem(form); if (problem) { CL.toast(problem, 'error'); return; }
      const r = await CL.api('POST', '/auth/setup', { token, password: form.elements.password.value });
      location.href = CL.url(r.role === 'admin' ? 'admin/login.html' : 'pro-dashboard.html');
    });
  }
  /* Forgot password: a code on the account's WhatsApp, then a new password. */
  CL.form($('f-forgot'), async v => {
    const send = () => CL.api('POST', '/auth/forgot', { email: v.email, role });
    let first = await send();
    step('Set a new password', 'If there is an account for ' + v.email + ', we have sent a code to its WhatsApp number. Enter it, then choose a new password.', {
      id: 'fp-otp', submitLabel: 'Save password and sign in',
      after: CL.pw.fields('fp-otp', 'New password'), check: CL.pw.problem,
      send: async () => { const r = first; first = null; return r || send(); },
      verify: (ref, code, form) => CL.api('POST', '/auth/reset', { ref, code, password: form.elements.password.value }),
      onVerified: r => { CL.toast('Password changed'); setTimeout(() => go(r.role), 600); }
    });
  });
})(window.CL);
