/* Counsellore core: shared helpers used by every page. Loaded first, as a classic script.
   Page data comes from the API (server/ folder); see "Data from the server" below. */
(function () {
  'use strict';

  const script = document.currentScript;
  const ROOT = script ? new URL('../', script.src).href : './';
  const WA_NUMBER = '916354829011';

  const CL = {
    ROOT,
    WA_NUMBER,
    WA_DISPLAY: '+91 63548 29011',
    SUPPORT_EMAIL: 'support@counsellore.com',
    SUPPORT_PHONE: '+91 90164 77418',
    FEE: 590, /* replaced by the admin setting in data.js */

    /** Absolute URL for a site-relative path, correct from any folder depth. */
    url(path) { return ROOT + String(path || '').replace(/^\//, ''); },

    /** WhatsApp chat link with an optional prefilled message. */
    wa(message) {
      return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(message || 'Hi Counsellore, I would like to know more about your services.');
    },

    /** Escape text before inserting it into an HTML string. */
    esc(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },

    qs(name) { return new URLSearchParams(location.search).get(name); },
    $(sel, root) { return (root || document).querySelector(sel); },
    $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); },
    uid(prefix) { return (prefix || '') + Date.now().toString(36).toUpperCase().slice(-5) + Math.random().toString(36).slice(2, 5).toUpperCase(); },
    money(n) { return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0 }); },
    initials(name) {
      const w = String(name || '').replace(/^(CA|CS|Adv\.?)\s+/i, '').trim().split(/\s+/).filter(Boolean);
      if (!w.length) return '?';
      return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
    }
  };

  /* ---------- Dates (calendar dates in Indian time) ---------- */
  CL.today = () => CL.parseYmd(new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10)); /* the date in India */
  CL.addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
  CL.ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  CL.parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  CL.fmtDate = (d, opts) => (d instanceof Date ? d : CL.parseYmd(d)).toLocaleDateString('en-IN', opts || { weekday: 'short', day: 'numeric', month: 'short' });
  CL.fmtTime = hhmm => {
    const [h, m] = hhmm.split(':').map(Number);
    const ap = h >= 12 ? 'PM' : 'AM';
    return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + ' ' + ap;
  };
  CL.daysBetween = (a, b) => Math.round((CL.parseYmd(CL.ymd(b)) - CL.parseYmd(CL.ymd(a))) / 86400000);
  CL.relDay = d => {
    const n = CL.daysBetween(CL.today(), d);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n > 1 && n < 7) return CL.fmtDate(d, { weekday: 'long' });
    return CL.fmtDate(d, { day: 'numeric', month: 'short' });
  };

  /* ---------- Data from the server ----------
     Every page starts with the data it needs already loaded: api/boot.js (public data) and, for a
     signed-in visitor, api/me.js (their own data). Both call CL.hydrate(). CL.store is only a copy in
     memory for the page to read. Changes are always sent with CL.api() and checked by the server. */
  const data = Object.create(null);
  CL.store = {
    get(key, fallback) { return data[key] == null ? fallback : data[key]; },
    /** Update this page's copy after the server has accepted a change. */
    put(key, value) { data[key] = value; }
  };
  /** Add server data. Personal data loads first and wins over the (briefly cached) public copy. */
  CL.hydrate = values => Object.keys(values).forEach(k => { if (!(k in data)) data[k] = values[k]; });

  /** Call the API. Resolves with its answer, or throws an Error with a message that can be shown, .code and .status. */
  CL.api = async (method, path, body) => {
    const raw = body instanceof Blob;
    let res, out = {};
    try {
      res = await fetch(ROOT + 'api' + path, { method, credentials: 'same-origin', cache: 'no-store',
        headers: Object.assign({ 'X-CL': '1' }, body === undefined ? {} : { 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }), body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
    } catch (e) { throw Object.assign(new Error('Could not reach Counsellore. Check your internet connection and try again.'), { code: 'offline', status: 0 }); }
    try { out = await res.json(); } catch (e) { /* not JSON: handled below */ }
    if (!res.ok) throw Object.assign(new Error(out.message || 'Something went wrong. Try again in a minute.'), { code: out.error || 'server', status: res.status });
    return out;
  };
  /** Reload this page's personal data from the server. */
  CL.reload = async admin => { const d = await CL.api('GET', '/me' + (admin ? '?admin=1' : '')); Object.keys(d).forEach(k => { data[k] = d[k]; }); return d; };

  /* Ask for personal data only when a sign-in marker is present, so ordinary visits stay fast. The marker
     holds nothing private; the real session is in a cookie that scripts cannot read. */
  (function () {
    const has = n => document.cookie.split('; ').includes(n + '=1');
    const path = location.pathname, q = new URLSearchParams(location.search);
    const wantsAdmin = /\/admin\//.test(path) || q.get('admin') === '1' || q.get('preview') === '1';
    const load = src => document.write('<script src="' + ROOT + 'api/me.js' + src + '"><\/script>');
    if (wantsAdmin && has('cl_a')) load('?admin=1');
    if (!/\/admin\//.test(path) && has('cl_s')) load('');
    /* Earlier test versions kept data in the browser: clear it. */
    try { Object.keys(localStorage).filter(k => k.startsWith('counsellore:')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
  })();
  addEventListener('DOMContentLoaded', () => { if (CL.offline) CL.toast('Some information could not be loaded. Refresh the page in a minute.', 'error'); });

  /* ---------- Session ---------- */
  CL.session = {
    get() { return CL.store.get('session', null); },
    /** Update the copy on this page, after the server has accepted the change. */
    update(patch) { data.session = Object.assign({}, data.session, patch); return data.session; },
    async signOut() { await CL.api('POST', '/auth/logout'); data.session = null; },
    /** Redirect to sign-in when there is no session of the right role. Returns the session or null. */
    require(role) {
      const s = CL.session.get();
      if (s && (!role || s.role === role)) return s;
      const next = location.pathname.split('/').pop() + location.search;
      location.replace(CL.url('login.html') + '?' + (role === 'pro' ? 'pro=1&' : '') + 'next=' + encodeURIComponent(next));
      return null;
    }
  };

  /* ---------- Bookings (the ones this person may see) ---------- */
  CL.bookings = {
    all() { return CL.store.get('bookings', []); },
    get(id) { return CL.bookings.all().find(b => b.id === id) || null; },
    /** Replace or add one booking in this page's copy, and keep the taken times in step. */
    put(b) {
      const old = CL.bookings.get(b.id), same = t => o => o.expertId === t.expertId && o.date === t.date && o.time === t.time;
      let taken = CL.store.get('taken', []);
      if (old) taken = taken.filter(t => !same(old)(t));
      if (b.status !== 'cancelled') taken = taken.concat({ expertId: b.expertId, date: b.date, time: b.time });
      data.taken = taken; data.bookings = CL.bookings.all().filter(x => x.id !== b.id).concat(b);
      return b;
    },
    /** Time slots already taken for an expert on a date (yyyy-mm-dd). */
    taken(expertId, date) { return CL.store.get('taken', []).filter(t => t.expertId === expertId && t.date === date).map(t => t.time); },
    isPast(b) { return Date.parse(b.date + 'T' + b.time + ':00+05:30') < Date.now(); }
  };

  /**
   * Put a "enter the 6-digit code" step into host. The server makes, sends and checks the code.
   * opts: { id, submitLabel, send() -> { ref, to }, verify(ref, code, form) -> result (throws if wrong),
   * onVerified(result), after (extra fields HTML), check(form) -> error or '', onChangeNumber() }
   */
  CL.otpForm = (host, opts) => {
    const id = opts.id || 'otp';
    host.innerHTML = '<div class="otp">' +
      '<p class="otp-lead" id="' + id + '-lead" aria-live="polite">Sending a 6-digit code on WhatsApp…</p>' +
      '<form method="post" id="' + id + '-form" novalidate>' +
      '<div class="field"><label for="' + id + '-code">Code from WhatsApp</label><input class="input otp-input" id="' + id + '-code" placeholder="123456" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="' + id + '-err"></div>' +
      (opts.after || '') +
      '<p class="error-text" id="' + id + '-err" role="alert" hidden></p>' +
      '<div class="otp-actions"><button class="btn btn-primary" type="submit" disabled>' + CL.esc(opts.submitLabel || 'Verify') + '</button>' +
      '<button type="button" class="btn btn-link btn-sm" id="' + id + '-resend" disabled>Resend code</button>' +
      (opts.onChangeNumber ? '<button type="button" class="btn btn-link btn-sm" id="' + id + '-change">' + 'Change number' + '</button>' : '') + '</div></form></div>';
    const q = s => host.querySelector('#' + id + s);
    const input = q('-code'), err = q('-err'), resend = q('-resend'), submit = host.querySelector('[type=submit]');
    let ref = null, timer = null;
    const showErr = m => { err.textContent = m; err.hidden = !m; input.setAttribute('aria-invalid', m ? 'true' : 'false'); };
    const send = async () => {
      resend.disabled = true; showErr('');
      let r;
      try { r = await opts.send(); }
      catch (e) { q('-lead').textContent = 'The code could not be sent.'; showErr(e.message); resend.disabled = false; resend.textContent = 'Try again'; return; }
      ref = r.ref;
      q('-lead').innerHTML = 'We sent a 6-digit code on WhatsApp to <b>' + CL.esc(r.to) + '</b>. It works for 10 minutes.';
      submit.disabled = false; input.value = ''; input.focus();
      let left = 30; clearInterval(timer);
      const tick = () => {
        if (!host.contains(resend)) { clearInterval(timer); return; }
        resend.textContent = left > 0 ? 'Resend code in ' + left + 's' : 'Resend code';
        resend.disabled = left > 0; left--;
        if (left < -1) clearInterval(timer);
      };
      tick(); timer = setInterval(tick, 1000);
    };
    input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); if (err.textContent) showErr(''); });
    q('-form').addEventListener('submit', async e => {
      e.preventDefault();
      const code = input.value.replace(/\D/g, '');
      if (code.length !== 6) { showErr('Enter the 6-digit code ' + 'from WhatsApp'); input.focus(); return; }
      const form = q('-form');
      if (opts.check) { const m = opts.check(form); if (m) { showErr(m); return; } }
      submit.setAttribute('aria-busy', 'true');
      try {
        const r = await opts.verify(ref, code, form);
        clearInterval(timer); opts.onVerified(r);
      } catch (e2) {
        showErr(e2.message);
        if (e2.code === 'expired' || e2.code === 'locked') { submit.disabled = true; resend.disabled = false; resend.textContent = 'Send a new code'; clearInterval(timer); }
        input.select();
      } finally { submit.removeAttribute('aria-busy'); }
    });
    resend.addEventListener('click', send);
    const change = q('-change'); if (change) change.addEventListener('click', () => { clearInterval(timer); opts.onChangeNumber(); });
    send();
  };

  /* ---------- Sign-in fields start empty: browsers do not auto-fill a read-only field when the page opens.
     It unlocks on the first tap, click or Tab, and the browser can still offer the saved sign-in there. ---------- */
  ['pointerdown', 'focusin'].forEach(t => document.addEventListener(t, e => {
    const f = e.target.closest && e.target.closest('form');
    if (f) f.querySelectorAll('[data-nofill][readonly]').forEach(x => { x.readOnly = false; });
  }, true));

  /* ---------- Password fields (passwords are hashed and checked on the server only) ---------- */
  CL.pw = {
    /** Two "set a password" fields for CL.otpForm's `after` option. */
    fields(id, label) {
      return '<div class="grid-2 pw-fields"><div class="field"><label for="' + id + '-pw">' + (label || 'Create a password') + '</label><input class="input" id="' + id + '-pw" placeholder="At least 8 characters" name="password" type="password" autocomplete="new-password" minlength="8"><p class="hint">At least 8 characters.</p></div>' +
        '<div class="field"><label for="' + id + '-pw2">Confirm password</label><input class="input" id="' + id + '-pw2" placeholder="Type the same password again" name="password2" type="password" autocomplete="new-password"></div></div>';
    },
    /** Error text for those fields, or ''. */
    problem(form) {
      const a = form.elements.password.value, b = form.elements.password2.value;
      if (a.length < 8) return 'Choose a password of at least 8 characters';
      if (a !== b) return 'The two passwords do not match';
      return '';
    }
  };

  /* ---------- Toasts ---------- */
  CL.toast = (message, type) => {
    let region = document.getElementById('toast-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'toast-region'; region.className = 'toast-region';
      region.setAttribute('role', 'status'); region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    const t = document.createElement('div');
    t.className = 'toast' + (type === 'error' ? ' toast--error' : '');
    t.textContent = message;
    region.appendChild(t);
    setTimeout(() => t.remove(), type === 'error' ? 6000 : 3200);
  };

  /* ---------- Files ---------- */
  CL.download = (filename, content, mime) => {
    const blob = new Blob([content], { type: mime || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  /** iCalendar text for a booking. Times are written in IST. */
  CL.ics = ({ uid, title, date, time, minutes, description }) => {
    const pad = n => String(n).padStart(2, '0');
    const [y, mo, d] = date.split('-').map(Number);
    const [h, mi] = time.split(':').map(Number);
    const start = new Date(y, mo - 1, d, h, mi);
    const end = new Date(start.getTime() + (minutes || 30) * 60000);
    const f = t => t.getFullYear() + pad(t.getMonth() + 1) + pad(t.getDate()) + 'T' + pad(t.getHours()) + pad(t.getMinutes()) + '00';
    const now = new Date();
    const stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + '00Z';
    const clean = s => String(s || '').replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, '\\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Counsellore//Booking//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:' + uid + '@counsellore.com', 'DTSTAMP:' + stamp,
      'DTSTART;TZID=Asia/Kolkata:' + f(start), 'DTEND;TZID=Asia/Kolkata:' + f(end),
      'SUMMARY:' + clean(title), 'DESCRIPTION:' + clean(description),
      'BEGIN:VALARM', 'TRIGGER:-PT60M', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(title), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  };

  /* ---------- Copy to clipboard with fallback ---------- */
  CL.copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove(); return ok;
    }
  };

  /* ---------- Form validation ---------- */
  const RULES = {
    required: v => (String(v).trim() ? '' : 'required'),
    email: v => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()) ? '' : 'email'),
    phone: v => {
      if (!v) return '';
      const digits = String(v).replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
      return /^[6-9]\d{9}$/.test(digits) ? '' : 'phone';
    },
    min: (v, n) => (!v || String(v).trim().length >= n ? '' : 'min'),
    gstin: v => (!v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z][0-9A-Z]{2}$/i.test(String(v).trim()) ? '' : 'gstin'),
    checked: (v, n, el) => (el.checked ? '' : 'checked'),
    file: (v, n, el) => (el.files && el.files.length ? '' : 'file'),
    filesize: (v, n, el) => (!el.files || !el.files[0] || el.files[0].size <= 5 * 1024 * 1024 ? '' : 'filesize'),
    match: (v, other, el, form) => (v === form.elements[other].value ? '' : 'match')
  };
  CL.normalisePhone = v => {
    const d = String(v || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
    return d.length === 10 ? '+91 ' + d.slice(0, 5) + ' ' + d.slice(5) : String(v || '').trim();
  };

  /**
   * Wire up a form with inline errors and an error summary.
   * Fields declare rules with data attributes:
   *   data-rules="required email"   data-min="20"   data-match="password"
   *   data-msg-required="Enter your name"   (one message per rule)
   * onValid(values, form) runs when everything passes; it may return a Promise.
   */
  CL.form = (form, onValid) => {
    form.setAttribute('novalidate', '');
    const fields = () => CL.$$('[data-rules]', form);
    const errorEl = field => {
      let id = field.id + '-error', el = document.getElementById(id);
      if (!el) {
        el = document.createElement('p'); el.id = id; el.className = 'error-text';
        const host = field.closest('.field') || field.closest('.f') || field.closest('.check') || field.parentElement;
        host.appendChild(el);
      }
      return el;
    };
    const check = field => {
      const rules = (field.dataset.rules || '').split(/\s+/).filter(Boolean);
      const v = field.type === 'checkbox' ? field.checked : field.value;
      let failed = '';
      for (const r of rules) {
        const arg = r === 'min' ? Number(field.dataset.min) : r === 'match' ? field.dataset.match : undefined;
        failed = RULES[r] ? RULES[r](v, arg, field, form) : '';
        if (failed) break;
      }
      const msg = failed ? (field.dataset['msg' + failed[0].toUpperCase() + failed.slice(1)] || defaultMsg(failed, field)) : '';
      const el = errorEl(field);
      el.textContent = msg; el.hidden = !msg;
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      const described = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
      described.add(el.id); field.setAttribute('aria-describedby', Array.from(described).join(' '));
      return msg;
    };
    const defaultMsg = (rule, field) => {
      const label = (form.querySelector('label[for="' + field.id + '"]') || {}).textContent || 'this field';
      const name = label.replace(/\(optional\)/i, '').trim().toLowerCase();
      return { required: 'Enter ' + name, email: 'Enter an email address like name@example.com', phone: 'Enter a 10-digit Indian mobile number', min: 'Enter at least ' + field.dataset.min + ' characters', gstin: 'Enter a 15-character GSTIN, like 24AAAAA0000A1Z5', file: 'Upload this document', filesize: 'Upload a file of 5 MB or less', checked: 'Tick this box to continue', match: 'The passwords do not match' }[rule];
    };
    fields().forEach(f => f.addEventListener('blur', () => { if (f.value || f.getAttribute('aria-invalid') === 'true') check(f); }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const errors = fields().map(f => ({ f, msg: check(f) })).filter(x => x.msg);
      let summary = form.querySelector('.error-summary');
      if (errors.length) {
        if (!summary) {
          summary = document.createElement('div'); summary.className = 'error-summary'; summary.tabIndex = -1;
          summary.setAttribute('role', 'alert'); form.prepend(summary);
        }
        summary.innerHTML = '<h2>Check these and try again</h2><ul>' + errors.map(x => '<li><a href="#' + x.f.id + '">' + CL.esc(x.msg) + '</a></li>').join('') + '</ul>';
        summary.hidden = false;
        CL.$$('a', summary).forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); const t = document.getElementById(a.hash.slice(1)); t && t.focus(); }));
        summary.focus();
        return;
      }
      if (summary) summary.hidden = true;
      const values = {};
      Array.from(form.elements).forEach(el => {
        if (!el.name) return;
        if (el.type === 'checkbox') values[el.name] = el.checked;
        else if (el.type === 'radio') { if (el.checked) values[el.name] = el.value; }
        else values[el.name] = el.value.trim();
      });
      const btn = form.querySelector('[type="submit"]');
      if (btn) btn.setAttribute('aria-busy', 'true');
      try { await onValid(values, form); }
      catch (ex) { CL.toast(ex.message || 'Something went wrong. Try again.', 'error'); if (ex.status === undefined) console.error(ex); }
      finally { if (btn) btn.removeAttribute('aria-busy'); }
    });
  };

  window.CL = CL;
})();
