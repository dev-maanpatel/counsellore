"""Check that every local href/src in the site points at a file that exists.

    python tools/check_links.py

Covers the pages in the root, articles/ and admin/, and the scripts in assets/ (including
assets/pages/ and assets/admin/). Links in HTML resolve from the page's own folder. Links built in
scripts with the site root (${R}, CL.url(...)) resolve from the site root. Also checks that every
guide in data.js has its cover image and its built article page.
"""
import glob
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'website')
bad, seen = [], 0


def check(origin, base_dir, url):
    global seen
    if url.startswith(('http', 'mailto:', 'tel:', '#', 'data:', 'javascript:')):
        return
    path = url.split('#')[0].split('?')[0]
    if not path:
        return
    seen += 1
    if not os.path.exists(os.path.normpath(os.path.join(base_dir, path))):
        bad.append((os.path.relpath(origin, ROOT), url))


pages = glob.glob(os.path.join(ROOT, '*.html')) + glob.glob(os.path.join(ROOT, 'articles', '*.html')) + glob.glob(os.path.join(ROOT, 'admin', '*.html'))
for f in pages:
    s = open(f, encoding='utf8').read()
    for m in re.finditer(r'''(?:href|src)=["']([^"'$]+)["']''', s):
        check(f, os.path.dirname(f), m.group(1))

scripts = glob.glob(os.path.join(ROOT, 'assets', '*.js')) + glob.glob(os.path.join(ROOT, 'assets', '*', '*.js'))
for f in scripts:
    s = open(f, encoding='utf8').read()
    for m in re.finditer(r'''\$\{R\}([^"'`$]+)''', s):            # site.js: `${R}page.html`
        check(f, ROOT, m.group(1))
    for m in re.finditer(r'''CL\.url\(['"]([^'"]+)['"]\)''', s):  # CL.url('page.html')
        check(f, ROOT, m.group(1))
    if os.path.basename(os.path.dirname(f)) == 'admin':              # admin scripts run in admin/index.html
        for m in re.finditer(r'''href=["']\.\./([^"'$]+)["']''', s):
            check(f, os.path.join(ROOT, 'admin'), '../' + m.group(1))

d = open(os.path.join(ROOT, 'assets', 'data.js'), encoding='utf8').read()
for slug in re.findall(r"\[\s*'([a-z0-9-]+)',\s*'(?:Income Tax|GST|Company Law|Legal|Business|Finance)'", d):
    for p in ('assets/insights/' + slug + '.jpg', 'articles/' + slug + '.html'):
        seen += 1
        if not os.path.exists(os.path.join(ROOT, p)):
            bad.append(('data.js', p))
for page in re.findall(r"page: '([^']+)'", d):
    seen += 1
    if not os.path.exists(os.path.join(ROOT, page)):
        bad.append(('data.js', page))

print(f'{len(pages)} pages, {len(scripts)} scripts, {seen} references checked')
for b in bad:
    print('MISSING', *b)
print('OK' if not bad else f'{len(bad)} missing')
