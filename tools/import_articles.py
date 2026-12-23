"""Import the published Insights articles from their Word files into _src/content/articles/<slug>.json.

Run once (and again whenever an article is edited):
    python _src/import_articles.py "E:\\Business\\Counsellore\\Counsellore Insights"

Each JSON holds a list of blocks: {"t": "h2"|"h3"|"p"|"ul"|"ol", "text"|"items": ...}
with inline bold kept as <strong>. Front-matter lines (series label, read time, author) and the
closing promo lines are dropped because the page template provides them."""
import html
import json
import os
import re
import sys
import zipfile

SOURCES = {
    'income-tax-notice': r'Income tax notice guide\counsellore-income-tax-notice-guide.docx',
    'pm-kusum': r'Government schemes in india\PM Kusum\PM-KUSUM Scheme 2026 Solar Subsidy for Farmers Explained.docx',
    'strike-off': r'Voluntary strike off of a company\Voluntary Strike.docx',
    'pmegp': r'Government schemes in india\PMEGP\PMEGP Scheme 2026.docx',
    'company-secretary': r'Does Your Company Need a Company Secretary\Does Your Company Need a Company Secretary.docx',
    'viksit-gujarat': r'Government schemes in india\Viksit Gujarat Industrial Policy\Viksit Gujarat Industrial Policy 2026.docx',
    'cheque-bounce': r'Published\Cheque Bounce in India What Happens Next, the Exact Timelines, and Your Options\Cheque Bounce in India.docx',
    'govt-contracts': r'Published\How to Bid for Government Contracts in India A Complete Guide for MSMEs\Text.docx',
    'money-matters-3': r'Published\Money matters not taught in school\Money Matters part 3.docx',
    'ai-vs-human': r'Published\AI vs human exoert\AI vs Human Expert.docx',
    'money-matters-2': r'Published\Money matters not taught in school\Money matters part 2.docx',
    'money-matters-1': r'Published\Money matters not taught in school\Money Matters part 1.docx',
    'business-structure': r'Published\Business structure\Choosing the Right Business Structure in India.docx',
    'gst-registration': r'Published\GST registration in India\Finalised.docx',
    'legal-notice': r'Published\Got a legal notice in India\Finalised.docx',
    'freelancer-tax': r'Published\Freelancers tax guide\Freelancer Tax Guide.docx',
    'consult-ca-online': r'Published\How to consult a CA online\Finalised.docx',
    'tax-regime': r'Published\New vs old tax regime\Finalised.docx',
}

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
SKIP = re.compile(r'^(counsellore insights|counsellore\.com|www\.counsellore\.com|read time|author:|reviewed by|by ca |by cs |last updated|published:|category:)', re.I)
PROMO_END = re.compile(r'^(counsellore connects|disclaimer)', re.I)


def runs_text(p):
    """Paragraph text with bold runs wrapped in <strong>."""
    out = []
    for r in p.iter(W + 'r'):
        t = ''.join(x.text or '' for x in r.iter(W + 't'))
        if not t:
            continue
        rpr = r.find(W + 'rPr')
        bold = rpr is not None and rpr.find(W + 'b') is not None and rpr.find(W + 'b').get(W + 'val') not in ('0', 'false')
        t = html.escape(t)
        out.append('<strong>' + t + '</strong>' if bold and t.strip() else t)
    s = ''.join(out)
    s = s.replace('</strong><strong>', '')
    s = re.sub(r'\s+', ' ', s).strip()
    s = s.replace(' -- ', ' – ').replace('--', '–')
    return s


def convert(path):
    import xml.etree.ElementTree as ET
    root = ET.fromstring(zipfile.ZipFile(path).read('word/document.xml'))
    body = root.find(W + 'body')
    blocks, title = [], None
    for el in body:
        if el.tag == W + 'tbl':
            rows = []
            for tr in el.iter(W + 'tr'):
                cells = [' '.join(runs_text(p) for p in tc.iter(W + 'p')).strip() for tc in tr.iter(W + 'tc')]
                rows.append(cells)
            if rows:
                blocks.append({'t': 'table', 'rows': rows})
            continue
        if el.tag != W + 'p':
            continue
        style = el.find(W + 'pPr/' + W + 'pStyle')
        style = style.get(W + 'val') if style is not None else ''
        numbered = el.find(W + 'pPr/' + W + 'numPr') is not None
        text = runs_text(el)
        plain = re.sub('<[^>]+>', '', html.unescape(text)).strip()
        if not plain:
            continue
        if PROMO_END.match(plain):
            break
        if SKIP.match(plain) or '|' in plain and re.search(r'read time|author', plain, re.I):
            continue
        low = style.lower()
        if low in ('heading1', 'title') and title is None:
            title = plain
            continue
        if low in ('heading1', 'heading2'):
            blocks.append({'t': 'h2', 'text': re.sub('</?strong>', '', text)})
        elif low.startswith('heading'):
            blocks.append({'t': 'h3', 'text': re.sub('</?strong>', '', text)})
        elif low == 'listparagraph' or numbered:
            kind = 'ol' if re.match(r'^(step\s*)?\d+[.):]', plain, re.I) else 'ul'
            if blocks and blocks[-1]['t'] in ('ul', 'ol'):
                blocks[-1]['items'].append(text)
            else:
                blocks.append({'t': kind, 'items': [text]})
        else:
            # A short paragraph that is entirely bold reads as a sub-heading.
            if text.startswith('<strong>') and text.endswith('</strong>') and text.count('<strong>') == 1 and len(plain) < 90 and not plain.endswith('.'):
                blocks.append({'t': 'h3', 'text': plain})
            else:
                blocks.append({'t': 'p', 'text': text})
    return title, tidy(blocks)


def _plain(b):
    return re.sub('<[^>]+>', '', html.unescape(b.get('text', ''))).strip()


def tidy(blocks):
    """Drop the repeated title and the author's own promo lines; mark key answers and the disclaimer."""
    out = []
    for i, b in enumerate(blocks):
        p = _plain(b)
        if i == 0 and b['t'] in ('h2', 'h3', 'p') and (b['t'] != 'p' or b['text'].startswith('<strong>')):
            continue  # the article title, repeated as its first line
        if b['t'] == 'p' and ('👉' in p or (re.search(r'\bbook\b', p, re.I) and 'counsellore' in p.lower() and re.match(r'^<strong>[^<]+\?', b['text']))):
            continue  # author's closing call-to-action; the page template adds its own
        if b['t'] == 'p' and re.match(r'^(direct answer|quick answer|short answer)\s*:', p, re.I):
            b = {'t': 'key', 'text': re.sub(r'^<strong>[^<]*</strong>\s*', '', b['text'])}
        elif b['t'] == 'p' and re.match(r'^(key takeaway|key benefit|important|note|pro tip|tip)\s*:', p, re.I):
            b = {'t': 'callout', 'text': b['text']}
        elif b['t'] == 'p' and re.match(r'^(this article is for informational|disclaimer)', p, re.I):
            b = {'t': 'disclaimer', 'text': b['text']}
        out.append(b)
    if not any(b['t'] == 'h2' for b in out):
        for b in out:
            if b['t'] == 'h3':
                b['t'] = 'h2'
    return out


def main():
    src_root = sys.argv[1] if len(sys.argv) > 1 else r'E:\Business\Counsellore\Counsellore Insights'
    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'content', 'articles')
    os.makedirs(out_dir, exist_ok=True)
    for slug, rel in SOURCES.items():
        title, blocks = convert(os.path.join(src_root, rel))
        with open(os.path.join(out_dir, slug + '.json'), 'w', encoding='utf-8') as f:
            json.dump({'source': rel, 'docTitle': title, 'blocks': blocks}, f, ensure_ascii=False, indent=1)
        kinds = {}
        for b in blocks:
            kinds[b['t']] = kinds.get(b['t'], 0) + 1
        print(f'{slug:20s} {len(blocks):3d} blocks {kinds}')


if __name__ == '__main__':
    main()
