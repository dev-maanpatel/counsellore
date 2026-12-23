/* Counsellore — motion and depth (v3).
   Scroll reveals, text reveals, image reveals, parallax, scroll-linked panels and steps,
   count-ups, pointer 3D tilt, and the homepage 3D network sphere (canvas, no dependencies).
   Load right after site.js (or on its own on app pages). Respects prefers-reduced-motion,
   pauses offscreen work, and keeps everything on transform/opacity so nothing shifts layout. */
(function () {
  'use strict';
  const d = document, html = d.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const SMALL = innerWidth < 760;
  const LOW = SMALL || (navigator.hardwareConcurrency || 4) <= 2;
  if (!RM) html.classList.add('mo');

  /* ---------- reveal ---------- */
  const AUTO = [
    '.grid-2>*', '.prob-grid>*', '#grid>.card', '.grid-3>*', '.grid-4>*', '.steps>.step', '.trust .t', '.xs>a', '.wall>a', 'details.q', '.need>div',
    '.ways>*', '.vals>div', '.when>div', '.qs>a', '.dfy-list>a', '.svc>a', '.nums>div', '.compare>*', '.bodies>*',
    '.apply', '.legal .doc', '.legal .toc', '.feat', '.results-head', '.help', '.others', '.ih>*', '.facts>span',
    '.page-head', '.stats>.stat', '.kpis>.kpi', '.panel', '.bk-list', '.bk--next', '.cols>*', '.box',
    '.prose>.answer', '.prose>.sec-card', '.prose>.inline-cta', '.prose>.end-cta', '.side .ask', '.fact-card', '.sheet'
  ].join(',');
  const IMG = '.post .cover, .feat .img, .hero-img, [data-reveal-img]';
  const SPLIT = '.hero h1, .phero h1, .pro-hero h1, .dir-hero h1, .ah h1, .nf h1, .s-head h2, .cta h2, [data-split]';

  let io = null;
  const queue = [];
  let flushT = 0;
  function flush() {
    flushT = 0;
    queue.sort((a, b) => { const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
    queue.splice(0).forEach((el, i) => {
      const delay = Math.min(i * 75, 450);
      el.style.transitionDelay = delay + 'ms';
      el.classList.add('in');
      /* Clear the delay afterwards so hover transitions stay instant. */
      setTimeout(() => { el.style.transitionDelay = ''; }, delay + 1200);
    });
  }
  if (!RM && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); } });
      if (queue.length && !flushT) flushT = requestAnimationFrame(flush);
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
  }
  function watch(el) { if (io) io.observe(el); else el.classList.add('in'); }

  function splitWords(el) {
    if (el.classList.contains('tsplit') || el.closest('.tsplit') || el.querySelector('.tsplit')) return;
    let n = 0;
    const walk = node => {
      Array.from(node.childNodes).forEach(c => {
        if (c.nodeType === 3) {
          const parts = c.nodeValue.split(/(\s+)/);
          if (parts.length === 1 && !parts[0]) return;
          const frag = d.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(p)); return; }
            const w = d.createElement('span'); w.className = 'w';
            const s = d.createElement('span'); s.textContent = p;
            s.style.transitionDelay = Math.min(n++ * 32, 480) + 'ms';
            w.appendChild(s); frag.appendChild(w);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1 && c.tagName !== 'BR' && c.tagName !== 'svg') walk(c);
      });
    };
    walk(el);
    el.classList.add('tsplit');
    watch(el);
  }

  function reveal(root) {
    root = root || d;
    if (RM) { root.querySelectorAll('.rv').forEach(el => el.classList.add('in')); return; }
    root.querySelectorAll(AUTO).forEach(el => {
      if (el.classList.contains('rv') || (el.parentElement && el.parentElement.closest('.rv')) || el.closest('[data-scrub],[data-norv]')) return;
      el.classList.add('rv');
    });
    root.querySelectorAll('.rv:not(.in)').forEach(el => { if (!el.dataset.rvw) { el.dataset.rvw = 1; watch(el); } });
    root.querySelectorAll(IMG).forEach(el => { if (!el.classList.contains('rv-img')) { el.classList.add('rv-img'); watch(el); } });
    root.querySelectorAll(SPLIT).forEach(splitWords);
  }
  window.reveal = reveal;

  /* ---------- scroll-linked effects ---------- */
  const vis = new Set();
  const visIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target)), { rootMargin: '120px 0px' }) : null;
  const track = el => { if (visIO) visIO.observe(el); else vis.add(el); };
  let bar = null;

  function setupScroll() {
    if (!d.getElementById('prog') && !d.body.classList.contains('app')) {
      bar = d.createElement('div'); bar.className = 'scroll-prog'; bar.setAttribute('aria-hidden', 'true');
      d.body.appendChild(bar);
    }
    if (RM) return;
    d.querySelectorAll('[data-parallax], .panel-dark, .panel-teal, .cta, .steps, [data-depth]').forEach(track);
  }
  let ticking = false;
  function onScroll() { kickScrub(); if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  function frame() {
    ticking = false;
    const vh = innerHeight, max = html.scrollHeight - vh;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
    if (RM) return;
    vis.forEach(el => {
      const r = el.getBoundingClientRect();
      if (el.hasAttribute('data-parallax')) {
        const f = parseFloat(el.dataset.parallax) || 0.12;
        const c = (r.top + r.height / 2 - vh / 2);
        el.style.transform = 'translate3d(0,' + (-c * f).toFixed(1) + 'px,0)';
      } else if (el.classList.contains('steps')) {
        const p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.5)));
        el.style.setProperty('--p', p.toFixed(3));
        const steps = el.querySelectorAll('.step');
        steps.forEach((s, i) => s.classList.toggle('lit', p >= (i / steps.length) + 0.02 || p === 1));
      } else if (!SMALL && (el.classList.contains('panel-dark') || el.classList.contains('panel-teal') || el.classList.contains('cta'))) {
        const p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.55)));
        el.style.transform = p < 1 ? 'perspective(1800px) rotateX(' + ((1 - p) * 12).toFixed(2) + 'deg) scale(' + (0.93 + 0.07 * p).toFixed(4) + ')' : '';
      }
    });
  }

  /* ---------- count-ups (existing numbers only) ---------- */
  function countUps() {
    d.querySelectorAll('[data-countup]').forEach(el => {
      const target = parseFloat(el.dataset.countup || el.textContent.replace(/[^\d.]/g, ''));
      if (!isFinite(target) || RM) return;
      const pre = el.dataset.pre || '', fmt = v => pre + Math.round(v).toLocaleString('en-IN');
      el.textContent = fmt(0);
      const o = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return; o.disconnect();
        const t0 = performance.now(), dur = 1300;
        const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(target * e); if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
      o.observe(el);
    });
  }

  /* ---------- pointer 3D tilt ---------- */
  const TILT = '[data-tilt], .card, .svc>a, .post, .svc-card, .xs>a, .wall>a, .feat, .cmp, .bundle, .dfy-list>a, .need>div, .prev .call';
  const DARK = '.panel-dark, .panel-teal, .cta, .pro-hero, .dfy, .svc .s1, .svc .s3, .cmp.b, .redirect';
  function setupTilt() {
    if (!FINE || RM) return;
    let cur = null, raf = 0, px = 0, py = 0;
    const ok = el => el && !el.hasAttribute('data-notilt') && !el.closest('dialog, .dialog, .drawer, .modal, .mnav') && !(d.body.classList.contains('app') && !el.hasAttribute('data-tilt')) && !(el.classList.contains('rv') && !el.classList.contains('in'));
    const reset = el => {
      el.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1), box-shadow .3s, border-color .25s';
      el.style.transform = '';
      setTimeout(() => { if (el !== cur) el.style.transition = ''; }, 620);
    };
    const apply = () => {
      raf = 0; if (!cur) return;
      const r = cur.getBoundingClientRect();
      const x = (px - r.left) / r.width, y = (py - r.top) / r.height;
      const max = parseFloat(cur.dataset.tilt) || (r.width > 520 ? 2.5 : r.width > 340 ? 5 : 7);
      cur.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      cur.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      cur.style.transform = 'perspective(1000px) rotateX(' + ((0.5 - y) * max).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * max).toFixed(2) + 'deg) translate3d(0,-4px,0)';
    };
    d.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const el = e.target.closest && e.target.closest(TILT);
      if (el !== cur) {
        if (cur) reset(cur);
        cur = ok(el) ? el : null;
        if (cur) {
          if (!cur.classList.contains('tilt')) { cur.classList.add('tilt'); if (cur.matches(DARK) || cur.closest(DARK)) cur.classList.add('on-dark'); }
          cur.style.transition = 'transform .14s ease-out, box-shadow .3s, border-color .25s';
        }
      }
      px = e.clientX; py = e.clientY;
      if (cur && !raf) raf = requestAnimationFrame(apply);
    }, { passive: true });
    d.addEventListener('pointerleave', () => { if (cur) { reset(cur); cur = null; } });
    addEventListener('blur', () => { if (cur) { reset(cur); cur = null; } });
  }

  /* ---------- homepage hero: 3D network sphere ---------- */
  function globe(cv) {
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dark = cv.dataset.globe === 'dark';
    const EDGE = dark ? '127,209,197' : '8,111,101', NODE = dark ? '190,232,225' : '6,90,82', HUB = dark ? '127,209,197' : '8,111,101';
    const dpr = Math.min(devicePixelRatio || 1, LOW ? 1.5 : 2);
    const N = LOW ? 120 : 210;
    const pts = [], edges = [], ring = [], packets = [];
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = ga * i;
      pts.push([Math.cos(t) * r, y, Math.sin(t) * r, Math.random() < 0.09]);
    }
    const lim = Math.cos(LOW ? 0.36 : 0.3), deg = new Array(N).fill(0);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const a = pts[i], b = pts[j];
      if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > lim && deg[i] < 4 && deg[j] < 4) { edges.push([i, j]); deg[i]++; deg[j]++; }
    }
    const RN = LOW ? 48 : 84;
    for (let i = 0; i < RN; i++) { const t = (i / RN) * Math.PI * 2; ring.push([Math.cos(t) * 1.38, 0, Math.sin(t) * 1.38]); }
    /* second, teal orbit at a different tilt */
    const ring2 = [];
    for (let i = 0; i < RN; i++) { const t = (i / RN) * Math.PI * 2; ring2.push([Math.cos(t) * 1.22, 0, Math.sin(t) * 1.22]); }
    /* optional orbiting badges, e.g. data-labels="CA,CS,§" */
    const labels = (cv.dataset.labels || '').split(',').filter(Boolean);
    const LBL = [['#0B8A7D', '#05524B'], ['#D3A55A', '#9C7128'], ['#2A3B39', '#0F1B1A']];
    let orbitA = 0;
    for (let i = 0; i < (LOW ? 6 : 12); i++) packets.push({ e: (Math.random() * edges.length) | 0, t: Math.random(), v: 0.006 + Math.random() * 0.01 });

    let W = 0, H = 0, R = 0, ay = 0.6, ax = 0.32, mx = 0, my = 0, tx = 0, ty = 0, running = false, visible = true, raf = 0;
    const size = () => {
      const b = cv.getBoundingClientRect(); W = b.width; H = b.height;
      cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.min(W, H) * (labels.length ? 0.3 : 0.36);
    };
    const proj = (p, cy, sy, cx, sx) => {
      let x = p[0] * cy - p[2] * sy, z = p[0] * sy + p[2] * cy, y = p[1];
      const y2 = y * cx - z * sx, z2 = y * sx + z * cx;
      const k = 3.4 / (3.4 - z2);
      return [W / 2 + x * R * k, H / 2 + y2 * R * k, z2, k];
    };
    const ringTilt = [Math.cos(1.15), Math.sin(1.15)], ring2Tilt = [Math.cos(-0.5), Math.sin(-0.5)];
    const tiltPt = (p, t) => [p[0], p[1] * t[0] - p[2] * t[1], p[1] * t[1] + p[2] * t[0]];
    const badgePos = (cy, sy, cx, sx) => labels.map((txt, i) => {
      const t = orbitA + i * Math.PI * 2 / labels.length;
      const q = tiltPt([Math.cos(t) * 1.38, 0, Math.sin(t) * 1.38], ringTilt);
      return { txt, i, s: proj(q, cy, sy, cx, sx) };
    });
    const drawBadge = b => {
      const [x, y, z, k] = b.s, r = R * 0.15 * k, c = LBL[b.i % LBL.length], a = 0.45 + Math.max(0, Math.min(1, (z + 1.4) / 2.8)) * 0.55;
      ctx.save(); ctx.globalAlpha = a;
      ctx.shadowColor = 'rgba(5,51,47,.35)'; ctx.shadowBlur = 18 * k; ctx.shadowOffsetY = 8 * k;
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5 * k; ctx.stroke();
      const hl = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, 0, x - r * 0.4, y - r * 0.5, r);
      hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 ' + Math.round(r * 0.78) + 'px Sora, Inter, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.txt, x, y + 1);
      ctx.restore();
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const cy = Math.cos(ay + mx * 0.5), sy = Math.sin(ay + mx * 0.5), cx = Math.cos(ax + my * 0.25), sx = Math.sin(ax + my * 0.25);
      const P = pts.map(p => proj(p, cy, sy, cx, sx));
      const B = badgePos(cy, sy, cx, sx);
      B.filter(b => b.s[2] < 0).forEach(drawBadge);
      /* glow core */
      const g = ctx.createRadialGradient(W / 2, H / 2, R * 0.1, W / 2, H / 2, R * 1.25);
      g.addColorStop(0, 'rgba(127,209,197,0.20)'); g.addColorStop(0.6, 'rgba(8,111,101,0.06)'); g.addColorStop(1, 'rgba(8,111,101,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.3, 0, Math.PI * 2); ctx.fill();
      if (!dark) {
        /* shaded glass body so the sphere reads as solid */
        const bd = ctx.createRadialGradient(W / 2 - R * 0.38, H / 2 - R * 0.42, R * 0.05, W / 2, H / 2, R * 1.04);
        bd.addColorStop(0, 'rgba(255,255,255,0.75)'); bd.addColorStop(0.45, 'rgba(232,242,240,0.45)'); bd.addColorStop(1, 'rgba(8,111,101,0.16)');
        ctx.fillStyle = bd; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.02, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(8,111,101,0.18)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ring2.forEach(p => {
        const s2 = proj(tiltPt(p, ring2Tilt), cy, sy, cx, sx), a = 0.1 + (s2[2] + 1.3) / 2.6 * 0.45;
        ctx.fillStyle = 'rgba(' + EDGE + ',' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s2[0], s2[1], 1 * s2[3], 0, Math.PI * 2); ctx.fill();
      });
      /* orbit ring (gold, behind + front) */
      ring.forEach(p => {
        const q = [p[0], p[1] * ringTilt[0] - p[2] * ringTilt[1], p[1] * ringTilt[1] + p[2] * ringTilt[0]];
        const s = proj(q, cy, sy, cx, sx), a = 0.16 + (s[2] + 1.4) / 2.8 * 0.5;
        ctx.fillStyle = 'rgba(184,137,59,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s[0], s[1], 1.2 * s[3], 0, Math.PI * 2); ctx.fill();
      });
      /* edges */
      ctx.lineWidth = 1;
      edges.forEach(([i, j]) => {
        const a = P[i], b = P[j], z = (a[2] + b[2]) / 2, al = 0.05 + (z + 1) / 2 * 0.32;
        ctx.strokeStyle = 'rgba(' + EDGE + ',' + al.toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      });
      /* nodes */
      P.forEach((s, i) => {
        const front = (s[2] + 1) / 2, hub = pts[i][3];
        ctx.fillStyle = hub ? 'rgba(' + HUB + ',' + (0.35 + front * 0.65).toFixed(3) + ')' : 'rgba(' + NODE + ',' + (0.18 + front * 0.6).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s[0], s[1], (hub ? 2.6 : 1.4) * s[3], 0, Math.PI * 2); ctx.fill();
        if (hub && front > 0.55) { ctx.strokeStyle = 'rgba(127,209,197,' + ((front - 0.55) * 1.4).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s[0], s[1], 6 * s[3], 0, Math.PI * 2); ctx.stroke(); }
      });
      B.filter(b => b.s[2] >= 0).forEach(drawBadge);
      /* packets travelling along links */
      packets.forEach(k => {
        const [i, j] = edges[k.e], a = P[i], b = P[j];
        const x = a[0] + (b[0] - a[0]) * k.t, y = a[1] + (b[1] - a[1]) * k.t, z = (a[2] + (b[2] - a[2]) * k.t + 1) / 2;
        if (z > 0.35) {
          const gg = ctx.createRadialGradient(x, y, 0, x, y, 7);
          gg.addColorStop(0, 'rgba(127,209,197,' + (z * 0.95).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(127,209,197,0)');
          ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
        }
      });
    };
    const tick = () => {
      raf = 0;
      if (!running) return;
      ay += 0.0024; orbitA += 0.0045; mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      packets.forEach(k => { k.t += k.v; if (k.t >= 1) { k.t = 0; k.e = (Math.random() * edges.length) | 0; } });
      draw();
      raf = requestAnimationFrame(tick);
    };
    const go = () => { const want = visible && !d.hidden && !RM; if (want && !running) { running = true; raf = requestAnimationFrame(tick); } else if (!want) running = false; };
    size(); draw();
    if ('ResizeObserver' in window) new ResizeObserver(() => { size(); draw(); }).observe(cv);
    if (RM) return;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; go(); }).observe(cv);
    d.addEventListener('visibilitychange', go);
    if (FINE) addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    go();
  }

  /* ---------- smooth wheel scrolling (Lenis-style: eases the real scroll position) ----------
     Only for mouse wheels and trackpads on public pages. Touch keeps native scrolling, and
     sticky elements, anchors and scroll-linked effects keep working because the native
     position is what moves. Opt out on any element with data-native-scroll. */
  function smoothWheel() {
    if (RM || !FINE || d.body.classList.contains('app') || d.body.classList.contains('admin') || html.hasAttribute('data-native-scroll')) return;
    let target = scrollY, cur = scrollY, raf = 0;
    const limit = () => Math.max(0, html.scrollHeight - innerHeight);
    const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
    const innerScroll = (el, dy) => {
      if (!(el instanceof Element)) return false;
      for (; el && el !== d.body && el !== html; el = el.parentElement) {
        if (el.matches('dialog, .dialog, .drawer, .modal, .mnav, [data-native-scroll]')) return true;
        if (el.scrollHeight > el.clientHeight + 1) {
          const oy = getComputedStyle(el).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
        }
      }
      return false;
    };
    const step = () => {
      cur += (target - cur) * 0.11;
      if (Math.abs(target - cur) < 0.4) cur = target;
      scrollTo({ top: cur, behavior: 'instant' });
      raf = cur === target ? 0 : requestAnimationFrame(step);
    };
    addEventListener('wheel', e => {
      if (e.ctrlKey || e.defaultPrevented || d.body.style.overflow === 'hidden' || d.querySelector('dialog[open]')) { stop(); return; }
      const dy = e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? innerHeight : 1);
      if (!dy || Math.abs(e.deltaX) > Math.abs(dy) || innerScroll(e.target, dy)) return;
      e.preventDefault();
      if (!raf) cur = target = scrollY;
      target = Math.max(0, Math.min(limit(), target + dy));
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: false });
    /* Keyboard, scrollbar drags and anchor jumps take over at once. */
    addEventListener('keydown', stop); addEventListener('pointerdown', stop); addEventListener('hashchange', stop);
  }

  /* ---------- scrubbed scenes: [data-scrub] gets --sp from 0 to 1 while it rises into view ----------
     data-start: where it starts, as a fraction of the viewport from the top (default 1 = the bottom edge).
     data-scrub: how far it travels to finish, as a fraction of the viewport (default .6).
     CSS turns --sp into transforms, so the scene plays forwards and backwards with the scroll. */
  const scrubs = [];
  let sraf = 0;
  function setupScrub() {
    if (RM) return;
    d.querySelectorAll('[data-scrub]').forEach(el => scrubs.push({ el, v: -1 }));
    scrubLoop();
  }
  function scrubLoop() {
    sraf = 0;
    const vh = innerHeight;
    let moving = false;
    scrubs.forEach(s => {
      const r = s.el.getBoundingClientRect();
      if (s.v >= 0 && (r.bottom < -vh * 0.5 || r.top > vh * 1.5)) return;
      const start = vh * (parseFloat(s.el.dataset.start) || 1), len = vh * (parseFloat(s.el.dataset.scrub) || 0.6);
      const t = Math.max(0, Math.min(1, (start - r.top) / len));
      s.v = s.v < 0 ? t : s.v + (t - s.v) * 0.2;
      if (Math.abs(t - s.v) < 0.0015) s.v = t; else moving = true;
      s.el.style.setProperty('--sp', s.v.toFixed(4));
    });
    if (moving) sraf = requestAnimationFrame(scrubLoop);
  }
  function kickScrub() { if (scrubs.length && !sraf) sraf = requestAnimationFrame(scrubLoop); }

  function init() {
    reveal();
    smoothWheel();
    setupScrub();
    setupScroll();
    countUps();
    setupTilt();
    d.querySelectorAll('canvas[data-globe]').forEach(globe);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll, { passive: true });
    frame();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
