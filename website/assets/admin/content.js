/* Admin portal: Insights (blog), Services catalogue, Inbox (messages, waitlists, subscribers).
   Requires admin.js and markdown.js. */
(function (CL) {
  'use strict';
  const A = CL.Admin;
  const $ = id => document.getElementById(id);
  const save = (key, value) => { if (!CL.store.set(key, value)) { CL.toast('Could not save: browser storage is full. Use a smaller cover image.', 'error'); return false; } return true; };

  /* ================= Insights ================= */
  const inf = { q: '', status: 'all' };
  const STATUS = { published: '<span class="tag tag--teal">Published</span>', draft: '<span class="tag tag--gold">Draft</span>', unpublished: '<span class="tag">Hidden</span>' };
  const LABEL = { ca: 'Chartered Accountant', cs: 'Company Secretary', lawyer: 'Lawyer' };
  const previewUrl = p => (p.base ? '../articles/' + p.slug + '.html' : '../articles/post.html?id=' + encodeURIComponent(p.id)) + (p.base ? '?' : '&') + 'preview=1';

  A.view('insights', (el, arg) => {
    if (arg) { editor(el, arg); return; }
    const all = CL.allPosts();
    el.innerHTML = A.head('insights', 'Insights', 'Write, edit and publish guides on Counsellore Insights. Changes show on the website straight away.',
      '<a class="btn btn-ghost" href="../insights.html" target="_blank" rel="noopener">Open Insights</a><a class="btn btn-primary" href="#insights/new">Write a post</a>') +
      '<div class="toolbar">' + A.search('in-q', 'Search posts', inf.q) +
      A.select('in-status', 'Status', [['all', 'All posts'], ['published', 'Published'], ['draft', 'Drafts'], ['unpublished', 'Hidden']], inf.status) +
      '<span class="count" id="in-n"></span></div><div id="in-list"></div>';
    const draw = () => {
      const rows = CL.allPosts().filter(p => (inf.status === 'all' || p.status === inf.status) && A.match(inf.q, p.t, p.x, p.cat, p.by));
      $('in-n').textContent = rows.length + ' of ' + all.length + ' posts';
      $('in-list').innerHTML = !rows.length ? A.empty('No posts match', 'Try a different search or filter.', '<a class="btn btn-primary" href="#insights/new">Write a post</a>')
        : '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Post</th><th scope="col">Category</th><th scope="col">Author</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
          rows.map(p => '<tr class="clickable" data-edit="' + CL.esc(p.id) + '"><td data-label="Post"><b>' + CL.esc(p.t) + '</b><span class="sub">' + (p.base ? 'Original guide' : 'Written in the portal') + (p.updatedAt ? ' · edited ' + A.ago(p.updatedAt) : '') + '</span></td>' +
            '<td data-label="Category">' + CL.esc(p.cat) + '</td><td data-label="Author">' + CL.esc(p.by) + '</td>' +
            '<td data-label="Date" class="nowrap">' + A.d(p.iso) + '</td><td data-label="Status">' + (STATUS[p.status] || '') + '</td>' +
            '<td class="acts"><a class="btn btn-ghost btn-sm" href="' + previewUrl(p) + '" target="_blank" rel="noopener">View</a><button type="button" class="btn btn-ghost btn-sm" data-edit="' + CL.esc(p.id) + '">Edit</button></td></tr>').join('') +
          '</tbody></table></div>';
    };
    $('in-q').addEventListener('input', e => { inf.q = e.target.value.trim(); draw(); });
    $('in-status').addEventListener('change', e => { inf.status = e.target.value; draw(); });
    $('in-list').addEventListener('click', e => { if (e.target.closest('a')) return; const t = e.target.closest('[data-edit]'); if (t) location.hash = 'insights/' + encodeURIComponent(t.dataset.edit); });
    draw();
  });

  /** Shrink an uploaded cover to at most 960px wide JPEG (about 60 to 120 KB), so it fits in storage and in one shared-database document. */
  const readCover = file => new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type)) { reject(new Error('Choose an image file (JPG, PNG or WebP)')); return; }
    if (file.size > 8 * 1024 * 1024) { reject(new Error('Choose an image under 8 MB')); return; }
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const w = Math.min(960, img.width), h = Math.round(img.height * w / img.width);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image could not be read')); };
    img.src = url;
  });

  function editor(el, id) {
    const isNew = id === 'new';
    const p = isNew ? { id: '', t: '', cat: CL.INSIGHT_CATS[0], by: '', role: 'ca', x: '', iso: CL.ymd(CL.today()), body: '', status: 'draft', base: false }
      : CL.allPosts().find(x => x.id === id);
    if (!p) { el.innerHTML = A.head('insights', 'Post not found') + A.empty('This post does not exist', 'It may have been deleted.', '<a class="btn btn-primary" href="#insights">Back to Insights</a>'); return; }
    let cover = p.cover || '';
    const role = p.role || (/^CS\b/.test(p.by) ? 'cs' : (p.cat === 'Legal' ? 'lawyer' : 'ca'));
    const authors = CL.EXPERTS_ALL.map(e => (e.r === 'lawyer' ? 'Adv. ' : CL.ROLE[e.r].short + ' ') + e.n);

    el.innerHTML = A.head('insights', isNew ? 'Write a post' : 'Edit post', '<a href="#insights">← All posts</a>' + (isNew ? '' : ' · ' + (STATUS[p.status] || '')),
      isNew ? '' : '<a class="btn btn-ghost" href="' + previewUrl(p) + '" target="_blank" rel="noopener">Preview on the site</a>') +
      '<form method="post" id="pe-form" class="editor" novalidate>' +
      '<div class="panel">' +
      '<div class="f"><label for="pe-t">Title</label><input class="input" id="pe-t" name="t" maxlength="120" value="' + CL.esc(p.t) + '" data-rules="required min" data-min="10" data-msg-required="Give the post a title" data-msg-min="Use a title of at least 10 characters"></div>' +
      '<div class="f"><label for="pe-x">Summary</label><textarea class="input" id="pe-x" name="x" rows="2" maxlength="220" data-rules="required" data-msg-required="Write a one or two sentence summary">' + CL.esc(p.x) + '</textarea><div class="hint">Shown on the Insights page, in search results and under the title.</div></div>' +
      '<div class="tabs-row" role="tablist" aria-label="Body"><button type="button" role="tab" aria-selected="true" data-pane="write">Write</button><button type="button" role="tab" aria-selected="false" data-pane="preview">Preview</button></div>' +
      '<div class="f" id="pane-write"><label for="pe-body">Article text</label><textarea class="input body" id="pe-body" name="body"' + (p.base ? '' : ' data-rules="required min" data-min="200" data-msg-required="Write the article" data-msg-min="Write at least 200 characters"') + ' placeholder="' + (p.base ? 'Leave empty to keep the original guide text.' : 'Start with an opening paragraph, then use ## for section headings.') + '">' + CL.esc(p.body || '') + '</textarea>' +
      '<div class="hint" id="pe-words"></div></div>' +
      '<div class="preview-pane" id="pane-preview" hidden></div>' +
      '</div>' +
      '<div>' +
      '<div class="panel"><h3 style="font-size:18px;margin-bottom:14px">Publishing</h3>' +
      '<div class="f"><label for="pe-cat">Category</label><select class="input" id="pe-cat" name="cat">' + CL.INSIGHT_CATS.map(c => '<option' + (c === p.cat ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
      '<div class="f"><label for="pe-by">Author</label><input class="input" id="pe-by" name="by" list="pe-authors" value="' + CL.esc(p.by) + '" data-rules="required" data-msg-required="Add the author, for example CA Karan Parmar"><datalist id="pe-authors">' + authors.map(a => '<option value="' + CL.esc(a) + '">').join('') + '</datalist></div>' +
      '<div class="f"><label for="pe-role">Readers are sent to book</label><select class="input" id="pe-role" name="role">' + Object.keys(LABEL).map(r => '<option value="' + r + '"' + (r === role ? ' selected' : '') + '>' + LABEL[r] + 's</option>').join('') + '</select></div>' +
      '<div class="f"><label for="pe-date">Publish date</label><input class="input" type="date" id="pe-date" name="iso" value="' + CL.esc(p.iso) + '" data-rules="required" data-msg-required="Choose a date"></div>' +
      '<div class="f"><span class="label" style="font-weight:600;font-size:13.5px;display:block;margin-bottom:6px">Cover image</span><img class="cover-prev" id="pe-cover-img" alt="" src="' + CL.esc(cover || CL.coverUrl(p)) + '">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn btn-ghost btn-sm" for="pe-cover">Upload image</label><input type="file" id="pe-cover" accept="image/*" class="sr-only">' + (cover ? '<button type="button" class="btn btn-link btn-sm" id="pe-cover-x">Remove</button>' : '') + '</div><div class="hint">16:9 works best, at least 1200 px wide.</div></div>' +
      '<div style="display:grid;gap:8px;margin-top:6px">' +
      '<button type="submit" class="btn btn-primary btn-block" data-act="publish">' + (p.status === 'published' ? 'Update post' : 'Publish') + '</button>' +
      (p.status !== 'published' && !p.base ? '<button type="submit" class="btn btn-ghost btn-block" data-act="draft">Save draft</button>' : '') +
      (p.status === 'published' ? '<button type="button" class="btn btn-ghost btn-block" id="pe-hide">Hide from the website</button>' : '') +
      (!isNew && !p.base ? '<button type="button" class="btn btn-link btn-block" id="pe-del" style="color:var(--red)">Delete post</button>' : '') +
      (p.base && (p.updatedAt) ? '<button type="button" class="btn btn-link btn-block" id="pe-reset">Undo all edits to this guide</button>' : '') +
      '</div></div>' +
      '<div class="panel"><h3 style="font-size:16px;margin-bottom:8px">Formatting</h3><p class="help"><code>## Heading</code> section heading<br><code>### Subheading</code><br><code>**bold**</code> and <code>*italic*</code><br><code>- item</code> bullet list, <code>1. item</code> numbered list<br><code>&gt; text</code> “The short answer” box<br><code>! text</code> highlighted note<br><code>[text](https://…)</code> link<br><code>| a | b |</code> table, first row is the header</p></div>' +
      '</div></form>';

    const f = $('pe-form'), body = $('pe-body');
    const words = () => { const n = body.value.split(/\s+/).filter(Boolean).length; $('pe-words').textContent = n ? n + ' words · about ' + CL.readMinutes(body.value) + ' min read' : (p.base ? 'Using the original guide text.' : ''); };
    body.addEventListener('input', words); words();
    el.querySelectorAll('[data-pane]').forEach(t => t.addEventListener('click', () => {
      const prev = t.dataset.pane === 'preview';
      el.querySelectorAll('[data-pane]').forEach(x => x.setAttribute('aria-selected', String(x === t)));
      $('pane-write').hidden = prev; $('pane-preview').hidden = !prev;
      if (prev) $('pane-preview').innerHTML = body.value.trim() ? CL.md(body.value) : '<p class="muted">' + (p.base ? 'The original guide text is used.' : 'Nothing written yet.') + '</p>';
    }));
    $('pe-cover').addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      readCover(file).then(data => { cover = data; $('pe-cover-img').src = data; CL.toast('Cover ready. Save the post to keep it.'); }).catch(err => CL.toast(err.message, 'error'));
    });
    const cx = $('pe-cover-x'); if (cx) cx.addEventListener('click', () => { cover = ''; $('pe-cover-img').src = p.base ? CL.url('assets/insights/' + p.slug + '.jpg') : CL.url('assets/insights/default.jpg'); cx.remove(); });

    /* Which button submitted. Pressing Enter in a field keeps a draft a draft. */
    const defaultAct = p.status === 'published' || p.base ? 'publish' : 'draft';
    let act = defaultAct;
    f.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => { act = b.dataset.act; setTimeout(() => { act = defaultAct; }, 0); }));
    CL.form(f, v => {
      const now = new Date().toISOString();
      const fields = { t: v.t.trim(), x: v.x.trim(), cat: v.cat, by: v.by.trim(), role: v.role, iso: v.iso, cover, body: v.body.trim(), min: v.body.trim() ? CL.readMinutes(v.body) : p.min, updatedAt: now, updatedBy: A.me.email };
      if (p.base) {
        const edits = CL.store.get('postEdits', {});
        edits[p.slug] = Object.assign({}, edits[p.slug], fields, { status: 'published' });
        if (!fields.cover) delete edits[p.slug].cover;
        if (!fields.body) { delete edits[p.slug].body; delete edits[p.slug].min; }
        if (!save('postEdits', edits)) return;
        A.log('Edited guide', fields.t); CL.toast('Guide updated'); A.refresh(); return;
      }
      const posts = CL.store.get('posts', []);
      const status = act === 'draft' ? 'draft' : 'published';
      if (isNew) {
        let slug = fields.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'post';
        const taken = CL.allPosts().map(x => x.slug);
        if (taken.includes(slug)) slug += '-' + Date.now().toString(36).slice(-4);
        const post = Object.assign({ id: CL.uid('P'), slug, createdAt: now, createdBy: A.me.email }, fields, { status });
        posts.push(post);
        if (!save('posts', posts)) return;
        A.log(status === 'draft' ? 'Saved draft' : 'Published post', fields.t);
        CL.toast(status === 'draft' ? 'Draft saved' : 'Published'); location.hash = 'insights/' + post.id; return;
      }
      const i = posts.findIndex(x => x.id === p.id);
      posts[i] = Object.assign({}, posts[i], fields, { status: act === 'draft' ? 'draft' : 'published' });
      if (!save('posts', posts)) return;
      A.log(act === 'draft' ? 'Saved draft' : (p.status === 'published' ? 'Updated post' : 'Published post'), fields.t);
      CL.toast(act === 'draft' ? 'Draft saved' : (p.status === 'published' ? 'Post updated' : 'Published')); A.refresh();
    });

    const setStatus = status => {
      if (p.base) { const edits = CL.store.get('postEdits', {}); edits[p.slug] = Object.assign({}, edits[p.slug], { status, updatedAt: new Date().toISOString() }); save('postEdits', edits); }
      else { const posts = CL.store.get('posts', []); const x = posts.find(y => y.id === p.id); x.status = status; x.updatedAt = new Date().toISOString(); save('posts', posts); }
    };
    const hide = $('pe-hide');
    if (hide) hide.addEventListener('click', () => A.confirm({
      title: 'Hide this post?', message: 'It comes off the Insights page and its link shows “not available”. You can publish it again at any time.', yes: 'Hide post',
      onYes: () => { setStatus('unpublished'); A.log('Hid post', p.t); CL.toast('Post hidden'); A.refresh(); }
    }));
    const del = $('pe-del');
    if (del) del.addEventListener('click', () => A.confirm({
      title: 'Delete this post?', message: '“' + CL.esc(p.t) + '” is deleted for good, and its link stops working. To take it down for now, hide it instead.', yes: 'Delete post', danger: true,
      onYes: () => { save('posts', CL.store.get('posts', []).filter(x => x.id !== p.id)); A.log('Deleted post', p.t); CL.toast('Post deleted'); location.hash = 'insights'; }
    }));
    const reset = $('pe-reset');
    if (reset) reset.addEventListener('click', () => A.confirm({
      title: 'Undo all edits?', message: 'The guide goes back to its original title, summary, cover and text, and is published.', yes: 'Undo edits',
      onYes: () => { const edits = CL.store.get('postEdits', {}); delete edits[p.slug]; save('postEdits', edits); A.log('Reset guide to original', p.slug); CL.toast('Guide reset'); A.refresh(); }
    }));
  }

  /* ================= Services ================= */
  A.view('services', el => {
    const all = CL.allServices(), edits = CL.store.get('serviceEdits', {});
    el.innerHTML = A.head('services', 'Services', 'The done-for-you services listed on the Services page. Clients ask for a quote on WhatsApp.',
      '<a class="btn btn-ghost" href="../services.html" target="_blank" rel="noopener">Open Services</a>') +
      '<div class="toolbar">' + A.search('sv-q', 'Search services') + '<span class="count">' + all.filter(s => !s.hidden).length + ' of ' + all.length + ' shown on the website</span></div><div id="sv-list"></div>';
    const draw = () => {
      const q = $('sv-q').value.trim();
      $('sv-list').innerHTML = CL.SERVICE_CATS.map(c => {
        const rows = CL.allServices().filter(s => s.cat === c.id && A.match(q, s.n, s.x));
        if (!rows.length) return '';
        return '<section class="svc-cat"><h2>' + CL.esc(c.label) + '</h2><div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Service</th><th scope="col">Timeline</th><th scope="col">Shown</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
          rows.map(s => '<tr class="svc-row' + (s.hidden ? ' is-hidden' : '') + '"><td data-label="Service"><b>' + CL.esc(s.n) + '</b>' + (s.popular ? ' <span class="tag tag--gold">Popular</span>' : '') + (edits[s.id] ? ' <span class="tag">Edited</span>' : '') + '<span class="sub clip">' + CL.esc(s.x) + '</span></td>' +
            '<td data-label="Timeline">' + CL.esc(s.time) + '</td>' +
            '<td data-label="Shown on the website"><label class="switch"><input type="checkbox" data-show="' + s.id + '"' + (s.hidden ? '' : ' checked') + ' aria-label="Show ' + CL.esc(s.n) + ' on the website"><span></span></label></td>' +
            '<td class="acts"><button type="button" class="btn btn-ghost btn-sm" data-svc="' + s.id + '">Edit</button></td></tr>').join('') + '</tbody></table></div></section>';
      }).join('') || A.empty('No services match', 'Try a different search.');
    };
    $('sv-q').addEventListener('input', draw);
    $('sv-list').addEventListener('change', e => {
      const t = e.target.closest('[data-show]'); if (!t) return;
      const ed = CL.store.get('serviceEdits', {}), s = CL.allServices().find(x => x.id === t.dataset.show);
      ed[s.id] = Object.assign({}, ed[s.id], { hidden: !t.checked });
      save('serviceEdits', ed); A.log(t.checked ? 'Showed service' : 'Hid service', s.n); CL.toast(t.checked ? 'Shown on the website' : 'Hidden from the website'); A.refresh();
    });
    $('sv-list').addEventListener('click', e => { const t = e.target.closest('[data-svc]'); if (t) editService(t.dataset.svc); });
    draw();
  });

  function editService(id) {
    const s = CL.allServices().find(x => x.id === id), ed = CL.store.get('serviceEdits', {});
    A.dialog({
      title: 'Edit service', sub: CL.esc(CL.SERVICE_CATS.find(c => c.id === s.cat).label),
      body: '<form method="post" id="sv-form"><div class="f"><label for="sv-n">Name</label><input class="input" id="sv-n" name="n" value="' + CL.esc(s.n) + '" maxlength="80" data-rules="required" data-msg-required="Give the service a name"></div>' +
        '<div class="f"><label for="sv-x">Description</label><textarea class="input" id="sv-x" name="x" rows="3" maxlength="240" data-rules="required" data-msg-required="Describe the service">' + CL.esc(s.x) + '</textarea></div>' +
        '<div class="f"><label for="sv-time">Timeline</label><input class="input" id="sv-time" name="time" value="' + CL.esc(s.time) + '" maxlength="60" data-rules="required" data-msg-required="Add a timeline, for example 7–10 working days"></div>' +
        '<label class="check" style="margin-bottom:10px"><input type="checkbox" name="popular"' + (s.popular ? ' checked' : '') + '> Mark as popular</label><br>' +
        '<label class="check"><input type="checkbox" name="hidden"' + (s.hidden ? ' checked' : '') + '> Hide from the website</label></form>',
      foot: (ed[id] ? '<button type="button" class="btn btn-link" id="sv-reset">Restore the original</button>' : '<span></span>') + '<div style="display:flex;gap:8px"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button type="button" class="btn btn-primary" id="sv-save">Save</button></div>',
      onMount: d => {
        const f = d.querySelector('#sv-form');
        CL.form(f, v => {
          const all = CL.store.get('serviceEdits', {});
          all[id] = { n: v.n.trim(), x: v.x.trim(), time: v.time.trim(), popular: !!v.popular, hidden: !!v.hidden };
          save('serviceEdits', all); A.log('Edited service', v.n.trim()); CL.toast('Service saved'); A.close(); A.refresh();
        });
        d.querySelector('#sv-save').addEventListener('click', () => f.requestSubmit());
        const r = d.querySelector('#sv-reset');
        if (r) r.addEventListener('click', () => { const all = CL.store.get('serviceEdits', {}); delete all[id]; save('serviceEdits', all); A.log('Restored service', s.n); CL.toast('Original restored'); A.close(); A.refresh(); });
      }
    });
  }

  /* ================= Inbox ================= */
  const ibf = { tab: 'messages', status: 'open', q: '' };
  A.view('inbox', (el, arg) => {
    if (['messages', 'waitlists', 'subscribers'].includes(arg)) ibf.tab = arg;
    const msgs = CL.store.get('messages', []), notify = CL.store.get('notify', []), subs = CL.store.get('subscribers', []);
    el.innerHTML = A.head('inbox', 'Inbox', 'Messages from the Contact page, people waiting for a fully booked expert, and newsletter subscribers.') +
      '<div class="tabs-row" role="tablist" aria-label="Inbox">' +
      [['messages', 'Messages', msgs.filter(m => m.status === 'new').length + ' new'], ['waitlists', 'Waitlists', notify.length], ['subscribers', 'Subscribers', subs.length]]
        .map(([k, l, n]) => '<button type="button" role="tab" aria-selected="' + (ibf.tab === k) + '" data-tab="' + k + '">' + l + '<span class="n">' + n + '</span></button>').join('') +
      '</div><div id="ib-body"></div>';
    el.querySelectorAll('[data-tab]').forEach(t => t.addEventListener('click', () => { location.hash = 'inbox/' + t.dataset.tab; }));
    ({ messages: drawMessages, waitlists: drawWaitlists, subscribers: drawSubscribers })[ibf.tab]($('ib-body'));
  });

  function drawMessages(box) {
    const all = CL.store.get('messages', []);
    box.innerHTML = '<div class="toolbar">' + A.search('ib-q', 'Search messages', ibf.q) +
      A.select('ib-status', 'Status', [['open', 'New and replied'], ['new', 'New'], ['replied', 'Replied'], ['archived', 'Archived'], ['all', 'All']], ibf.status) + '<span class="count" id="ib-n"></span></div><div id="ib-list"></div>';
    const draw = () => {
      const rows = all.filter(m => (ibf.status === 'all' || (ibf.status === 'open' ? m.status !== 'archived' : m.status === ibf.status)) && A.match(ibf.q, m.name, m.email, m.topic, m.message, m.ref)).sort((a, b) => b.at.localeCompare(a.at));
      $('ib-n').textContent = rows.length + (rows.length === 1 ? ' message' : ' messages');
      $('ib-list').innerHTML = !all.length ? A.empty('No messages yet', 'Messages sent from the Contact page arrive here.', '<a class="btn btn-ghost" href="../contact.html" target="_blank" rel="noopener">Open the Contact page</a>')
        : !rows.length ? A.empty('Nothing here', 'Try a different filter.')
        : '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">From</th><th scope="col">Topic</th><th scope="col">Message</th><th scope="col">Received</th><th scope="col">Status</th></tr></thead><tbody>' +
          rows.map(m => '<tr class="clickable" data-msg="' + m.ref + '"><td data-label="From"><b>' + CL.esc(m.name) + '</b><span class="sub">' + CL.esc(m.who) + '</span></td><td data-label="Topic">' + CL.esc(m.topic) + '</td>' +
            '<td data-label="Message"><div class="clip">' + CL.esc(m.message) + '</div></td><td data-label="Received" class="nowrap">' + A.ago(m.at) + '</td>' +
            '<td data-label="Status">' + ({ new: '<span class="tag tag--gold">New</span>', replied: '<span class="tag tag--teal">Replied</span>', archived: '<span class="tag">Archived</span>' })[m.status] + '</td></tr>').join('') +
          '</tbody></table></div>';
    };
    $('ib-q').addEventListener('input', e => { ibf.q = e.target.value.trim(); draw(); });
    $('ib-status').addEventListener('change', e => { ibf.status = e.target.value; draw(); });
    $('ib-list').addEventListener('click', e => { const t = e.target.closest('[data-msg]'); if (t) openMessage(t.dataset.msg); });
    draw();
  }

  function openMessage(ref) {
    const m = CL.store.get('messages', []).find(x => x.ref === ref);
    if (!m) return;
    const setStatus = status => { const all = CL.store.get('messages', []); all.find(x => x.ref === ref).status = status; save('messages', all); A.counts(); };
    const subject = 'Re: ' + m.topic + ' [' + m.ref + ']';
    A.dialog({
      title: CL.esc(m.topic), sub: 'From ' + CL.esc(m.name) + ' (' + CL.esc(m.who) + ') · ' + A.dt(m.at) + ' · ' + CL.esc(m.ref),
      body: '<div class="quote">' + CL.esc(m.message) + '</div><dl class="kv"><dt>Email</dt><dd><a href="mailto:' + CL.esc(m.email) + '">' + CL.esc(m.email) + '</a></dd>' + (m.phone ? '<dt>Phone</dt><dd><a href="tel:' + CL.esc(m.phone.replace(/\s/g, '')) + '">' + CL.esc(m.phone) + '</a></dd>' : '') + '</dl>',
      foot: '<div style="display:flex;gap:8px;flex-wrap:wrap">' + (m.status !== 'archived' ? '<button type="button" class="btn btn-ghost" id="mg-arch">Archive</button>' : '<button type="button" class="btn btn-ghost" id="mg-open">Move back to inbox</button>') +
        (m.status === 'new' ? '<button type="button" class="btn btn-ghost" id="mg-done">Mark replied</button>' : '') + '</div>' +
        '<a class="btn btn-primary" id="mg-reply" href="mailto:' + CL.esc(m.email) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent('Hi ' + m.name.split(' ')[0] + ',\n\n') + '">Reply by email</a>',
      onMount: d => {
        const on = (sel, fn) => { const x = d.querySelector(sel); if (x) x.addEventListener('click', fn); };
        on('#mg-reply', () => { if (m.status === 'new') { setStatus('replied'); A.log('Replied to message', m.ref); setTimeout(A.refresh, 300); } });
        on('#mg-done', () => { setStatus('replied'); A.log('Marked message replied', m.ref); A.close(); A.refresh(); });
        on('#mg-arch', () => { setStatus('archived'); A.log('Archived message', m.ref); A.close(); A.refresh(); });
        on('#mg-open', () => { setStatus('replied'); A.close(); A.refresh(); });
      }
    });
  }

  function drawWaitlists(box) {
    const list = CL.store.get('notify', []);
    if (!list.length) { box.innerHTML = A.empty('Nobody is waiting', 'When an expert is fully booked, clients can leave their number to hear when slots open. They appear here.'); return; }
    const by = {};
    list.forEach((n, i) => { (by[n.expertId] = by[n.expertId] || []).push(Object.assign({ i }, n)); });
    box.innerHTML = '<p class="muted" style="margin-bottom:16px">Open more slots for these experts, or message the clients when there is time free.</p>' +
      Object.keys(by).map(id => {
        const e = CL.expert(id), next = e ? CL.nextSlot(e) : null;
        return '<div class="box"><h2>' + CL.esc(e ? e.n : 'Removed expert') + ' <span class="muted" style="font-family:var(--sans);font-size:13.5px;font-weight:500">' + by[id].length + ' waiting · ' + (next ? 'next free ' + CL.relDay(next.date) + ', ' + CL.fmtTime(next.time) : 'still fully booked') + '</span></h2><ul class="mini">' +
          by[id].map(n => '<li><div class="grow"><b>' + CL.esc(n.phone) + '</b><span>Asked ' + A.ago(n.at) + '</span></div>' +
            '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/' + String(n.phone).replace(/\D/g, '').replace(/^(?!91)(\d{10})$/, '91$1') + '?text=' + encodeURIComponent('Hi, this is Counsellore. ' + (e ? e.n : 'The expert') + ' has new slots open. Book here: ' + CL.url('experts.html') + '?q=' + encodeURIComponent(e ? e.n : '')) + '">WhatsApp</a>' +
            '<button type="button" class="btn btn-link btn-sm" data-rm="' + n.i + '">Remove</button></li>').join('') + '</ul></div>';
      }).join('');
    box.addEventListener('click', e => {
      const t = e.target.closest('[data-rm]'); if (!t) return;
      const all = CL.store.get('notify', []); all.splice(Number(t.dataset.rm), 1); save('notify', all); A.log('Removed waitlist entry'); A.refresh();
    });
  }

  function drawSubscribers(box) {
    const subs = CL.store.get('subscribers', []);
    if (!subs.length) { box.innerHTML = A.empty('No subscribers yet', 'People who sign up for the newsletter on Insights appear here.'); return; }
    box.innerHTML = '<div class="toolbar">' + A.search('sb-q', 'Search subscribers') + '<button type="button" class="btn btn-ghost" id="sb-csv">Export CSV</button></div><div id="sb-list"></div>';
    const draw = () => {
      const q = $('sb-q').value.trim();
      const rows = subs.map((s, i) => Object.assign({ i }, s)).filter(s => A.match(q, s.email)).reverse();
      $('sb-list').innerHTML = '<div class="tbl-wrap"><table class="tbl tbl--stack"><thead><tr><th scope="col">Email</th><th scope="col">Signed up</th><th scope="col">From</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
        rows.map(s => '<tr><td data-label="Email">' + CL.esc(s.email) + '</td><td data-label="Signed up">' + A.dt(s.at) + '</td><td data-label="From">' + CL.esc(s.source || '') + '</td><td class="acts"><button type="button" class="btn btn-link btn-sm" data-unsub="' + s.i + '">Remove</button></td></tr>').join('') +
        '</tbody></table></div>';
    };
    $('sb-q').addEventListener('input', draw);
    $('sb-csv').addEventListener('click', () => { A.csv('counsellore-subscribers.csv', ['Email', 'Signed up', 'Source'], subs.map(s => [s.email, s.at, s.source])); A.log('Exported subscribers'); });
    $('sb-list').addEventListener('click', e => {
      const t = e.target.closest('[data-unsub]'); if (!t) return;
      const s = subs[Number(t.dataset.unsub)];
      A.confirm({ title: 'Remove ' + CL.esc(s.email) + '?', message: 'They stop getting the newsletter.', yes: 'Remove', danger: true,
        onYes: () => { const all = CL.store.get('subscribers', []).filter(x => x.email !== s.email); save('subscribers', all); A.log('Removed subscriber', s.email); A.refresh(); } });
    });
    draw();
  }
})(window.CL);
