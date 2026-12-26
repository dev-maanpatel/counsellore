/* Insights article pages.
   - articles/<slug>.html: a built guide. Admin edits (title, summary, category, author, cover, status,
     replacement text) from the admin portal are applied on top.
   - articles/post.html?id=<id>: a post written in the admin portal, rendered from Markdown.
   Then: table of contents, reading progress, share links, "ask an expert" box and related posts.
   Requires core.js, data.js, site.js, markdown.js. */
(async function (CL) {
  'use strict';
  const $ = id => document.getElementById(id);
  const body = document.body;
  const isCms = body.dataset.post === 'cms';
  const id = isCms ? CL.qs('id') : body.dataset.slug;
  const asAdmin = CL.qs('preview') === '1' && CL.store.get('adminSession', null);
  const post = CL.allPosts().find(p => p.id === id);
  const fmt = iso => CL.fmtDate(CL.parseYmd(iso), { day: 'numeric', month: 'long', year: 'numeric' });
  const roleOf = p => p.role || (/^CS\b/.test(p.by) ? 'cs' : (p.cat === 'Legal' ? 'lawyer' : 'ca'));
  const LABEL = { ca: 'a CA', cs: 'a Company Secretary', lawyer: 'a lawyer' };

  function notFound() {
    document.title = 'Article not available | Counsellore';
    $('main').innerHTML = '<div class="not-found"><h1 style="font-size:34px;margin-bottom:12px">This article is not available</h1><p class="muted" style="margin-bottom:24px">It may have been moved or taken down. Browse the latest guides instead.</p><a class="btn btn-primary" href="' + CL.url('insights.html') + '">Go to Insights</a></div>';
  }
  if (!post || (post.status !== 'published' && !asAdmin)) { notFound(); return; }

  /* Header: always from data, so admin edits show on built guides too. */
  const role = roleOf(post);
  document.title = post.t + ' | Counsellore Insights';
  $('crumb').textContent = $('cat').textContent = post.cat;
  $('title').textContent = post.t;
  $('dek').textContent = post.x;
  $('by').textContent = post.by;
  $('av').textContent = CL.initials(post.by);
  $('av').className = 'av ' + (role === 'cs' ? 'cs' : 'ca');
  $('meta').textContent = fmt(post.iso) + ' · ' + (post.min || 1) + ' min read';
  $('cover').src = CL.coverUrl(post);
  const desc = document.querySelector('meta[name="description"]'); if (desc) desc.content = post.x;
  if (asAdmin && post.status !== 'published') {
    $('main').insertAdjacentHTML('afterbegin', '<div role="status" style="background:var(--gold-50);color:var(--gold-ink);padding:12px 20px;text-align:center;font-size:14px;font-weight:600">Preview: this post is not published, so visitors cannot see it.</div>');
  }

  /* Body: Markdown for portal posts, and for built guides whose text was replaced in the portal. */
  let text = '';
  if ((post.hasBody || post.body) && CL.md) {
    try { text = post.body || (await CL.api('GET', '/posts/' + encodeURIComponent(post.id))).body; }
    catch (e) { if (isCms) { notFound(); return; } }
  }
  if (text) {
    $('prose').querySelectorAll(':scope > :not(.end-cta)').forEach(n => n.remove());
    $('prose').insertAdjacentHTML('afterbegin', CL.md(text));
    const first = $('prose').querySelector('p'); if (first) first.classList.add('lede');
  }

  /* Calls to action match the expert type for the topic. */
  const book = CL.url('experts.html') + '?role=' + role;
  document.querySelectorAll('#ask-a,[data-book-role]').forEach(a => { a.href = book; a.textContent = 'Book ' + LABEL[role]; });
  $('ask-h').textContent = 'Talk to ' + LABEL[role];
  $('end-h').nextElementSibling.innerHTML = 'Talk to ' + LABEL[role] + ' for ' + CL.money(CL.FEE) + '. Pick a time that suits you and they call you.';
  const wa = document.querySelector('[data-wa-ask]');
  if (wa) wa.href = CL.wa('Hi Counsellore, I read your guide "' + post.t + '" and have a question.');
  $('askavs').innerHTML = CL.EXPERTS.filter(e => e.r === role).slice(0, 4).map(e => CL.avatar(e)).join('');

  /* Related posts: same category first. */
  $('more').innerHTML = CL.INSIGHTS.filter(p => p.id !== post.id)
    .sort((a, b) => (b.cat === post.cat) - (a.cat === post.cat)).slice(0, 3).map(window.postCard).join('');

  /* Share */
  const url = location.href.split('#')[0].replace(/[?&]preview=1/, '');
  document.querySelectorAll('[data-share]').forEach(el => {
    const kind = el.dataset.share;
    if (kind === 'whatsapp') el.href = 'https://wa.me/?text=' + encodeURIComponent(post.t + ' ' + url);
    if (kind === 'linkedin') el.href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
    if (kind === 'copy') el.addEventListener('click', () => CL.copy(url).then(() => CL.toast('Link copied')));
  });

  /* Table of contents and reading progress */
  const hs = Array.from(document.querySelectorAll('.prose h2[id]:not(#end-h)'));
  const toc = $('toc');
  if (hs.length > 1) hs.forEach(h => { const a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent; toc.appendChild(a); });
  else toc.remove();
  if (hs.length > 1 && 'IntersectionObserver' in window) {
    const links = Array.from(toc.querySelectorAll('a'));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-15% 0px -75% 0px' });
    hs.forEach(h => io.observe(h));
  }
  const prog = $('prog'), art = $('prose');
  addEventListener('scroll', () => {
    const r = art.getBoundingClientRect();
    prog.style.width = Math.min(100, Math.max(0, -r.top / (r.height - innerHeight) * 100)) + '%';
  }, { passive: true });
})(window.CL);
