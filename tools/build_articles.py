"""Build the Counsellore Insights article pages.

    python tools/build_articles.py

Reads _build/content/insights.json (list of guides) and _build/content/articles/<slug>.json
(each guide's body, converted from the Word documents by import_articles.py) and writes
articles/<slug>.html for each guide, plus articles/post.html, which shows posts written in
the admin portal. Run it again after changing any guide's content.
"""
import html
import json
import os
import re
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), 'website')
CONTENT = os.path.join(HERE, 'content')
SITE = 'https://counsellore.com'

WA_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>'
IN_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/></svg>'
LINK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>'


def head(title, desc, extra='', search=''):
    search = search or ('A Counsellore Insights guide: ' + desc + ' Long-form article with contents, share buttons and a link to book a verified expert.')
    return f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="claude:search" content="{html.escape(search)}">
<meta name="description" content="{html.escape(desc)}">
{extra}<link rel="icon" href="../assets/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/site.css">
<link rel="stylesheet" href="../assets/engine.css">
<link rel="stylesheet" href="../assets/article.css">
</head>
<body data-page="insights">
<a class="sr-only" href="#prose">Skip to article</a>
<div class="progress" id="prog" aria-hidden="true"></div>
<div id="site-header"></div>
'''


def shell(cat, title, dek, by, initials, role, meta_line, cover, body, cta_role_label):
    return f'''
<main id="main">
<header class="ah">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="../index.html">Home</a><span aria-hidden="true">/</span><a href="../insights.html">Insights</a><span aria-hidden="true">/</span><span id="crumb">{cat}</span></nav>
    <div class="cat"><span class="chip" id="cat">{cat}</span></div>
    <h1 id="title">{title}</h1>
    <p class="dek" id="dek">{dek}</p>
    <div class="byline">
      <div class="av {'cs' if role == 'cs' else 'ca'}" id="av" aria-hidden="true">{initials}</div>
      <div><b id="by">{by}</b><span id="meta">{meta_line}</span></div>
      <div class="share" aria-label="Share this guide">
        <a href="#" data-share="whatsapp" target="_blank" rel="noopener" aria-label="Share on WhatsApp">{WA_SVG}</a>
        <a href="#" data-share="linkedin" target="_blank" rel="noopener" aria-label="Share on LinkedIn">{IN_SVG}</a>
        <button type="button" data-share="copy" aria-label="Copy link">{LINK_SVG}</button>
      </div>
    </div>
  </div>
</header>

<div class="hero-img"><img id="cover" src="{cover}" alt="" width="1200" height="675"></div>

<div class="layout" data-role="{role}">
  <article class="prose" id="prose">
{body}
    <aside class="end-cta" aria-labelledby="end-h">
      <h2 id="end-h">Have a question about your own situation?</h2>
      <p>Talk to {cta_role_label} for <span data-fee>₹590</span>. Pick a time that suits you and they call you.</p>
      <div class="btns"><a class="btn btn-white" data-book-role href="../experts.html?role={role}">Book {cta_role_label}</a><a class="btn btn-ghost" style="color:#fff;border-color:rgba(255,255,255,.3)" data-wa-ask href="#" target="_blank" rel="noopener">Ask on WhatsApp</a></div>
    </aside>
  </article>

  <aside class="side">
    <nav class="toc" id="toc" aria-label="In this guide"><b>In this guide</b></nav>
    <div class="ask">
      <div class="row" id="askavs"></div>
      <b id="ask-h">Talk to {cta_role_label}</b>
      <p>Verified and available this week. <span data-fee>₹590</span> per call.</p>
      <a href="../experts.html?role={role}" class="btn btn-primary btn-block" id="ask-a">Book {cta_role_label}</a>
    </div>
  </aside>
</div>

<section class="s">
  <div class="wrap">
    <div class="s-head"><div><span class="eyebrow">Keep reading</span><h2>More from Insights</h2></div><a href="../insights.html" class="btn btn-ghost">All articles</a></div>
    <div class="grid-3" id="more"></div>
  </div>
</section>
</main>
'''


FOOT = '''
<div id="site-footer"></div>
<script src="../assets/core.js"></script>
<script src="../assets/data.js"></script>
<script src="../assets/site.js"></script>
<script src="../assets/motion.js"></script>
<script src="../assets/markdown.js"></script>
<script src="../assets/pages/article.js"></script>
</body>
</html>
'''


def article_body(blocks):
    out, used = [], set()
    for i, b in enumerate(blocks):
        t = b['t']
        if t in ('h2', 'h3'):
            base = re.sub(r'[^a-z0-9]+', '-', re.sub('<[^>]+>', '', html.unescape(b['text'])).lower()).strip('-')[:60] or 'section'
            sid, n = base, 2
            while sid in used:
                sid, n = f'{base}-{n}', n + 1
            used.add(sid)
            out.append(f'    <{t} id="{sid}">{b["text"]}</{t}>')
        elif t == 'p':
            cls = ' class="lede"' if i == 0 else ''
            out.append(f'    <p{cls}>{b["text"]}</p>')
        elif t == 'key':
            out.append(f'    <div class="answer"><b>The short answer</b><p>{b["text"]}</p></div>')
        elif t == 'callout':
            out.append(f'    <div class="callout">{b["text"]}</div>')
        elif t == 'disclaimer':
            out.append(f'    <p class="disclaimer">{b["text"]}</p>')
        elif t in ('ul', 'ol'):
            out.append(f'    <{t}>' + ''.join(f'<li>{x}</li>' for x in b['items']) + f'</{t}>')
        elif t == 'table':
            rows = b['rows']
            hr = ''.join(f'<th scope="col">{c}</th>' for c in rows[0])
            br = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows[1:])
            out.append(f'    <div class="table-scroll"><table><thead><tr>{hr}</tr></thead><tbody>{br}</tbody></table></div>')
    return '\n'.join(out)


def role_of(meta):
    return 'cs' if meta['by'].startswith('CS') else ('lawyer' if meta['cat'] == 'Legal' else 'ca')


ROLE_LABEL = {'ca': 'a CA', 'cs': 'a Company Secretary', 'lawyer': 'a lawyer'}


def initials(name):
    words = re.sub(r'^(CA|CS|Adv\.?)\s+', '', name).split()
    return (words[0][0] + (words[-1][0] if len(words) > 1 else '')).upper()


def build_article(meta):
    data = json.load(open(os.path.join(CONTENT, 'articles', meta['slug'] + '.json'), encoding='utf-8'))
    role = role_of(meta)
    d = date.fromisoformat(meta['date'])
    pretty = f'{d.day} {d.strftime("%B %Y")}'
    jsonld = json.dumps({'@context': 'https://schema.org', '@type': 'Article', 'headline': meta['t'], 'description': meta['x'],
                         'datePublished': meta['date'], 'author': {'@type': 'Person', 'name': meta['by']},
                         'publisher': {'@type': 'Organization', 'name': 'Counsellore'},
                         'image': f'{SITE}/assets/insights/{meta["slug"]}.jpg', 'mainEntityOfPage': f'{SITE}/articles/{meta["slug"]}.html'},
                        ensure_ascii=False)
    extra = (f'<link rel="canonical" href="{SITE}/articles/{meta["slug"]}.html">\n'
             f'<meta property="og:type" content="article">\n<meta property="og:title" content="{html.escape(meta["t"])}">\n'
             f'<meta property="og:description" content="{html.escape(meta["x"])}">\n<meta property="og:image" content="{SITE}/assets/insights/{meta["slug"]}.jpg">\n'
             f'<script type="application/ld+json">{jsonld}</script>\n')
    page = head(meta['t'] + ' | Counsellore Insights', meta['x'], extra)
    page = page.replace('<body data-page="insights">', f'<body data-page="insights" data-slug="{meta["slug"]}">')
    page += shell(html.escape(meta['cat']), html.escape(meta['t']), html.escape(meta['x']), html.escape(meta['by']), initials(meta['by']), role,
                  f'{pretty} · {meta["min"]} min read', f'../assets/insights/{meta["slug"]}.jpg', article_body(data['blocks']), ROLE_LABEL[role])
    page += FOOT.format(extra='')
    with open(os.path.join(ROOT, 'articles', meta['slug'] + '.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)


def build_post_page():
    """Template for posts written in the admin portal: article.js fills it in from ?id=."""
    page = head('Insights | Counsellore', 'Guides from Counsellore\'s verified CAs, Company Secretaries and lawyers.', '<meta name="robots" content="noindex">\n', 'Counsellore Insights article page that shows posts written in the admin portal: title, author, cover, formatted text and a link to book an expert. A blog post template.')
    page = page.replace('<body data-page="insights">', '<body data-page="insights" data-post="cms">')
    page += shell('Insights', 'Loading…', '', '', '', 'ca', '', '../assets/insights/default.jpg',
                  '    <p class="muted">Loading the article…</p>', ROLE_LABEL['ca'])
    page += FOOT.format(extra='<script src="../assets/markdown.js"></script>\n')
    with open(os.path.join(ROOT, 'articles', 'post.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(page)


def main():
    os.makedirs(os.path.join(ROOT, 'articles'), exist_ok=True)
    insights = json.load(open(os.path.join(CONTENT, 'insights.json'), encoding='utf-8'))
    for meta in insights:
        build_article(meta)
    build_post_page()
    print(f'Built {len(insights)} articles and articles/post.html')


if __name__ == '__main__':
    main()
