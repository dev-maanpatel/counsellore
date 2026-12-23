"""Builds the three service pages (CA, CS, Lawyers) from one template.
Run:  python tools/build_services.py   (from the handoff folder)"""
import os, html
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'website')

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="claude:search" content="{desc} A professional service page with available experts, practice areas, common questions, done-for-you services and an FAQ.">
<meta name="description" content="{desc}">
<link rel="icon" href="assets/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/site.css">
<link rel="stylesheet" href="assets/engine.css">
<style>
.svc-hero{padding-bottom:44px}
.svc-hero .wrap{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr);gap:48px;align-items:center}
.svc-hero .ctas{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}
.avail{background:rgba(255,255,255,.9);backdrop-filter:blur(12px);border:1px solid var(--line);border-radius:28px;box-shadow:var(--shadow-lg);overflow:hidden;position:relative}
.avail::before{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;background:linear-gradient(160deg,rgba(8,111,101,.5),transparent 40%,transparent 70%,rgba(184,137,59,.4));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none}
.avail .top{padding:18px 22px;display:flex;justify-content:space-between;align-items:center;background:var(--grad-deep);color:#fff}
.avail .top b{font-family:var(--display);font-weight:600;font-size:19px}
.avail .top .chip{background:rgba(255,255,255,.14);color:#fff}
.avail .who{display:flex;gap:14px;align-items:center;padding:13px 22px;border:0;border-bottom:1px solid var(--line-2);background:none;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;transition:background .2s,padding .25s var(--ease)}
.avail button.who:hover{background:var(--teal-50);padding-left:28px}
.avail .who b{display:block;font-size:15px}.avail .who span{font-size:12.5px;color:var(--muted)}
.avail .who .nx{margin-left:auto;text-align:right;font-size:12px;color:var(--muted);white-space:nowrap}
.avail .who .nx strong{display:block;color:var(--teal);font-size:13.5px}
.avail .bot{padding:16px 22px;display:flex;justify-content:space-between;align-items:center;background:var(--paper)}
.avail .bot .p{font-family:var(--display);font-weight:700;font-size:28px;line-height:1;letter-spacing:-.03em}.avail .bot .p small{display:block;font-family:var(--sans);font-weight:400;font-size:12px;color:var(--muted);margin-top:4px;letter-spacing:0}
.area{padding:26px}
.area h3{font-size:21px;margin-bottom:6px}
.area>p{font-size:14.5px;color:var(--muted);margin-bottom:14px}
.area ul{list-style:none;display:grid;gap:8px;font-size:14.5px;color:var(--ink-2)}
.area li{display:flex;gap:10px}.area li::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:var(--teal);margin-top:9px;box-shadow:0 0 0 3px var(--teal-50)}
.area .num{font-family:var(--display);font-weight:700;font-size:14px;color:#fff;margin-bottom:16px;display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:var(--grad-teal);box-shadow:var(--glow)}
.qs{display:flex;flex-wrap:wrap;gap:10px}
.qs a{background:var(--white);border:1px solid var(--line);border-radius:999px;padding:12px 20px;font-size:15px;transition:.25s var(--ease);display:flex;gap:10px;align-items:center;box-shadow:0 1px 2px rgba(15,27,26,.04)}
.qs a:hover{border-color:var(--teal);background:var(--teal);color:#fff;transform:translateY(-3px);box-shadow:var(--glow)}
.qs a::after{content:"→";opacity:.5}
.split{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:48px;align-items:start}
.split .sticky{position:sticky;top:calc(var(--nav-h) + 24px)}
.when{display:grid;gap:10px}
.when div{background:var(--white);border:1px solid var(--line);border-radius:18px;padding:16px 20px;display:flex;gap:16px;align-items:flex-start;transition:border-color .25s,transform .35s var(--ease)}
.when div:hover{border-color:rgba(8,111,101,.4)}
.when b{display:block;font-size:15.5px;margin-bottom:2px}.when span{font-size:14px;color:var(--muted)}
.when i{flex:none;font-style:normal;font-family:var(--display);font-weight:700;color:var(--teal);font-size:18px;width:28px}
.note{font-size:13px;color:var(--muted);margin-top:12px}
.dfy{background:var(--grad-teal);color:#fff;border-radius:32px;padding:40px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px;align-items:center;position:relative;overflow:hidden;isolation:isolate;box-shadow:var(--shadow-lg)}
.dfy::before{content:"";position:absolute;inset:0;z-index:-1;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:48px 48px;-webkit-mask-image:radial-gradient(ellipse at 0% 0%,#000,transparent 70%);mask-image:radial-gradient(ellipse at 0% 0%,#000,transparent 70%)}
.dfy h2{color:#fff;margin:12px 0 10px;font-size:clamp(28px,3vw,38px)}
.dfy p{opacity:.85}
.dfy-list{display:grid;gap:10px}
.dfy-list a{display:flex;justify-content:space-between;align-items:center;gap:14px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:16px 18px;transition:background .2s;backdrop-filter:blur(6px);position:relative}
.dfy-list a:hover{background:rgba(255,255,255,.18)}
.dfy-list b{font-weight:600;font-size:15px}.dfy-list span{font-size:12.5px;opacity:.8;white-space:nowrap}
.wrap.narrow{max-width:880px}
@media (max-width:1000px){.dfy{grid-template-columns:minmax(0,1fr);padding:28px}}
@media (max-width:1000px){.svc-hero .wrap,.split{grid-template-columns:minmax(0,1fr)}.split .sticky{position:static}}
</style>
</head>
<body data-page="{page}">
<div id="site-header"></div>
"""

def page(c):
    r = c['role']
    out = [HEAD.replace('{title}', c['title']).replace('{desc}', html.escape(c['desc'])).replace('{page}', r)]
    out.append(f"""
<section class="phero svc-hero">
  <div class="wrap">
    <div>
      <div class="crumbs"><a href="index.html">Home</a><span>/</span><a href="experts.html">Experts</a><span>/</span>{c['plural']}</div>
      <h1>{c['h1']}</h1>
      <p class="lead">{c['lead']}</p>
      <div class="ctas"><a href="experts.html?role={r}" class="btn btn-primary btn-lg">See available {c['short_plural']} →</a><a href="#areas" class="btn btn-ghost btn-lg">What you can ask</a></div>
    </div>
    <div class="avail rv">
      <div class="top"><b>Available {c['short_plural']}</b><span class="chip">{c['body']} verified</span></div>
      <div id="avail-list"></div>
      <div class="bot"><div class="p">₹590<small>per call, incl. GST</small></div><a href="experts.html?role={r}" class="btn btn-primary btn-sm">View all</a></div>
    </div>
  </div>
</section>

<section class="s tight" id="areas" style="padding-top:40px">
  <div class="wrap">
    <div class="s-head rv"><div><span class="eyebrow">What you can ask</span><h2>{c['areas_h']}</h2></div><p>{c['areas_p']}</p></div>
    <div class="grid-3">""")
    for i, (h, p, items) in enumerate(c['areas'], 1):
        lis = ''.join(f'<li>{x}</li>' for x in items)
        out.append(f'<div class="card area rv"><span class="num">{i:02d}</span><h3>{h}</h3><p>{p}</p><ul>{lis}</ul></div>')
    out.append("""</div>
  </div>
</section>
""")
    qs = ''.join(f'<a href="experts.html?role={r}">{q}</a>' for q in c['questions'])
    out.append(f"""
<section class="s tight flush-top">
  <div class="wrap">
    <div class="s-head rv"><div><span class="eyebrow">Questions people bring</span><h2>Sound familiar?</h2></div><p>If your question looks anything like these, a 30-minute call with {c['article']} is the fastest way to a clear answer.</p></div>
    <div class="qs rv">{qs}</div>
  </div>
</section>
""")
    out.append(c['special'])
    out.append(f"""
<section class="s tight flush-top">
  <div class="wrap">
    <div class="dfy rv">
      <div><span class="eyebrow" style="color:#bfe5df">New · Counsellore Services</span><h2>Want us to handle the filing?</h2><p>Beyond the call, our team can do the work for you, with a written quote first.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><a class="btn btn-wa" data-wa="Hi Counsellore, I would like a quote for a {c['short']}-related service." target="_blank" rel="noopener">Get a quote on WhatsApp</a><a href="services.html#{c['svc_cat']}" class="btn btn-outline-white">See services</a></div></div>
      <div class="dfy-list" id="dfy" data-ids="{','.join(c['svc'])}"></div>
    </div>
  </div>
</section>
""")
    out.append(f"""
<div class="panel-dark">
  <div class="wrap">
    <div class="s-head rv"><div><span class="eyebrow">How a consultation works</span><h2>One call. A clear next step.</h2></div><p>{c['how_p']}</p></div>
    <div class="steps">
      <div class="step rv"><span class="n">01</span><h3>Pick your {c['short']}</h3><p>Filter by specialisation and see who is free this week.</p></div>
      <div class="step rv"><span class="n">02</span><h3>Share the context</h3><p>Describe your situation in a few lines so they come prepared.</p></div>
      <div class="step rv"><span class="n">03</span><h3>Get the call</h3><p>Your {c['short']} calls you at your slot and walks you through it.</p></div>
      <div class="step rv"><span class="n">04</span><h3>Act with confidence</h3><p>Know what applies, what to do and by when. Book again any time.</p></div>
    </div>
  </div>
</div>


<section class="s flush-top">
  <div class="wrap narrow">
    <div class="s-head center rv"><span class="eyebrow">FAQ</span><h2>Questions about consulting {c['article_plain']}</h2></div>
    <div class="rv">""")
    for q, a in c['faq']:
        out.append(f'<details class="q"><summary>{q} <span class="pm">+</span></summary><p>{a}</p></details>')
    out.append(f"""</div>
  </div>
</section>

<div class="cta">
  <div class="wrap">
    <h2>{c['cta']}</h2>
    <p>Verified {c['plural']}, one call away. ₹590, no retainer.</p>
    <div class="row"><a href="experts.html?role={r}" class="btn btn-white btn-lg">Book a {c['short']} →</a><a href="contact.html" class="btn btn-outline-white btn-lg">Ask us a question</a></div>
  </div>
</div>

<div id="site-footer"></div>
<script src="assets/core.js"></script>
<script src="assets/data.js"></script>
<script src="assets/site.js"></script>
<script src="assets/motion.js"></script>
<script src="assets/booking.js"></script>
<script>
const R='{r}';
function drawAvail(){{
  const list=EXPERTS.filter(e=>e.r===R).sort((a,b)=>(a.next?a.next.date-0:Infinity)-(b.next?b.next.date-0:Infinity)).slice(0,4);
  document.getElementById('avail-list').innerHTML=list.map(e=>`<button type="button" class="who" data-book-x="${{e.id}}">${{avatar(e)}}<div><b>${{CL.esc(e.n)}}</b><span>${{CL.esc(e.t.slice(0,3).join(' · '))}}</span></div><div class="nx">${{e.next?'Next available<strong>'+CL.relDay(e.next.date)+', '+CL.fmtTime(e.next.time)+'</strong>':'Fully booked<strong style="color:var(--muted)">Get notified</strong>'}}</div></button>`).join('')||'<p class="who">No experts listed yet.</p>';
}}
drawAvail();
document.getElementById('avail-list').addEventListener('click',ev=>{{
  const b=ev.target.closest('[data-book-x]');if(!b)return;
  CL.Booking.open({{expertId:b.dataset.bookX,onClose:()=>{{EXPERTS.forEach(x=>{{x.next=CL.nextSlot(x)}});drawAvail()}}}});
}});
const dfy=document.getElementById('dfy');
dfy.innerHTML=dfy.dataset.ids.split(',').map(id=>SERVICES.find(s=>s.id===id)).filter(Boolean).map(s=>`<a href="services.html#${{s.cat}}"><b>${{s.n}}</b><span>${{s.time}}</span></a>`).join('');
document.querySelectorAll('[data-wa]').forEach(a=>{{a.href=waLink(a.dataset.wa);a.insertAdjacentHTML('afterbegin',WA_ICON)}});
</script>
</body>
</html>
""")
    path = os.path.join(ROOT, c['file'])
    open(path, 'w', encoding='utf8').write(''.join(out))
    print('wrote', c['file'])


def table(head, rows):
    th = ''.join(f'<th>{h}</th>' for h in head)
    trs = ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in r) + '</tr>' for r in rows)
    return f'<table class="tbl"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table>'

CA_TABLE = table(['Compliance', 'Who it applies to', 'Frequency', 'Due date'], [
    ['<b>Advance tax</b><br><span class="muted">Income tax paid in instalments</span>', 'Anyone with expected tax liability', 'Quarterly', '15 Jun, 15 Sep, 15 Dec, 15 Mar'],
    ['<b>Tax audit</b>', 'Business turnover over ₹1 crore; professional receipts over ₹50 lakh', 'Annual', '30 September'],
    ['<b>ITR filing</b>', 'Individuals, firms and companies above the basic exemption', 'Annual', '31 July (no audit) · 31 October (audit)'],
    ['<b>TDS / TCS payment</b>', 'Anyone who deducted or collected tax at source', 'Monthly', '7th of the next month'],
    ['<b>TDS / TCS returns</b><br><span class="muted">24Q, 26Q, 27EQ</span>', 'Anyone who deducted or collected tax at source', 'Quarterly', '31 May, 31 Jul, 31 Oct, 31 Jan'],
    ['<b>GSTR-1</b><br><span class="muted">Outward supplies</span>', 'GST-registered businesses (not composition)', 'Monthly', '11th of the next month'],
    ['<b>GSTR-3B</b><br><span class="muted">Summary return and payment</span>', 'GST-registered businesses (not composition)', 'Monthly', '20th of the next month'],
    ['<b>GSTR-9</b><br><span class="muted">Annual return</span>', 'GST-registered businesses with turnover of ₹2 crore or more', 'Annual', '31 December'],
])
CS_TABLE = table(['Compliance', 'Applies to', 'Frequency', 'Deadline'], [
    ['<b>Annual return</b><br><span class="muted">MGT-7 / MGT-7A</span>', 'All companies', 'Annual', 'Within 60 days of the AGM'],
    ['<b>Financial statements</b><br><span class="muted">AOC-4</span>', 'All companies', 'Annual', 'Within 30 days of the AGM'],
    ['<b>Board meetings</b>', 'All companies', 'At least 4 a year', 'Minutes within 30 days of each meeting'],
    ['<b>DIR-3 KYC</b>', 'Every director with a DIN', 'Annual', '30 September'],
    ['<b>MSME Form I</b>', 'Companies with dues to MSMEs over 45 days', 'Half-yearly', '30 April and 31 October'],
    ['<b>Secretarial audit</b><br><span class="muted">MR-3</span>', 'Listed and specified public / private companies', 'Annual', 'With the annual return'],
])

def cal_section(eyebrow, h, p, tbl):
    return f"""
<section class="s tight flush-top" id="calendar">
  <div class="wrap split">
    <div class="sticky rv"><span class="eyebrow">{eyebrow}</span><h2 style="margin:16px 0 18px">{h}</h2><p class="lead">{p}</p><a href="experts.html" class="btn btn-ghost" style="margin-top:26px">Check what applies to me →</a></div>
    <div class="rv">{tbl}<p class="note">General guide only. Thresholds and dates can change with notifications; confirm with your expert.</p></div>
  </div>
</section>
"""

PAGES = [
 dict(file='chartered-accountants.html', role='ca', plural='Chartered Accountants', short='CA', short_plural='CAs', body='ICAI', article='a CA', article_plain='a CA',
  title='Consult a Chartered Accountant online | Counsellore',
  desc='Talk to a verified Chartered Accountant about income tax, GST, notices, audits and business finance. ₹590 per consultation by phone, anywhere in India.',
  h1='Tax, GST and money questions, <em>answered by a verified CA.</em>',
  lead='From your first ITR to a GST notice or a funding plan, talk directly to a Chartered Accountant who handles it every day. Every CA on Counsellore is verified against ICAI membership.',
  areas_h='Everything a CA can help you with.', areas_p='Not sure your question fits? If it involves tax, GST, accounts or business finance, a CA is the right first call.',
  areas=[
   ('Income tax &amp; ITR', 'For salaried people, freelancers and business owners.', ['ITR filing and the right ITR form', 'Old vs new tax regime', 'Capital gains on shares and property', 'Advance tax and TDS']),
   ('GST', 'From registration to monthly returns.', ['Do you need to register?', 'GSTR-1, GSTR-3B and annual returns', 'Input tax credit and reconciliation', 'E-invoicing setup']),
   ('Notices &amp; tax disputes', 'Understand the notice before you reply.', ['Income tax notices (143(1), 143(2), 148)', 'GST notices and departmental queries', 'Assessments and appeals', 'Rectification requests']),
   ('Audit &amp; assurance', 'Know which audits apply to you.', ['Statutory and internal audit', 'Tax audit under section 44AB', 'Stock audit', 'Due diligence']),
   ('Accounts &amp; startup CFO', 'Get your numbers in order.', ['Bookkeeping and financial statements', 'Budgeting and cash-flow forecasts', 'Investor-ready financials', 'Virtual CFO guidance']),
   ('Loans, funding &amp; valuation', 'Before you approach a bank or investor.', ['Business loan applications', 'Working capital and government schemes', 'Business valuation', 'Financial modelling']),
  ],
  questions=['I got an income tax notice', 'Old or new tax regime?', 'Do I need GST registration?', 'My 26AS doesn’t match my ITR', 'Do I need a tax audit?', 'How do I pay advance tax?', 'Can I claim this input tax credit?', 'I’m a freelancer. How am I taxed?'],
  special=cal_section('Compliance calendar', 'Income tax and GST dates that matter.', 'The recurring deadlines most individuals and businesses need to track.', CA_TABLE),
  how_p='Talk through your numbers with a CA, understand what applies, and leave the call knowing exactly what to do next.',
  cats="['Income Tax','GST','Finance']",
  svc=['gst-reg', 'gst-returns', 'fssai', 'accounting'], svc_cat='register',
  faq=[('Can Counsellore file my GST registration or returns for me?', 'Yes. A consultation is advice on a call. If you want the work done, <a href="services.html" style="text-decoration:underline">Counsellore Services</a> handles GST registration, monthly GST returns, FSSAI and more. Message us on WhatsApp at +91 63548 29011 for a quote.'),
       ('What should I keep ready before the call?', 'Anything related to your question: the notice, Form 26AS or AIS, your last ITR, GST returns or invoices. Mention them when you book so the CA knows what to ask for.'),
       ('Are the CAs really verified?', 'Yes. Every CA is checked against ICAI membership before they can take consultations on Counsellore.'),
       ('How long is a consultation?', 'Each consultation is a single phone call at the time you booked. If your matter needs more time, you can book again with the same CA.')],
  cta='Stop guessing about tax. Talk to a CA.'),
 dict(file='company-secretaries.html', role='cs', plural='Company Secretaries', short='CS', short_plural='CSs', body='ICSI', article='a Company Secretary', article_plain='a Company Secretary',
  title='Consult a Company Secretary online | Counsellore',
  desc='Talk to a verified Company Secretary about company registration, ROC filings, director changes, governance and fundraising compliance. ₹590 per consultation.',
  h1='Company law and ROC compliance, <em>handled right.</em>',
  lead='Set up the right structure, stay on top of MCA filings and keep your company investor-ready. Every Company Secretary on Counsellore is verified against ICSI membership.',
  areas_h='Everything a CS can help you with.', areas_p='If it involves your company, its directors, its shares or the MCA, a Company Secretary is the right first call.',
  areas=[
   ('Incorporation &amp; structure', 'Start with the right entity.', ['Private Limited, LLP and OPC', 'Choosing the right structure', 'Shareholding and founder splits', 'Company strike-off']),
   ('ROC annual filings', 'The filings every company owes.', ['Annual return (MGT-7 / 7A)', 'Financial statements (AOC-4)', 'DIR-3 KYC for directors', 'MSME Form I']),
   ('Event-based changes', 'When something in the company changes.', ['Appointing or removing directors', 'Shifting the registered office', 'Increasing authorised capital', 'Changing name or objects']),
   ('Board &amp; governance', 'Run the company the way the law expects.', ['Board meetings and minutes', 'AGM and EGM planning', 'Statutory registers', 'Related party transactions and CSR']),
   ('Startups &amp; fundraising', 'Get investor-ready.', ['Cap table and ESOP planning', 'Pre-funding secretarial clean-up', 'Due diligence preparation', 'FEMA and FDI compliance']),
   ('Restructuring &amp; exit', 'For bigger changes.', ['Mergers and amalgamations', 'Buyback or reduction of capital', 'Converting entity type', 'Slump sale and demergers']),
  ],
  questions=['Pvt Ltd or LLP for my startup?', 'Which ROC filings do I owe this year?', 'How do I add a new director?', 'My DIR-3 KYC is overdue', 'How do I close my company?', 'Do I need a Company Secretary?', 'How do I issue ESOPs?', 'An investor asked for due diligence'],
  special=cal_section('Key compliances', 'Company filings you can’t afford to miss.', 'Late ROC filings attract additional fees for every day of delay. These are the core annual requirements.', CS_TABLE),
  how_p='Walk through your company’s situation with a CS and leave knowing which filings apply, what they need, and by when.',
  cats="['Company Law','Business']",
  svc=['pvt-ltd', 'opc', 'roc-annual', 'dsc'], svc_cat='start',
  faq=[('Can Counsellore register my company or do the MCA filings?', 'Yes. A consultation is advice on a call. If you want the work done, <a href="services.html" style="text-decoration:underline">Counsellore Services</a> handles Private Limited and OPC registration, annual ROC filings and DSCs. Message us on WhatsApp at +91 63548 29011 for a quote.'),
       ('What should I keep ready before the call?', 'Your company’s CIN, latest financial statements, and any MCA notice or document your question is about.'),
       ('Are the Company Secretaries verified?', 'Yes. Every CS is checked against ICSI membership before they can take consultations on Counsellore.'),
       ('I’m only planning a business. Is it too early to call?', 'No. Choosing the right structure before you register is one of the most valuable calls you can make.')],
  cta='Keep your company compliant. Talk to a CS.'),
 dict(file='lawyers.html', role='lawyer', plural='Lawyers', short='lawyer', short_plural='lawyers', body='Bar Council', article='a lawyer', article_plain='a lawyer',
  title='Get legal advice from a verified lawyer online | Counsellore',
  desc='Talk to a verified lawyer about contracts, legal notices, property, family matters, IP and workplace issues. ₹590 per consultation by phone, anywhere in India.',
  h1='Legal advice, <em>before it becomes a dispute.</em>',
  lead='Understand your rights, your options and your next step on contracts, notices, property, family or workplace matters. Every lawyer on Counsellore is verified against Bar Council registration.',
  areas_h='What you can talk to a lawyer about.', areas_p='Consultations are advisory: you get a clear view of where you stand and what to do next.',
  areas=[
   ('Contracts &amp; agreements', 'Read it properly before you sign.', ['Business contracts and NDAs', 'Employment agreements', 'Rental and lease agreements', 'Founder and partnership deeds']),
   ('Notices &amp; recovery', 'Respond on time, and correctly.', ['Replying to a legal notice', 'Sending a legal notice', 'Cheque bounce (section 138)', 'Debt recovery options']),
   ('Property &amp; civil', 'Protect what you own.', ['Title due diligence', 'Property registration and mutation', 'Land and tenancy disputes', 'Real estate transactions']),
   ('Family &amp; matrimonial', 'Sensitive matters, handled with care.', ['Marriage registration', 'Divorce and separation', 'Child custody and guardianship', 'Maintenance and alimony']),
   ('Intellectual property', 'Protect your brand and work.', ['Trademark registration', 'Copyright', 'IP licensing and transfer', 'Infringement advice']),
   ('Work, consumer &amp; criminal', 'Advisory guidance.', ['POSH policy and workplace issues', 'Termination and severance', 'Consumer complaints', 'FIRs and bail (advisory only)']),
  ],
  questions=['I received a legal notice', 'A client hasn’t paid me', 'My cheque bounced', 'Can you check this contract?', 'How do I register a trademark?', 'My landlord won’t return my deposit', 'Is this property title clean?', 'What are my rights at work?'],
  special="""
<section class="s tight flush-top">
  <div class="wrap split">
    <div class="sticky rv"><span class="eyebrow">When to call</span><h2 style="margin:16px 0 18px">The best time to call a lawyer is earlier than you think.</h2><p class="lead">A short call before you act is almost always cheaper than fixing a problem afterwards.</p></div>
    <div class="when rv">
      <div><i>01</i><p><b>Before you sign</b><span>Contracts, rental agreements, partnership and employment terms.</span></p></div>
      <div><i>02</i><p><b>When a notice arrives</b><span>Legal notices have deadlines. Know your position before you reply.</span></p></div>
      <div><i>03</i><p><b>Before you send a notice</b><span>Unpaid dues, a bounced cheque or a breach. Get the wording right.</span></p></div>
      <div><i>04</i><p><b>Before you buy property</b><span>Check the title and documents before money changes hands.</span></p></div>
      <div><i>05</i><p><b>When something goes wrong at work</b><span>Termination, harassment or unpaid salary. Understand your rights.</span></p></div>
    </div>
  </div>
</section>
""",
  how_p='Explain your situation to a lawyer in confidence and leave the call knowing your rights, your options and your next step.',
  cats="['Legal','Business']",
  svc=['tm-filing', 'tm-objection'], svc_cat='brand',
  faq=[('Can Counsellore file my trademark?', 'Yes. <a href="services.html#brand" style="text-decoration:underline">Counsellore Services</a> handles trademark search and filing, and replies to objections and hearings. Message us on WhatsApp at +91 63548 29011 for a quote.'),
       ('Will the lawyer represent me in court?', 'Consultations on Counsellore are advisory calls. If your matter needs representation, you can discuss engaging the lawyer directly after the call.'),
       ('Is what I share confidential?', 'Yes. Professionals on Counsellore are bound by professional confidentiality. Share only what is needed for your question.'),
       ('Are the lawyers verified?', 'Yes. Every lawyer is checked against Bar Council registration before they can take consultations on Counsellore.'),
       ('What should I keep ready?', 'The notice, agreement or documents your question is about, and the key dates involved.')],
  cta='Know where you stand. Talk to a lawyer.'),
]

for c in PAGES:
    page(c)
