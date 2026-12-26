/* Counsellore admin portal: shell, routing, shared helpers, Overview and Activity log.
   Views live in people.js (appointments, professionals, clients), content.js (insights, services,
   inbox) and business.js (payments, settings). Each registers with CL.Admin.view(name, render).

   Data comes from GET api/me?admin=1. Every change goes through A.act(), which sends it to the server
   (where the admin's session is checked and the change is logged) and then loads fresh data. */
(function (CL) {
  'use strict';
  const A = CL.Admin = {};
  const views = {};
  const $ = id => document.getElementById(id);

  /* ---------- Formatting ---------- */
  A.dt = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
  A.d = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };
  A.slot = b => CL.fmtDate(CL.parseYmd(b.date), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + CL.fmtTime(b.time);
  A.ago = iso => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago';
    return A.d(iso);
  };
  A.money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

  /* ---------- Booking state ---------- */
  A.state = b => b.status === 'cancelled' ? 'cancelled' : (b.status === 'completed' || CL.bookings.isPast(b)) ? 'completed' : 'upcoming';
  A.stateTag = b => {
    const s = A.state(b), refunded = b.refund && b.refund.status === 'refunded';
    if (s === 'cancelled') return '<span class="tag tag--red">Cancelled' + (refunded ? ', refunded' : '') + '</span>';
    if (s === 'completed') return '<span class="tag">Completed' + (refunded ? ', refunded' : '') + '</span>';
    return '<span class="tag tag--teal">Upcoming</span>';
  };
  A.expertName = id => { const e = CL.expert(id); return e ? e.n : 'Removed expert'; };

  /* ---------- Markup helpers ---------- */
  A.head = (id, title, sub, actions) => '<div class="page-head"><div><h1 id="h-' + id + '">' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="actions">' + actions + '</div>' : '') + '</div>';
  A.search = (id, label, value) => '<div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><label class="sr-only" for="' + id + '">' + label + '</label><input class="input" type="search" id="' + id + '" placeholder="' + label + '" value="' + CL.esc(value || '') + '"></div>';
  A.select = (id, label, options, value) => '<label class="sr-only" for="' + id + '">' + label + '</label><select class="input" id="' + id + '">' +
    options.map(([v, t]) => '<option value="' + v + '"' + (v === value ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
  A.empty = (title, text, action) => '<div class="empty-state"><h3>' + title + '</h3><p>' + text + '</p>' + (action || '') + '</div>';
  A.match = (q, ...fields) => !q || fields.join(' ').toLowerCase().includes(q.toLowerCase());

  /* ---------- CSV export ---------- */
  A.csv = (filename, header, rows) => {
    const cell = v => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    CL.download(filename, '﻿' + [header].concat(rows).map(r => r.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  };

  /* ---------- Dialogs ---------- */
  const dlg = $('dlg');
  /** Open the shared dialog. opts: { title, sub, body, foot, wide, onMount(dlg) } */
  A.dialog = opts => {
    dlg.classList.toggle('dialog--wide', !!opts.wide);
    dlg.innerHTML = '<div class="dialog__head"><div><h2 id="dlg-title">' + opts.title + '</h2>' + (opts.sub ? '<p>' + opts.sub + '</p>' : '') + '</div>' +
      '<button type="button" class="icon-btn" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="dialog__body">' + opts.body + '</div>' + (opts.foot ? '<div class="dialog__foot">' + opts.foot + '</div>' : '');
    dlg.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => dlg.close()));
    if (!dlg.open) dlg.showModal();
    if (opts.onMount) opts.onMount(dlg);
    return dlg;
  };
  A.close = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  /** Confirm an action. opts: { title, message, yes, danger, reason: 'label' (asks for a required reason), onYes(reason) } */
  A.confirm = opts => {
    A.dialog({
      title: opts.title,
      body: '<p>' + opts.message + '</p>' + (opts.reason ? '<form method="post" id="cf-form" style="margin-top:16px"><div class="f"><label for="cf-reason">' + opts.reason + '</label><textarea class="input" id="cf-reason" placeholder="e.g. The client asked us to do this" name="reason" rows="3" data-rules="required" data-msg-required="Add a reason"></textarea><div class="hint">' + (opts.reasonHint || '') + '</div></div></form>' : ''),
      foot: '<button type="button" class="btn btn-ghost" data-close>' + (opts.no || 'Go back') + '</button><button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="cf-yes">' + opts.yes + '</button>',
      onMount: d => {
        const yes = d.querySelector('#cf-yes');
        if (opts.reason) {
          const form = d.querySelector('#cf-form');
          CL.form(form, v => { A.close(); opts.onYes(v.reason.trim()); });
          yes.addEventListener('click', () => form.requestSubmit());
          d.querySelector('#cf-reason').focus();
        } else {
          yes.addEventListener('click', () => { A.close(); opts.onYes(); });
          yes.focus();
        }
      }
    });
  };

  /* ---------- Activity log ---------- */
  /** Record an export. Changes are logged by the server itself. */
  A.log = (action, detail) => { CL.api('POST', '/admin/log', { action, detail: detail || '' }).catch(() => {}); };

  /** Load fresh data and rebuild the lists made from it. */
  A.sync = async () => {
    const d = await CL.reload(true);
    if (!d.adminSession) { location.replace('login.html?next=' + encodeURIComponent(location.hash)); return; }
    CL.loadExperts();
  };
  /** Send one change. Resolves with the server's answer (truthy), or null after showing what went wrong. */
  let busy = false;
  A.act = async (method, path, body, done) => {
    if (busy) return null;
    busy = true;
    try {
      const r = await CL.api(method, '/admin' + path, body);
      await A.sync();
      if (done) CL.toast(done);
      return r;
    } catch (e) {
      CL.toast(e.message, 'error');
      if (e.status === 401) setTimeout(() => location.replace('login.html'), 1200);
      return null;
    } finally { busy = false; }
  };

  /* ---------- Sidebar counts ---------- */
  A.counts = () => {
    const today = CL.ymd(CL.today());
    const n = {
      appointments: CL.bookings.all().filter(b => b.date === today && b.status !== 'cancelled').length,
      professionals: CL.store.get('applications', []).filter(a => a.status === 'pending').length,
      inbox: CL.store.get('messages', []).filter(m => m.status === 'new').length
    };
    document.querySelectorAll('[data-count]').forEach(el => {
      const v = n[el.dataset.count];
      el.hidden = !v;
      el.textContent = el.dataset.count === 'appointments' ? v + ' today' : v + ' new';
    });
    return n;
  };

  /* ---------- Routing ---------- */
  A.view = (name, render) => { views[name] = render; };
  A.refresh = () => { route(true); };
  let current = null;
  function route(keepScroll) {
    const [name, arg] = location.hash.slice(1).split('/');
    const v = views[name] ? name : 'overview';
    document.querySelectorAll('.view').forEach(el => el.classList.toggle('on', el.id === 'v-' + v));
    document.querySelectorAll('#nav [data-v]').forEach(a => {
      const on = a.dataset.v === v;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const el = $('v-' + v);
    views[v](el, arg ? decodeURIComponent(arg) : '');
    const h = el.querySelector('h1');
    document.title = (h ? h.textContent : 'Admin') + ' | Counsellore admin';
    A.counts();
    if (!keepScroll && current !== v) { scrollTo(0, 0); $('main').focus({ preventScroll: true }); }
    current = v;
  }

  /* ---------- Start ---------- */
  A.start = () => {
    const me = CL.store.get('adminSession', null);
    if (!me) {
      if (CL.offline) { $('main').innerHTML = A.empty('The portal could not load', 'The server or database could not be reached. Refresh the page in a minute.'); return; }
      location.replace('login.html' + (location.hash ? '?next=' + encodeURIComponent(location.hash) : ''));
      return;
    }
    A.me = me;
    $('me-name').textContent = A.me.name || 'Admin';
    $('me-email').textContent = me.email;
    $('me-av').textContent = CL.initials(A.me.name || me.email);
    $('signout').addEventListener('click', e => { e.preventDefault(); CL.api('POST', '/admin/logout').then(() => location.replace('login.html'), err => CL.toast(err.message, 'error')); });
    addEventListener('hashchange', () => route(false));
    /* New bookings and messages appear by themselves, unless something is being edited. */
    const idle = () => !dlg.open && !busy && !document.hidden && !document.querySelector('.view.on .editor, .view.on #st-form') && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName);
    setInterval(() => { if (idle()) A.sync().then(() => { if (idle()) route(true); }).catch(() => {}); }, 60000);
    route(false);
  };

  /* ================= Overview ================= */
  A.view('overview', el => {
    const all = CL.bookings.all(), today = CL.ymd(CL.today());
    const paid = all.filter(b => b.payment);
    const refunded = paid.filter(b => b.refund && b.refund.status === 'refunded');
    const revenue = paid.reduce((s, b) => s + b.fee, 0) - refunded.reduce((s, b) => s + b.fee, 0);
    const monthKey = today.slice(0, 7);
    const monthRev = paid.filter(b => b.payment.paidAt.slice(0, 7) === monthKey && !(b.refund && b.refund.status === 'refunded')).reduce((s, b) => s + b.fee, 0);
    const upcoming = all.filter(b => A.state(b) === 'upcoming').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const pending = CL.store.get('applications', []).filter(a => a.status === 'pending');
    const msgs = CL.store.get('messages', []).filter(m => m.status === 'new');
    const S = CL.settings();
    const h = new Date().getHours();

    el.innerHTML = A.head('overview', (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (A.me.name && A.me.name !== 'Admin' ? ', ' + CL.esc(A.me.name.split(' ')[0]) : '') + '.',
      CL.fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (S.bookingsOpen ? '' : ' · <b style="color:var(--red)">Bookings are paused</b>'),
      '<a class="btn btn-ghost" href="#settings">Settings</a><a class="btn btn-primary" href="#insights/new">Write a post</a>') +
      '<div class="kpis">' +
      '<a class="kpi" href="#appointments"><b>' + all.filter(b => b.date === today && b.status !== 'cancelled').length + '</b><span>Calls today</span><small>' + upcoming.length + ' upcoming in total</small></a>' +
      '<a class="kpi" href="#payments"><b>' + A.money(monthRev) + '</b><span>Revenue this month</span><small>' + A.money(revenue) + ' all time, after refunds</small></a>' +
      '<a class="kpi' + (pending.length ? ' kpi--alert' : '') + '" href="#professionals/applications"><b>' + pending.length + '</b><span>Applications to review</span><small>' + CL.EXPERTS.length + ' active professionals</small></a>' +
      '<a class="kpi' + (msgs.length ? ' kpi--alert' : '') + '" href="#inbox"><b>' + msgs.length + '</b><span>New messages</span><small>' + CL.store.get('notify', []).length + ' on waitlists</small></a>' +
      '</div>' +
      '<div class="cols"><div>' +
      '<div class="box"><h2>Next calls <a href="#appointments">All appointments</a></h2>' +
      (upcoming.length ? '<ul class="mini">' + upcoming.slice(0, 6).map(b => {
        const e = CL.expert(b.expertId) || { n: 'Removed expert', r: 'ca' };
        return '<li>' + CL.avatar(e) + '<div class="grow"><b>' + CL.esc(b.client.name) + ' with ' + CL.esc(e.n) + '</b><span class="clip" style="display:block">' + CL.esc(b.question) + '</span></div><span class="when">' + CL.relDay(CL.parseYmd(b.date)) + ', ' + CL.fmtTime(b.time) + '</span></li>';
      }).join('') + '</ul>' : '<p class="empty-line">No upcoming calls. Bookings made on the website show here.</p>') + '</div>' +
      '<div class="box"><h2>Applications waiting <a href="#professionals/applications">Review</a></h2>' +
      (pending.length ? '<ul class="mini">' + pending.slice(0, 5).map(a => '<li><span class="av ' + a.profession + '" aria-hidden="true">' + CL.initials(a.name) + '</span><div class="grow"><b>' + CL.esc(a.name) + '</b><span>' + CL.ROLE[a.profession].label + ' · ' + CL.ROLE[a.profession].body + ' ' + CL.esc(a.membership) + '</span></div><span class="when">' + A.ago(a.submittedAt) + '</span></li>').join('') + '</ul>'
        : '<p class="empty-line">Nothing to review. New applications from the Join page show here.</p>') + '</div>' +
      '</div><div>' +
      '<div class="box"><h2>Recent activity <a href="#activity">Full log</a></h2>' + recentActivity() + '</div>' +
      '<div class="box"><h2>Messages <a href="#inbox">Inbox</a></h2>' +
      (msgs.length ? '<ul class="mini">' + msgs.slice(0, 5).map(m => '<li><div class="grow"><b>' + CL.esc(m.name) + '</b><span>' + CL.esc(m.topic) + '</span></div><span class="when">' + A.ago(m.at) + '</span></li>').join('') + '</ul>' : '<p class="empty-line">No unread messages.</p>') + '</div>' +
      '</div></div>';
  });

  /** Site events and admin actions, newest first. */
  function recentActivity() {
    const ev = [];
    CL.bookings.all().forEach(b => {
      ev.push({ at: b.createdAt, text: '<b>' + CL.esc(b.client.name) + '</b> booked ' + CL.esc(A.expertName(b.expertId)) });
      if (b.cancelledAt) ev.push({ at: b.cancelledAt, text: '<b>' + CL.esc(b.client.name) + '</b>\'s call was cancelled' + (b.cancelledBy === 'admin' ? ' by an admin' : '') });
    });
    CL.store.get('applications', []).forEach(a => ev.push({ at: a.submittedAt, text: '<b>' + CL.esc(a.name) + '</b> applied to join as a ' + CL.ROLE[a.profession].short }));
    CL.store.get('messages', []).forEach(m => ev.push({ at: m.at, text: '<b>' + CL.esc(m.name) + '</b> sent a message' }));
    CL.store.get('audit', []).slice(0, 30).forEach(l => ev.push({ at: l.at, text: CL.esc(l.action) + (l.detail ? ': ' + CL.esc(l.detail) : '') }));
    ev.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return ev.length ? '<ul class="mini">' + ev.slice(0, 8).map(e => '<li><div class="grow">' + e.text + '</div><span class="when">' + A.ago(e.at) + '</span></li>').join('') + '</ul>' : '<p class="empty-line">Nothing yet.</p>';
  }

  /* ================= Activity log ================= */
  A.view('activity', el => {
    const log = CL.store.get('audit', []);
    el.innerHTML = A.head('activity', 'Activity log', 'Every change made in this portal, newest first. It shows the last 1,000 entries.',
      log.length ? '<button type="button" class="btn btn-ghost" id="log-csv">Export CSV</button>' : '') +
      (log.length ? '<div class="toolbar">' + A.search('log-q', 'Search the log') + '<span class="count" id="log-n"></span></div><div class="box"><ul class="log" id="log-list"></ul></div>'
        : A.empty('No activity yet', 'Approvals, cancellations, edits and settings changes are recorded here.'));
    if (!log.length) return;
    const draw = () => {
      const q = $('log-q').value.trim();
      const rows = log.filter(l => A.match(q, l.action, l.detail, l.by));
      $('log-n').textContent = rows.length + (rows.length === 1 ? ' entry' : ' entries');
      $('log-list').innerHTML = rows.slice(0, 300).map(l => '<li><time datetime="' + l.at + '">' + A.dt(l.at) + '</time><div><b>' + CL.esc(l.action) + '</b>' + (l.detail ? ': ' + CL.esc(l.detail) : '') + '<span class="sub" style="display:block;color:var(--muted);font-size:12.5px">' + CL.esc(l.by) + '</span></div></li>').join('') || '<li class="empty-line">No entries match.</li>';
    };
    $('log-q').addEventListener('input', draw);
    $('log-csv').addEventListener('click', () => A.csv('counsellore-activity.csv', ['When', 'Admin', 'Action', 'Detail'], log.map(l => [l.at, l.by, l.action, l.detail])));
    draw();
  });
})(window.CL);
