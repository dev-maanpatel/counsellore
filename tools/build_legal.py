"""Builds terms.html, privacy.html and refund.html from the live policy text
(extracted from the site's PHP into _build/content/*.txt). Text is kept as published;
unfilled [placeholders] from the live policies are highlighted so they can be completed."""
import os, re, html
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(os.path.dirname(HERE), 'website')
SRC = os.path.join(HERE, 'content')

PAGES = [('terms', 'terms.html', 'Terms of use', 'The rules for using Counsellore, for clients and professionals.'),
         ('privacy', 'privacy.html', 'Privacy policy', 'What we collect, why, and the rights you have over your data.'),
         ('refund', 'refund.html', 'Refund policy', 'When a consultation can be refunded, and how to ask.')]

def esc(t):
    t = html.escape(t)
    t = re.sub(r'\[([^\]]+)\]', r'<span class="ph">[\1]</span>', t)
    t = re.sub(r'(support@counsellore\.com)', r'<a href="mailto:\1">\1</a>', t)
    return t

def convert(txt):
    lines, cur = [], None
    for raw in txt.splitlines():
        if raw.startswith(' ') and lines and not raw.strip().startswith(('Effective', 'Last', 'Email', 'Phone')):
            lines[-1] += ' ' + raw.strip()
        else:
            lines.append(raw.strip())
    meta, body, toc, ul = [], [], [], False
    for l in lines:
        if not l or l.startswith('##h1'):
            continue
        if l.startswith(('Effective Date', 'Last Updated')):
            meta.append(esc(l)); continue
        if l.startswith('- '):
            if not ul: body.append('<ul>'); ul = True
            body.append(f'<li>{esc(l[2:])}</li>'); continue
        if ul: body.append('</ul>'); ul = False
        if l.startswith('##h2 '):
            t = l[5:]; sid = re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')
            toc.append((sid, re.sub(r'^\d+\.\s*', '', t)))
            body.append(f'<h2 id="{sid}">{esc(t)}</h2>')
        elif l.startswith('##h3 '):
            body.append(f'<h3>{esc(l[5:])}</h3>')
        else:
            body.append(f'<p>{esc(l)}</p>')
    if ul: body.append('</ul>')
    return meta, '\n'.join(body), toc

TPL = open(os.path.join(HERE, 'legal_template.html'), encoding='utf8').read()
for key, fn, title, sub in PAGES:
    meta, body, toc = convert(open(os.path.join(SRC, key + '.txt'), encoding='utf8').read())
    tabs = ''.join(f'<a href="{f}"{" class=\"on\"" if f == fn else ""}>{t}</a>' for _, f, t, _ in PAGES)
    toc_html = ''.join(f'<a href="#{i}">{t}</a>' for i, t in toc)
    out = (TPL.replace('{{title}}', title).replace('{{sub}}', sub).replace('{{tabs}}', tabs)
              .replace('{{meta}}', ' · '.join(meta)).replace('{{toc}}', toc_html).replace('{{body}}', body))
    open(os.path.join(ROOT, fn), 'w', encoding='utf8').write(out)
    print('wrote', fn, len(toc), 'sections')
