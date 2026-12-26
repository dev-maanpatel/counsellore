/* Counsellore — shared header, footer and page behaviour.
   Pages put <div id="site-header"></div> and <div id="site-footer"></div> where they belong,
   and set <body data-page="..."> to highlight the current menu item.
   On the live PHP site these two blocks become includes (header.php / footer.php). */
(function () {
  /* Site root, so links work from subfolders (articles/, admin/). */
  const R = document.currentScript ? new URL('../', document.currentScript.src).href : '';
  const WA = (window.CL && CL.WA_NUMBER) || '916354829011';
  const WAD = (window.CL && CL.WA_DISPLAY) || '+91 63548 29011';
  const EM = (window.CL && CL.SUPPORT_EMAIL) || 'support@counsellore.com';
  /* Entry to the admin portal from a link ending in #admin (embedded viewers only pass a #name). */
  if (location.hash === '#admin') { location.replace(R + 'admin/login.html'); return; }
  const page = document.body.dataset.page || '';
  const on = p => (p === page ? ' class="on"' : '');
  const chev = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 9l6 6 6-6"/></svg>';

  const header = `
  <div class="topbar"><div class="wrap">
    <div><span class="pulse"></span>Verified CAs, CSs &amp; Lawyers<span class="hide-m"> · Consultations by phone, anywhere in India</span></div>
    <div class="hide-m"><a href="https://wa.me/${WA}" target="_blank" rel="noopener">WhatsApp ${WAD}</a> &nbsp;·&nbsp; <a href="mailto:${EM}">${EM}</a></div>
  </div></div>
  <header class="nav" id="nav"><div class="wrap">
    <a href="${R}index.html" class="logo"><img src="${R}assets/logo.png" alt="Counsellore — Your Business. Our Expertise."></a>
    <ul class="menu">
      <li class="dd"><a href="${R}experts.html"${['experts', 'ca', 'cs', 'lawyer'].includes(page) ? ' class="on"' : ''}>Consult an expert ${chev}</a>
        <div class="dd-panel"><div class="dd-box">
          <a href="${R}experts.html"><div class="ic av ca" style="font-family:var(--sans);font-size:12px">All</div><div><b>All experts</b><span>See who's available this week · ₹590 a call</span></div></a>
          <a href="${R}chartered-accountants.html"><div class="ic av ca">CA</div><div><b>Chartered Accountants</b><span>Income tax, GST, audit, startup finance</span></div></a>
          <a href="${R}company-secretaries.html"><div class="ic av cs">CS</div><div><b>Company Secretaries</b><span>Incorporation, ROC filings, governance</span></div></a>
          <a href="${R}lawyers.html"><div class="ic av lawyer"><svg class="mini" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M8 21h8M5 6.5 12 5l7 1.5M5 6.5 2 14h6zM19 6.5 16 14h6zM2 14a3 3 0 0 0 6 0M16 14a3 3 0 0 0 6 0"/></svg></div><div><b>Lawyers</b><span>Contracts, notices, property, family, IP</span></div></a>
        </div></div></li>
      <li><a href="${R}services.html"${on('services')}>Services <span class="chip" style="font-size:10.5px;padding:2px 7px;margin-left:2px;vertical-align:2px">New</span></a></li>
      <li><a href="${R}index.html#how"${on('how')}>How it works</a></li>
      <li><a href="${R}insights.html"${on('insights')}>Insights</a></li>
      <li><a href="${R}about.html"${on('about')}>About</a></li>
    </ul>
    <div class="actions">
      <a href="${R}login.html" class="signin" data-account>Sign in</a>
      <a href="${R}experts.html" class="btn btn-primary">Book a call</a>
      <button class="burger" aria-label="Open menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </div>
  </div></header>
  <div class="mnav" aria-hidden="true">
    <div class="mhead"><img src="${R}assets/logo.png" alt="Counsellore"><button class="burger" style="display:grid" aria-label="Close menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <nav>
      <a href="${R}experts.html">Consult an expert</a>
      <a href="${R}chartered-accountants.html" class="sub">Chartered Accountants</a>
      <a href="${R}company-secretaries.html" class="sub">Company Secretaries</a>
      <a href="${R}lawyers.html" class="sub">Lawyers</a>
      <a href="${R}services.html">Services</a>
      <a href="${R}index.html#how">How it works</a>
      <a href="${R}insights.html">Insights</a>
      <a href="${R}about.html">About</a>
      <a href="${R}contact.html">Contact</a>
    </nav>
    <div class="mfoot"><a href="${R}experts.html" class="btn btn-primary btn-lg">Book a consultation · ₹590</a><a href="https://wa.me/${WA}?text=${encodeURIComponent('Hi Counsellore, I would like to know more about your services.')}" target="_blank" rel="noopener" class="btn btn-wa btn-lg">Chat on WhatsApp</a><a href="${R}login.html" class="btn btn-ghost btn-lg" data-account>Sign in</a></div>
  </div>`;

  const ico = {
    in: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/></svg>',
    yt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3z"/></svg>',
    fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6c0-.9.6-1 1-1h2.5V1.1L14.1 1C10.4 1 9.5 3.8 9.5 5.6V8H7v4h2.5v11h4.5V12h3.4l.4-4z"/></svg>'
  };
  const footer = `
  <footer class="site"><div class="wrap">
    <div class="f-top">
      <div class="brand">
        <img src="${R}assets/logo-white.png" alt="Counsellore — Your Business. Our Expertise.">
        <p>An online marketplace connecting individuals and businesses in India with verified Chartered Accountants, Company Secretaries and Lawyers.</p>
        <div class="socials">
          <a href="https://www.linkedin.com/company/counsellore/" aria-label="LinkedIn">${ico.in}</a>
          <a href="https://www.instagram.com/counsellore_" aria-label="Instagram">${ico.ig}</a>
          <a href="https://x.com/counsellore25" aria-label="X">${ico.x}</a>
          <a href="https://www.youtube.com/@Counsellore" aria-label="YouTube">${ico.yt}</a>
          <a href="https://www.facebook.com/share/179GTpFPyM/" aria-label="Facebook">${ico.fb}</a>
        </div>
      </div>
      <div><h6>Consult</h6><ul>
        <li><a href="${R}chartered-accountants.html">Chartered Accountants</a></li>
        <li><a href="${R}company-secretaries.html">Company Secretaries</a></li>
        <li><a href="${R}lawyers.html">Lawyers</a></li>
        <li><a href="${R}experts.html">All experts</a></li></ul></div>
      <div><h6>Services</h6><ul>
        <li><a href="${R}services.html#start">Company registration</a></li>
        <li><a href="${R}services.html#register">GST &amp; FSSAI registration</a></li>
        <li><a href="${R}services.html#brand">Trademark filing</a></li>
        <li><a href="${R}services.html#compliance">GST returns &amp; ROC compliance</a></li></ul></div>
      <div><h6>Company</h6><ul>
        <li><a href="${R}about.html">About us</a></li>
        <li><a href="${R}insights.html">Insights</a></li>
        <li><a href="${R}contact.html">Contact</a></li>
        <li><a href="${R}for-professionals.html">Join as a professional</a></li></ul></div>
      <div><h6>Policies</h6><ul>
        <li><a href="${R}terms.html">Terms of use</a></li>
        <li><a href="${R}privacy.html">Privacy policy</a></li>
        <li><a href="${R}refund.html">Refund policy</a></li></ul></div>
    </div>
    <div class="f-bot">
      <span>© 2026 Counsellore. All rights reserved. · <a href="${R}admin/login.html" style="color:inherit">Admin</a></span>
      <span class="disc">Counsellore is a technology platform that connects users with independent professionals. Advice is given by the professional you consult.</span>
    </div>
  </div></footer>`;

  const h = document.getElementById('site-header'); if (h) h.outerHTML = header;
  const f = document.getElementById('site-footer'); if (f) {
    f.outerHTML = footer;
    /* floating WhatsApp button on every public page */
    const svc = page === 'services';
    document.body.insertAdjacentHTML('beforeend', `<a class="wa-float" href="https://wa.me/${WA}?text=${encodeURIComponent('Hi Counsellore, I would like to know more about your services.')}" target="_blank" rel="noopener" aria-label="Chat with Counsellore on WhatsApp"><svg class="wa-ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg><span>${svc ? 'Get a quote' : 'Chat with us'}</span></a>`);
  }

  /* Admin settings: announcement bar (or a notice while bookings are paused) and the consultation fee */
  if (window.CL && CL.settings) {
    const S = CL.settings();
    const note = S.announcement || (S.bookingsOpen ? '' : 'New bookings are paused for now. Message us on WhatsApp and we will help.');
    const top = document.querySelector('.topbar');
    if (note && top) {
      const bar = document.createElement('div');
      bar.className = 'announce'; bar.setAttribute('role', 'status'); bar.textContent = note;
      top.before(bar);
    }
    if (CL.FEE !== 590) {
      /* Page copy says ₹590; show the fee set in the admin portal instead, including text added later by scripts. */
      const fee = CL.money(CL.FEE);
      const fix = root => {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.includes('₹590') ? 1 : 3 });
        const hits = []; while (w.nextNode()) hits.push(w.currentNode);
        hits.forEach(n => { n.nodeValue = n.nodeValue.split('₹590').join(fee); });
        /* Large prices set as <sup>₹</sup>590 */
        (root.querySelectorAll ? root.querySelectorAll('sup') : []).forEach(sup => {
          const n = sup.nextSibling;
          if (sup.textContent === '₹' && n && n.nodeType === 3 && /^590\b/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/^590/, CL.FEE.toLocaleString('en-IN'));
        });
      };
      const run = () => {
        fix(document.body);
        new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) fix(n); else if (n.nodeType === 3 && n.nodeValue.includes('₹590')) n.nodeValue = n.nodeValue.split('₹590').join(fee); }))).observe(document.body, { childList: true, subtree: true });
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
    }
  }

  /* signed-in state */
  const sess = window.CL && CL.session.get();
  if (sess) document.querySelectorAll('[data-account]').forEach(a => {
    a.textContent = sess.role === 'pro' ? 'My dashboard' : 'My account';
    a.href = R + (sess.role === 'pro' ? 'pro-dashboard.html' : 'account.html');
  });

  /* behaviour */
  const nav = document.getElementById('nav');
  if (nav) addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 10), { passive: true });
  document.querySelectorAll('.burger').forEach(b => b.addEventListener('click', () => document.body.classList.toggle('mnav-open')));
  document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('mnav-open')));

  /* Scroll reveals, text reveals, tilt and the hero sphere live in assets/motion.js (loaded after this file).
     This fallback only runs if motion.js is missing; content is never hidden without it. */
  if (!window.reveal) window.reveal = () => {};
})();
