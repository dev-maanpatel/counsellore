/* Counsellore core: shared helpers used by every page.
   No dependencies. Loaded first, as a classic script, so the site also works when opened from disk.

   Storage note: this static build keeps sessions, bookings and settings in the visitor's browser
   (localStorage). On the live site each CL.store / CL.session / CL.bookings call maps to an API
   endpoint; the shapes stored here are the shapes those endpoints should return. */
(function () {
  'use strict';

  const script = document.currentScript;
  const ROOT = script ? new URL('../', script.src).href : './';
  const PREFIX = 'counsellore:';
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

  /* ---------- Dates (always local time, never UTC) ---------- */
  CL.today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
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

  /* ---------- Storage ----------
     localStorage where the browser allows it. Some embedded viewers (sandboxed frames) block it;
     there the data is kept in window.name instead, which survives moving between pages in the same
     tab, so signing in and the admin portal still work for the visit. */
  const backend = (function () {
    try {
      const t = PREFIX + '__test';
      localStorage.setItem(t, '1'); localStorage.removeItem(t);
      return {
        getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v),
        removeItem: k => localStorage.removeItem(k), keys: () => Object.keys(localStorage)
      };
    } catch (e) {
      const TAG = 'counsellore-store:';
      let mem = {};
      try { if (String(window.name).startsWith(TAG)) mem = JSON.parse(window.name.slice(TAG.length)) || {}; } catch (err) { mem = {}; }
      const save = () => { try { window.name = TAG + JSON.stringify(mem); } catch (err) { /* keep in memory only */ } };
      return {
        getItem: k => (Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null),
        setItem: (k, v) => { mem[k] = String(v); save(); },
        removeItem: k => { delete mem[k]; save(); }, keys: () => Object.keys(mem)
      };
    }
  })();
  const raw = {
    get(key) { try { const v = backend.getItem(PREFIX + key); return v == null ? undefined : JSON.parse(v); } catch (e) { return undefined; } },
    set(key, value) { try { backend.setItem(PREFIX + key, JSON.stringify(value)); return true; } catch (e) { return false; } },
    remove(key) { try { backend.removeItem(PREFIX + key); } catch (e) { /* storage unavailable */ } }
  };
  CL.store = {
    get(key, fallback) { const v = raw.get(key); return v === undefined ? fallback : v; },
    /** Save locally, then (when the shared demo database is on) send just what changed. */
    set(key, value) {
      const prev = raw.get(key);
      const ok = raw.set(key, value);
      if (ok && CL.sync) CL.sync.changed(key, prev, value);
      return ok;
    },
    remove(key) {
      const prev = raw.get(key);
      raw.remove(key);
      if (CL.sync && prev !== undefined) CL.sync.changed(key, prev, undefined);
    },
    keys() { try { return backend.keys().filter(k => k.startsWith(PREFIX) && !k.startsWith(PREFIX + '__')).map(k => k.slice(PREFIX.length)); } catch (e) { return []; } },
    clearAll() { CL.store.keys().forEach(k => CL.store.remove(k)); raw.remove('__localOnly'); }
  };
  /* ---------- Session ---------- */
  CL.session = {
    get() { return CL.store.get('session', null); },
    signIn(user) {
      const s = { name: user.name || '', email: String(user.email || '').toLowerCase(), phone: user.phone || '', role: user.role || 'client', since: new Date().toISOString() };
      CL.store.set('session', s);
      return s;
    },
    update(patch) { const s = CL.session.get(); if (!s) return null; const n = Object.assign({}, s, patch); CL.store.set('session', n); return n; },
    signOut() { CL.store.remove('session'); },
    /** Redirect to sign-in when there is no session of the right role. Returns the session or null. */
    require(role) {
      const s = CL.session.get();
      if (s && (!role || s.role === role)) return s;
      const next = location.pathname.split('/').pop() + location.search;
      location.replace(CL.url('login.html') + '?' + (role === 'pro' ? 'pro=1&' : '') + 'next=' + encodeURIComponent(next));
      return null;
    }
  };

  /* ---------- Bookings ---------- */
  CL.bookings = {
    all() { return CL.store.get('bookings', []); },
    save(list) {
      const prev = CL.bookings.all();
      CL.store.set('bookings', list);
      /* Public, anonymous copy of which slots are taken, so everyone sees real availability. */
      const was = {}; prev.forEach(b => { was[b.id] = JSON.stringify([b.expertId, b.date, b.time, b.status]); });
      const taken = Object.assign({}, CL.store.get('taken', {})); let dirty = false;
      list.forEach(b => { const sig = JSON.stringify([b.expertId, b.date, b.time, b.status]); if (was[b.id] !== sig) { taken[b.id] = { expertId: b.expertId, date: b.date, time: b.time, status: b.status }; dirty = true; } });
      const now = new Set(list.map(b => b.id));
      Object.keys(was).forEach(id => { if (!now.has(id) && taken[id]) { delete taken[id]; dirty = true; } });
      if (dirty) CL.store.set('taken', taken);
    },
    get(id) { return CL.bookings.all().find(b => b.id === id) || null; },
    add(b) { const list = CL.bookings.all(); list.push(b); CL.bookings.save(list); return b; },
    update(id, patch) {
      const list = CL.bookings.all().map(b => (b.id === id ? Object.assign({}, b, patch) : b));
      CL.bookings.save(list);
      return CL.bookings.get(id);
    },
    forEmail(email) { const e = String(email || '').toLowerCase(); return CL.bookings.all().filter(b => b.client && b.client.email === e); },
    /** Time slots already taken for an expert on a date (yyyy-mm-dd). */
    taken(expertId, date) {
      const own = CL.bookings.all(), ids = new Set(own.map(b => b.id));
      const others = Object.keys(CL.store.get('taken', {})).filter(id => !ids.has(id)).map(id => CL.store.get('taken', {})[id])
        .filter(t => t && t.expertId === expertId && t.date === date && t.status !== 'cancelled').map(t => t.time);
      return own.filter(b => b.expertId === expertId && b.date === date && b.status !== 'cancelled').map(b => b.time).concat(others);
    },
    isPast(b) { return new Date(b.date + 'T' + b.time) < new Date(); }
  };

  /* ---------- Shared demo database (claude.ai artifact "db") ----------
     When the site runs inside the claude.ai viewer with the db capability, every shared key below is
     mirrored to the database, one document per record, and everyone's records are pulled back in.
     Anywhere else (opened from disk, any normal web host) this does nothing and the site keeps its
     data in the browser. On the live site, replace this with your own API. */
  const COLS = {
    bookings: { key: 'bookings', kind: 'list', id: i => i.id, t: i => i.createdAt },
    applications: { key: 'applications', kind: 'list', id: i => i.ref, t: i => i.submittedAt },
    messages: { key: 'messages', kind: 'list', id: i => i.ref, t: i => i.at },
    notify: { key: 'notify', kind: 'list', id: i => i.at + '_' + i.phone, t: i => i.at },
    subscribers: { key: 'subscribers', kind: 'list', id: i => i.email, t: i => i.at },
    posts: { key: 'posts', kind: 'list', id: i => i.id, t: i => i.createdAt },
    audit: { key: 'audit', kind: 'list', id: i => i.at + '_' + i.by, t: i => i.at, desc: true },
    accounts: { key: 'accounts', kind: 'map' }, userFlags: { key: 'userFlags', kind: 'map' },
    proStatus: { key: 'proStatus', kind: 'map' }, proStatusNote: { key: 'proStatusNote', kind: 'map' },
    postEdits: { key: 'postEdits', kind: 'map' }, serviceEdits: { key: 'serviceEdits', kind: 'map' },
    listed: { key: 'listed', kind: 'map' }, taken: { key: 'taken', kind: 'map' },
    settings: { kind: 'doc', docs: { main: 'settings' } }, site: { kind: 'doc', docs: { invoiceSeq: 'invoiceSeq' } },
    schedules: { kind: 'prefix', prefix: 'schedule:' }, proProfiles: { kind: 'prefix', prefix: 'proProfile:' },
    profiles: { kind: 'prefix', prefix: 'profile:' }
  };
  const colFor = key => {
    for (const c in COLS) {
      const s = COLS[c];
      if (s.key === key) return c;
      if (s.kind === 'doc' && Object.values(s.docs).includes(key)) return c;
      if (s.kind === 'prefix' && key.startsWith(s.prefix)) return c;
    }
    return null;
  };
  const enc = s => { const e = String(s).replace(/[^A-Za-z0-9_\-.:@+]/g, c => '~' + c.charCodeAt(0).toString(16).padStart(2, '0')).slice(0, 180); return e === '.' || e === '..' ? '~' + e : e; };
  const asMap = (spec, v) => {
    const m = {};
    if (spec.kind === 'list') (Array.isArray(v) ? v : []).forEach(i => { if (i) m[enc(spec.id(i))] = { k: String(spec.id(i)), t: spec.t(i) || '', v: i }; });
    else if (spec.kind === 'map') Object.keys(v && typeof v === 'object' ? v : {}).forEach(k => { m[enc(k)] = { k, v: v[k] }; });
    return m;
  };
  const localOnly = () => raw.get('__localOnly') || {};
  const markLocal = (key, ids) => { const lo = localOnly(); lo[key] = Array.from(new Set((lo[key] || []).concat(ids))); raw.set('__localOnly', lo); };

  let db = null, state = window.claude && typeof window.claude.use === 'function' ? 'pending' : 'off';
  const queue = [], chains = {}, inflight = {};
  let warned = false;
  const refused = (e) => {
    if (warned) return; warned = true;
    const msg = e && e.code === 'quota_exceeded' ? 'The shared demo database is full. This was saved in this browser only.'
      : 'Saved in this browser only: your access to this link cannot save to the shared demo data.';
    setTimeout(() => CL.toast && CL.toast(msg, 'error'), 400);
  };
  /** Write or delete one document, one write at a time per document. */
  function put(path, body, key, id) {
    const f = inflight[key] || (inflight[key] = new Set());
    if (body) f.add(id);
    chains[path] = (chains[path] || Promise.resolve()).then(() => (body ? db.doc(path).set(body) : db.doc(path).delete()))
      .catch(e => { if (body) { markLocal(key, [id]); refused(e); } })
      .then(() => { f.delete(id); });
  }
  function push(key, prev, next) {
    const col = colFor(key); if (!col) return;
    const spec = COLS[col];
    if (state !== 'on') {
      if (state === 'pending') { queue.push([key, prev, next]); return; }
      return; /* no database: stays local, as before */
    }
    if (spec.kind === 'doc') {
      const id = Object.keys(spec.docs).find(d => spec.docs[d] === key);
      put(col + '/' + id, next === undefined ? null : { v: next }, key, '*'); return;
    }
    if (spec.kind === 'prefix') {
      const k = key.slice(spec.prefix.length);
      put(col + '/' + enc(k), next === undefined ? null : { k, v: next }, key, '*'); return;
    }
    const a = asMap(spec, prev), b = asMap(spec, next);
    Object.keys(b).forEach(id => { if (JSON.stringify(a[id]) !== JSON.stringify(b[id])) put(col + '/' + id, b[id], key, b[id].k); });
    Object.keys(a).forEach(id => { if (!(id in b)) put(col + '/' + id, null, key, a[id].k); });
  }
  CL.sync = {
    get on() { return state === 'on'; },
    changed: push
  };

  /** Rebuild the local copy of one collection from the database, keeping records that could not be shared. */
  function rebuild(col, snap) {
    const spec = COLS[col], docs = snap.docs.filter(d => d.exists).map(d => d.data());
    const lo = localOnly(); let changed = false;
    const write = (key, v) => {
      const before = JSON.stringify(raw.get(key));
      if (v === undefined) { if (before !== undefined) { raw.remove(key); changed = true; } return; }
      if (JSON.stringify(v) !== before) { raw.set(key, v); changed = true; }
    };
    if (spec.kind === 'list' || spec.kind === 'map') {
      const keep = new Set((lo[spec.key] || []).concat(Array.from(inflight[spec.key] || []))), prev = raw.get(spec.key);
      const prevMap = asMap(spec, prev), remote = {};
      docs.forEach(d => { remote[enc(d.k)] = d; });
      Object.keys(prevMap).forEach(id => { if (!(id in remote) && keep.has(prevMap[id].k)) remote[id] = prevMap[id]; });
      const rows = Object.values(remote);
      if (spec.kind === 'list') {
        rows.sort((x, y) => String(x.t || '').localeCompare(String(y.t || '')) * (spec.desc ? -1 : 1));
        write(spec.key, rows.map(r => r.v));
      } else {
        const o = {}; rows.forEach(r => { o[r.k] = r.v; }); write(spec.key, o);
      }
    } else if (spec.kind === 'doc') {
      Object.keys(spec.docs).forEach(id => {
        const key = spec.docs[id], d = snap.docs.find(x => x.id === id && x.exists);
        if (d) write(key, d.data().v); else if (!(lo[key] || []).length) write(key, undefined);
      });
    } else {
      const seen = new Set();
      docs.forEach(d => { seen.add(spec.prefix + d.k); write(spec.prefix + d.k, d.v); });
      CL.store.keys().filter(k => k.startsWith(spec.prefix) && !seen.has(k) && !(lo[k] || []).length).forEach(k => write(k, undefined));
    }
    return changed;
  }

  if (state === 'pending') {
    let typed = false;
    addEventListener('input', () => { typed = true; }, true);
    window.claude.use('db').then(d => {
      if (!d) { state = 'off'; queue.splice(0).forEach(([k]) => markLocal(k, ['*'])); return; }
      db = d; state = 'on';
      queue.splice(0).forEach(args => push.apply(null, args));
      const cols = Object.keys(COLS), first = new Set(); let anyChange = false, done = false;
      const settle = () => {
        if (done) return; done = true;
        if (anyChange) {
          document.dispatchEvent(new CustomEvent('cl:sync', { detail: { initial: true } }));
          /* Public pages read their data once at load: reload them once so they show the shared data. */
          const last = raw.get('__syncReload') || 0, open = document.querySelector('dialog[open]');
          if (!document.body.classList.contains('admin') && !typed && !open && Date.now() - last > 20000) { raw.set('__syncReload', Date.now()); location.reload(); }
        }
      };
      const timer = setTimeout(settle, 10000);
      cols.forEach(col => {
        try {
          db.collection(col).onSnapshot(snap => {
            const ch = rebuild(col, snap);
            if (!snap.metadata.fromCache) first.add(col);
            if (done && ch) document.dispatchEvent(new CustomEvent('cl:sync', { detail: { col } }));
            anyChange = anyChange || ch;
            if (!done && first.size === cols.length) { clearTimeout(timer); settle(); }
          }, () => { first.add(col); if (!done && first.size === cols.length) { clearTimeout(timer); settle(); } });
        } catch (e) { first.add(col); }
      });
    }, () => { state = 'off'; });
  }
  /* ---------- WhatsApp one-time codes ----------
     INTEGRATION POINT. In this static build no message is sent: the code is made in the browser and
     shown on screen (marked as a demo). On the live site, replace send() and verify() with calls to
     your server: send() asks the server to text a 6-digit code through the WhatsApp Business API (an
     approved "authentication" template) and returns only a reference; verify() sends the reference
     and the code back, and the server checks it. Never let the browser see the real code. */
  const OTP_TTL = 10 * 60 * 1000, OTP_TRIES = 5, pending = {};
  CL.otp = {
    DEMO: true,
    /** Send a code to a WhatsApp number. Resolves { ref, demoCode } (demoCode only in this build). */
    send(phone) {
      return new Promise(resolve => setTimeout(() => {
        const n = new Uint32Array(1); (window.crypto || window.msCrypto).getRandomValues(n);
        const code = String(100000 + (n[0] % 900000)), ref = CL.uid('OTP');
        pending[ref] = { phone, code, expires: Date.now() + OTP_TTL, tries: 0 };
        resolve({ ref, demoCode: CL.otp.DEMO ? code : undefined });
      }, 500));
    },
    /** Check a code. Resolves { ok } or { ok: false, reason: 'wrong' | 'expired' | 'locked', left }. */
    verify(ref, code) {
      return new Promise(resolve => {
        const p = pending[ref];
        if (!p || Date.now() > p.expires) return resolve({ ok: false, reason: 'expired' });
        if (p.tries >= OTP_TRIES) return resolve({ ok: false, reason: 'locked' });
        p.tries++;
        if (String(code) === p.code) { delete pending[ref]; return resolve({ ok: true }); }
        resolve({ ok: false, reason: p.tries >= OTP_TRIES ? 'locked' : 'wrong', left: OTP_TRIES - p.tries });
      });
    }
  };

  /**
   * Put a "verify your WhatsApp number" step into host: sends a code, takes the 6 digits, allows a
   * resend after 30 seconds. opts: { phone, id, submitLabel, after (extra fields HTML), check(form) -> error or '',
   * onVerified(form), onChangeNumber() }
   */
  CL.otpForm = (host, opts) => {
    const id = opts.id || 'otp', byEmail = opts.channel === 'email';
    const phone = byEmail ? String(opts.email || '') : CL.normalisePhone(opts.phone);
    const via = byEmail ? { to: 'by email to', label: 'Code from your email', demo: 'Demo build: no email is sent yet.' }
      : { to: 'on WhatsApp to', label: 'Code from WhatsApp', demo: 'Demo build: no WhatsApp message is sent yet.' };
    host.innerHTML = '<div class="otp">' +
      '<p class="otp-lead" id="' + id + '-lead" aria-live="polite">Sending a 6-digit code ' + via.to + ' <b>' + CL.esc(phone) + '</b>…</p>' +
      '<p class="otp-demo" id="' + id + '-demo" hidden></p>' +
      '<form method="post" id="' + id + '-form" novalidate>' +
      '<div class="field"><label for="' + id + '-code">' + via.label + '</label><input class="input otp-input" id="' + id + '-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-describedby="' + id + '-err"></div>' +
      (opts.after || '') +
      '<p class="error-text" id="' + id + '-err" role="alert" hidden></p>' +
      '<div class="otp-actions"><button class="btn btn-primary" type="submit" disabled>' + CL.esc(opts.submitLabel || 'Verify') + '</button>' +
      '<button type="button" class="btn btn-link btn-sm" id="' + id + '-resend" disabled>Resend code</button>' +
      (opts.onChangeNumber ? '<button type="button" class="btn btn-link btn-sm" id="' + id + '-change">' + (byEmail ? 'Use a different email' : 'Change number') + '</button>' : '') + '</div></form></div>';
    const q = s => host.querySelector('#' + id + s);
    const input = q('-code'), err = q('-err'), resend = q('-resend'), submit = host.querySelector('[type=submit]');
    let ref = null, timer = null;
    const showErr = m => { err.textContent = m; err.hidden = !m; input.setAttribute('aria-invalid', m ? 'true' : 'false'); };
    const send = async () => {
      resend.disabled = true; showErr('');
      const r = await CL.otp.send(phone);
      ref = r.ref;
      q('-lead').innerHTML = 'We sent a 6-digit code ' + via.to + ' <b>' + CL.esc(phone) + '</b>. It works for 10 minutes.';
      if (r.demoCode) { const d = q('-demo'); d.hidden = false; d.innerHTML = via.demo + ' Your code is <b>' + r.demoCode + '</b>.'; }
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
      if (code.length !== 6) { showErr('Enter the 6-digit code ' + (byEmail ? 'from your email' : 'from WhatsApp')); input.focus(); return; }
      const form = q('-form');
      if (opts.check) { const m = opts.check(form); if (m) { showErr(m); return; } }
      submit.setAttribute('aria-busy', 'true');
      const r = await CL.otp.verify(ref, code);
      submit.removeAttribute('aria-busy');
      if (r.ok) { clearInterval(timer); opts.onVerified(form); return; }
      showErr(r.reason === 'expired' ? 'This code has expired. Send a new one.'
        : r.reason === 'locked' ? 'Too many wrong tries. Send a new code.'
        : 'That code is not right. ' + r.left + (r.left === 1 ? ' try' : ' tries') + ' left.');
      if (r.reason !== 'wrong') { submit.disabled = true; resend.disabled = false; resend.textContent = 'Send a new code'; clearInterval(timer); }
      input.select();
    });
    resend.addEventListener('click', send);
    const change = q('-change'); if (change) change.addEventListener('click', () => { clearInterval(timer); opts.onChangeNumber(); });
    send();
  };

  /* ---------- Passwords ----------
     Stored only as a salted PBKDF2-SHA256 hash (150,000 rounds), never as typed. On the live site,
     hash on the server instead (bcrypt or Argon2) and never send hashes to the browser. */
  const b64 = buf => btoa(String.fromCharCode.apply(null, new Uint8Array(buf)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  CL.pw = {
    ok: !!(window.crypto && crypto.subtle),
    async derive(password, salt, rounds) {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
      return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, key, 256));
    },
    /** Resolves { s, h, i } to keep with the account, or null where the browser cannot hash. */
    async hash(password) {
      if (!CL.pw.ok) return null;
      const salt = crypto.getRandomValues(new Uint8Array(16)), rounds = 150000;
      return { s: b64(salt), h: await CL.pw.derive(password, salt, rounds), i: rounds };
    },
    /** True when the password matches the stored hash. */
    async check(password, rec) {
      if (!rec || !rec.h) return false;
      if (!CL.pw.ok) return false;
      return (await CL.pw.derive(password, unb64(rec.s), rec.i || 150000)) === rec.h;
    },
    /** Two "set a password" fields for CL.otpForm's `after` option. */
    fields(id, label) {
      return '<div class="grid-2 pw-fields"><div class="field"><label for="' + id + '-pw">' + (label || 'Create a password') + '</label><input class="input" id="' + id + '-pw" name="password" type="password" autocomplete="new-password" minlength="8"><p class="hint">At least 8 characters.</p></div>' +
        '<div class="field"><label for="' + id + '-pw2">Confirm password</label><input class="input" id="' + id + '-pw2" name="password2" type="password" autocomplete="new-password"></div></div>';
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
    setTimeout(() => t.remove(), 3200);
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
      finally { if (btn) btn.removeAttribute('aria-busy'); }
    });
  };

  window.CL = CL;
})();
