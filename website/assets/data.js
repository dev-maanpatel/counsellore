/* Counsellore site data. Requires core.js (loaded first).

   Everything here is the shared state the website and the admin portal both read:
   - settings      (admin: Settings)        consultation fee, contact numbers, invoice details
   - experts       (admin: Professionals)   listed professionals + approved applications, minus suspended ones
   - insights      (admin: Insights)        the 18 published guides + posts written in the admin portal
   - services      (admin: Services)        catalogue with admin edits (hide, timeline, description)
   On the live site each of these comes from the database; the admin portal writes the same shapes.

   The older global helpers (window.EXPERTS, window.avatar, window.postCard ...) are kept so existing
   page scripts keep working; they are now computed from live data. */
(function (CL) {
  'use strict';

  /* ---------- Settings ---------- */
  const DEFAULT_SETTINGS = {
    fee: 590,
    waNumber: '916354829011', waDisplay: '+91 63548 29011',
    supportEmail: 'support@counsellore.com', supportPhone: '+91 90164 77418',
    /* From the GST registration certificate (Form GST REG-06, issued 20/12/2025). */
    company: { name: 'Counsellore LLP', address: 'Vesu, Surat, Gujarat 395007', gstin: '24AAVFC8861G1ZY', hsn: '998311' },
    callMinutes: 30,
    bookingsOpen: true,
    announcement: '',
    admins: [{ email: 'admin@counsellore.com', name: 'Admin' }]
  };
  CL.settings = () => {
    const s = CL.store.get('settings', {});
    /* Empty invoice fields saved earlier fall back to the registered details. */
    const co = {}; Object.keys(s.company || {}).forEach(k => { if (s.company[k]) co[k] = s.company[k]; });
    return Object.assign({}, DEFAULT_SETTINGS, s, { company: Object.assign({}, DEFAULT_SETTINGS.company, co) });
  };
  const S = CL.settings();
  CL.FEE = Number(S.fee) || 590;
  CL.WA_NUMBER = S.waNumber; CL.WA_DISPLAY = S.waDisplay;
  CL.SUPPORT_EMAIL = S.supportEmail; CL.SUPPORT_PHONE = S.supportPhone;
  /** Record an admin action in the activity log (newest first, last 1000 kept). */
  CL.adminLog = (action, detail) => {
    const who = CL.store.get('adminSession', null);
    const log = CL.store.get('audit', []);
    log.unshift({ at: new Date().toISOString(), by: who ? who.email : 'unknown', action, detail: detail || '' });
    CL.store.set('audit', log.slice(0, 1000));
  };
  CL.wa = msg => 'https://wa.me/' + S.waNumber + '?text=' + encodeURIComponent(msg || 'Hi Counsellore, I would like to know more about your services.');

  /* ---------- Professions ---------- */
  CL.ROLE = {
    ca: { label: 'Chartered Accountant', plural: 'Chartered Accountants', short: 'CA', body: 'ICAI', page: 'chartered-accountants.html' },
    cs: { label: 'Company Secretary', plural: 'Company Secretaries', short: 'CS', body: 'ICSI', page: 'company-secretaries.html' },
    lawyer: { label: 'Lawyer', plural: 'Lawyers', short: 'Lawyer', body: 'Bar Council', page: 'lawyers.html' }
  };

  /* ---------- Experts ----------
     As listed on counsellore.com/team.php (Nov 2026). firstFree = days from tomorrow to the first open day
     under the default weekly pattern; null = fully booked. A professional's own saved schedule replaces it. */
  const BASE_EXPERTS = [
    { id: 'bhavana-agrawal', n: 'Bhavana Agrawal', r: 'lawyer', t: ['Family law', 'Intellectual property'], firstFree: 1 },
    { id: 'aadarsh-pandey', n: 'Aadarsh Pandey', r: 'lawyer', t: ['Corporate law', 'Intellectual property', 'Real estate'], firstFree: 0 },
    { id: 'shivangi-malhotra', n: 'Shivangi Malhotra', r: 'lawyer', t: ['Criminal law', 'Family law'], firstFree: 2 },
    { id: 'ankit-tanwar', n: 'Ankit Tanwar', r: 'ca', t: ['Audit', 'Taxation', 'Finance'], firstFree: null },
    { id: 'neeraj-singla', n: 'Neeraj Singla', r: 'ca', t: ['Finance', 'Investment', 'International tax'], firstFree: null },
    { id: 'ashish-bhatt', n: 'Ashish Ishwardatt Bhatt', r: 'ca', t: ['Taxation', 'Audit', 'Finance'], firstFree: 1 },
    { id: 'chearshy-agarwal', n: 'Chearshy Agarwal', r: 'ca', t: ['Taxation', 'Audit', 'Finance'], firstFree: null },
    { id: 'karan-parmar', n: 'Karan Parmar', r: 'ca', t: ['Taxation', 'Audit', 'Finance'], firstFree: 0 },
    { id: 'sanchika-agarwal', n: 'Sanchika Agarwal', r: 'ca', t: ['Taxation', 'Audit'], firstFree: 3 },
    { id: 'anuj-mohata', n: 'Anuj Mohata', r: 'ca', t: ['Investment', 'International tax'], firstFree: null },
    { id: 'amish-ramgarhia', n: 'Amish Ramgarhia', r: 'ca', t: ['Taxation', 'Audit'], firstFree: 0 },
    { id: 'ishwar-jivani', n: 'Ishwar Jivani', r: 'ca', t: ['Taxation', 'Finance', 'Investment'], firstFree: null },
    { id: 'yasha-bhansali', n: 'Yasha Bhansali', r: 'ca', t: ['Investment'], firstFree: 2 },
    { id: 'tamanna-agarwal', n: 'Tamanna Agarwal', r: 'ca', t: ['Taxation', 'Audit', 'Finance'], firstFree: null },
    { id: 'rahul-goyal', n: 'Rahul Goyal', r: 'ca', t: ['Taxation', 'Audit', 'Finance'], firstFree: 1 },
    { id: 'shreya-agarwal', n: 'Shreya Mahavir Agarwal', r: 'cs', t: ['Corporate law', 'Compliance', 'Governance'], firstFree: null },
    { id: 'seema-kapadia', n: 'Seema Kapadia', r: 'cs', t: ['Corporate law', 'Governance', 'Securities'], firstFree: null },
    { id: 'priyanka-agrawal', n: 'Priyanka Vijay Agrawal', r: 'cs', t: ['Corporate law', 'Compliance', 'Governance'], firstFree: null },
    { id: 'siddhi-dalal', n: 'Siddhi Dalal', r: 'cs', t: ['Corporate law', 'Governance'], firstFree: 1 }
  ];
  /* ---------- Specialisations: major heads and the minor heads under each ----------
     Professionals choose major heads, then what they handle under each (as on counsellore.com's
     registration form). Stored as specialisations: [major] and subs: { major: [minor] }. */
  CL.SPECS = {
    ca: [
      ['Taxation', ['Direct Taxation (Income Tax, Corporate Tax)', 'Indirect Taxation (GST)', 'International Taxation', 'Tax Planning & Optimization', 'TDS/TCS Compliance', 'Tax Assessments & Appeals']],
      ['Audit & Assurance', ['Statutory Audit', 'Internal Audit', 'Concurrent Audit', 'Forensic Audit', 'Management Audit', 'GST Audit']],
      ['Finance & Accounting', ['Financial Statement Preparation', 'Accounting & Bookkeeping', 'MIS & Financial Reporting', 'Cost Accounting', 'Budgeting & Forecasting', 'Financial Analysis']],
      ['Business & Management Consulting', ['Business Valuation', 'Project Feasibility Reports', 'Financial Modelling', 'Start-up Advisory', 'Due Diligence']],
      ['CFO / Virtual CFO Services', ['Cash Flow Management', 'Investor Reporting', 'Strategic Finance Advisory']]
    ],
    cs: [
      ['Corporate Laws & Compliance', ['Incorporation & Company Formation', 'Annual ROC Filings', 'Drafting Board & Shareholder Resolutions', 'Director & Shareholder Changes', 'XBRL Filing']],
      ['Secretarial Audit', ['Secretarial Audit Reports under Companies Act, 2013', 'Compliance Certificate']],
      ['Corporate Governance', ['Board Meeting Management', 'Drafting Notices, Minutes & Agendas', 'Corporate Policy Advisory']],
      ['FEMA & RBI Compliances', ['FDI Reporting', 'ODI Reporting', 'Liaison Office Setup']],
      ['Mergers, Amalgamations & Restructuring', ['Due Diligence', 'Drafting Schemes', 'Legal Documentation']]
    ],
    lawyer: [
      ['Corporate & Commercial Law', ['Contract Drafting & Review', 'Business Agreements & MoUs', 'Partnership & LLP Agreements', 'Corporate Disputes']],
      ['Civil & Criminal Law', ['Civil Litigation', 'Criminal Defense & Bail Matters', 'Consumer Court Cases']],
      ['Family & Personal Law', ['Marriage & Divorce Matters', 'Succession & Inheritance', 'Domestic Violence Cases']],
      ['Intellectual Property Rights', ['Trademark Registration & Disputes', 'Copyrights', 'Patents Advisory']],
      ['Real Estate & Property Law', ['Title Verification', 'Sale/Purchase/Lease Deeds', 'RERA Advisory']]
    ]
  };
  /** Keep only known minor heads, under major heads the expert has. */
  CL.cleanSubs = (role, majors, subs) => {
    const out = {};
    (CL.SPECS[role] || []).forEach(([m, minors]) => {
      if ((majors || []).includes(m) && subs && Array.isArray(subs[m])) { const k = minors.filter(x => subs[m].includes(x)); if (k.length) out[m] = k; }
    });
    return out;
  };
  /* Older short tags, mapped to the major head they belong to. */
  const LEGACY_TAGS = {
    ca: { GST: 'Taxation', 'International tax': 'Taxation', Audit: 'Audit & Assurance', Finance: 'Finance & Accounting', Investment: 'Business & Management Consulting', 'CFO services': 'CFO / Virtual CFO Services' },
    cs: { 'Corporate law': 'Corporate Laws & Compliance', Compliance: 'Corporate Laws & Compliance', Governance: 'Corporate Governance', Securities: 'Corporate Laws & Compliance', 'FEMA and RBI': 'FEMA & RBI Compliances', Restructuring: 'Mergers, Amalgamations & Restructuring' },
    lawyer: { 'Corporate law': 'Corporate & Commercial Law', 'Criminal law': 'Civil & Criminal Law', 'Family law': 'Family & Personal Law', 'Intellectual property': 'Intellectual Property Rights', 'Real estate': 'Real Estate & Property Law' }
  };
  /** An expert's tags as major heads, in the official order, without repeats. */
  CL.toMajors = (role, tags) => {
    const list = (CL.SPECS[role] || []).map(x => x[0]), map = LEGACY_TAGS[role] || {};
    const set = new Set((tags || []).map(t => (list.includes(t) ? t : map[t])).filter(Boolean));
    return list.filter(m => set.has(m));
  };
  /** Every minor head an expert handles, in list order. */
  CL.subsList = e => Object.keys(e.subs || {}).reduce((a, m) => a.concat(e.subs[m]), []);
  /** A display photo uploaded from the professional dashboard: only a JPEG made by the site itself. */
  CL.isPhoto = v => typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(v) && v.length < 120000;
  /** The photo to show for an expert, or ''. */
  CL.photoUrl = e => (e && CL.isPhoto(e.photoData) ? e.photoData : e && e.photo ? CL.url('assets/experts/' + e.id + '.jpg') : '');
  /** Build the expert list: the base team plus approved applications, with each professional's
      own profile edits and the admin's suspensions applied. Called again by the admin portal after a change. */
  CL.loadExperts = () => {
    const approved = CL.store.get('applications', []).filter(a => a.status === 'approved').map(a => ({
      id: a.expertId, n: a.name, r: a.profession, t: (a.specialisations || []).slice(0, 5), subs: a.subs || {}, bio: a.bio || '', firstFree: 0, joined: a.decidedAt
    }));
    /* Public listing of approved professionals (no personal details), for visitors who cannot read applications. */
    const listed = CL.store.get('listed', {});
    Object.keys(listed).forEach(id => { if (!approved.some(a => a.id === id)) { const l = listed[id]; approved.push({ id, n: l.n, r: l.r, t: l.t || [], subs: l.subs || {}, bio: l.bio || '', firstFree: 0, joined: l.joined }); } });
    const proStatus = CL.store.get('proStatus', {});
    CL.EXPERTS_ALL = BASE_EXPERTS.concat(approved).map(e => {
      const p = CL.store.get('proProfile:' + e.id, null);
      const x = Object.assign({}, e, p && Array.isArray(p.specs) && p.specs.length ? { t: p.specs, subs: p.subs || {} } : {}, p && p.bio ? { bio: p.bio } : {},
        p && CL.isPhoto(p.photo) ? { photoData: p.photo } : {},
        { status: proStatus[e.id] || 'active' });
      x.t = CL.toMajors(x.r, x.t);
      x.subs = CL.cleanSubs(x.r, x.t, x.subs);
      return x;
    });
    CL.EXPERTS = CL.EXPERTS_ALL.filter(e => e.status === 'active');
    return CL.EXPERTS_ALL;
  };
  CL.loadExperts();
  document.addEventListener('cl:sync', () => CL.loadExperts());
  CL.expert = id => CL.EXPERTS_ALL.find(e => e.id === id) || null;

  /* A client blocked or a professional suspended in the admin portal is signed out everywhere. */
  (function () {
    const s = CL.session.get();
    if (!s) return;
    const blocked = s.role === 'client' && (CL.store.get('userFlags', {})[s.email] || {}).blocked;
    const suspended = s.role === 'pro' && s.expertId && (CL.store.get('proStatus', {})[s.expertId] === 'suspended');
    if (blocked || suspended) CL.session.signOut();
  })();
  CL.isBase = id => BASE_EXPERTS.some(e => e.id === id);

  /* ---------- Availability ---------- */
  const TIMES = ['10:00', '11:00', '12:00', '15:00', '16:00', '17:00', '18:00'];
  CL.SLOT_TIMES = TIMES;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  CL.scheduleFor = id => CL.store.get('schedule:' + id, null);
  /** Open times (HH:MM) for an expert on a date, minus anything already booked. */
  CL.slotsFor = (expert, date) => {
    if (!expert || expert.status !== 'active' || !CL.settings().bookingsOpen) return [];
    const custom = CL.scheduleFor(expert.id);
    if (custom) {
      if (CL.daysBetween(CL.today(), date) < 1 || (custom.off || []).includes(CL.ymd(date))) return [];
      /* Not repeating: the slots only cover the week they were saved for. */
      if (custom.repeat === false && custom.until && CL.ymd(date) > custom.until) return [];
      const taken = CL.bookings.taken(expert.id, CL.ymd(date));
      return ((custom.week || {})[date.getDay()] || []).slice().sort().filter(t => !taken.includes(t));
    }
    if (expert.firstFree == null) return [];
    const start = CL.addDays(CL.today(), 1 + expert.firstFree);
    if (CL.daysBetween(start, date) < 0 || date.getDay() === 0) return [];
    const taken = CL.bookings.taken(expert.id, CL.ymd(date));
    return TIMES.filter(t => (hash(expert.id + CL.ymd(date) + t) % 5) > 1 && !taken.includes(t));
  };
  CL.nextSlot = expert => {
    for (let i = 1; i <= 21; i++) {
      const d = CL.addDays(CL.today(), i), s = CL.slotsFor(expert, d);
      if (s.length) return { date: d, time: s[0] };
    }
    return null;
  };

  /* Avatars in v2's style: role class on .av, optional size. */
  CL.avatar = (e, size) => '<span class="av ' + e.r + (size ? ' av--' + size : '') + '" aria-hidden="true">' + CL.initials(e.n) +
    (CL.photoUrl(e) ? '<img src="' + CL.photoUrl(e) + '" alt="">' : '') + '</span>';

  /* ---------- Insights ---------- */
  const BASE_INSIGHTS = [
    ['income-tax-notice', 'Income Tax', '2026-11-11', 'CA Amish Ramgarhia', 7, 'Got an Income Tax Notice? What It Means and Exactly What to Do', "You filed your ITR and thought you were done. Here's how to read the notice and respond with confidence."],
    ['pm-kusum', 'Finance', '2026-10-27', 'CA Yasha Bhansali', 8, 'PM-KUSUM Scheme 2026: Solar Subsidy for Farmers Explained', 'Still paying diesel bills to run an irrigation pump? Here is what the central scheme covers and how to apply.'],
    ['strike-off', 'Company Law', '2026-10-15', 'CS Priyanka Agarwal', 8, 'Voluntary Strike-Off of a Company in India: What You Must Get Right', 'Closing a company is a formal legal process, not just stopping operations. Here is how to do it cleanly.'],
    ['pmegp', 'Business', '2026-10-07', 'CA Yasha Bhansali', 8, 'PMEGP Scheme 2026: The Subsidies You Can Get', "How one of India's most impactful schemes for new entrepreneurs cuts the cost of starting up."],
    ['company-secretary', 'Company Law', '2026-09-23', 'CS Shreya Agarwal', 8, 'Does Your Company Need a Company Secretary?', 'What a practising CS actually does for your company, and when the law says you need one.'],
    ['viksit-gujarat', 'Finance', '2026-09-10', 'CA Yasha Bhansali', 7, 'Viksit Gujarat Industrial Policy 2026: Benefits and Eligibility', 'Setting up or expanding a manufacturing unit in Gujarat? The timing right now is significant.'],
    ['cheque-bounce', 'Legal', '2026-09-03', 'CA Amish Ramgarhia', 8, 'Cheque Bounce in India: What Happens Next, the Timelines and Your Options', 'Your bank sent the cheque back unpaid. Here is exactly what the law lets you do, and by when.'],
    ['govt-contracts', 'Business', '2026-08-28', 'CA Amish Ramgarhia', 9, 'How to Bid for Government Contracts in India: A Guide for MSMEs', 'Government buys lakhs of crores of goods and services every year. Here is how small businesses win a share.'],
    ['money-matters-3', 'Finance', '2026-08-20', 'CA Chearshy Agarwal', 8, 'Money Matters They Never Taught You, Part 3', 'School taught us Pythagoras. Nobody taught us how to get a bank loan.'],
    ['ai-vs-human', 'Business', '2026-08-08', 'CA Karan Parmar', 8, 'Stop Asking AI for Legal and Financial Advice: Why Experience Still Matters', 'AI is fast, free and always available. Here is where it falls short on your tax and legal questions.'],
    ['money-matters-2', 'Finance', '2026-07-31', 'CA Chearshy Agarwal', 5, 'Money Matters They Never Taught You, Part 2', 'Business finance, finally explained in plain language.'],
    ['money-matters-1', 'Finance', '2026-07-22', 'CA Chearshy Agarwal', 10, 'Money Matters They Never Taught You, Part 1', 'The first in a series on the business finance basics nobody explains.'],
    ['business-structure', 'Business', '2026-07-13', 'CS Shreya Agarwal', 8, 'Choosing the Right Business Structure in India', 'Your structure decides your liability, your tax and your ability to raise money. Choose it carefully.'],
    ['gst-registration', 'GST', '2026-07-06', 'CA Karan Parmar', 9, 'GST Registration in India: Who Actually Needs It and When?', 'Your first customers are lined up. Then the question stops you cold: do I need a GST number?'],
    ['legal-notice', 'Legal', '2026-06-29', 'CA Amish Ramgarhia', 8, "Got a Legal Notice in India? Here's Exactly What to Do", 'Official letterhead, legal language and a deadline. Before you panic, read this.'],
    ['freelancer-tax', 'Income Tax', '2026-06-24', 'CA Karan Parmar', 8, 'The Real-World Tax Guide for Indian Freelancers', 'Going freelance means a new boss nobody warns you about: the tax department.'],
    ['consult-ca-online', 'Business', '2026-06-19', 'CA Amish Ramgarhia', 8, 'How to Consult a CA Online in India: A Complete Guide', 'Every rule change sends you looking for a CA. Here is how to get one on a call, fast.'],
    ['tax-regime', 'Income Tax', '2026-06-16', 'CA Amish Ramgarhia', 8, 'New vs Old Tax Regime (FY 2025-26): Which Should You Choose?', 'The question every salaried person asks at ITR time, answered with real numbers.']
  ].map(([slug, cat, iso, by, min, t, x]) => ({ slug, cat, iso, by, min, t, x, base: true }));
  CL.INSIGHT_CATS = ['Income Tax', 'GST', 'Company Law', 'Legal', 'Business', 'Finance'];
  const fmtIso = iso => CL.fmtDate(CL.parseYmd(iso), { day: '2-digit', month: 'short', year: 'numeric' });
  /** Every post the admin portal can see: base guides (with admin edits) and portal posts. */
  CL.allPosts = () => {
    const edits = CL.store.get('postEdits', {});
    const base = BASE_INSIGHTS.map(p => Object.assign({}, p, edits[p.slug] || {}, { id: p.slug, status: (edits[p.slug] || {}).status || 'published' }));
    const cms = CL.store.get('posts', []).map(p => Object.assign({ base: false }, p));
    return cms.concat(base).sort((a, b) => b.iso.localeCompare(a.iso));
  };
  CL.INSIGHTS = CL.allPosts().filter(p => p.status === 'published').map(p => Object.assign({}, p, { date: fmtIso(p.iso) }));
  CL.articleUrl = p => p.base ? CL.url('articles/' + p.slug + '.html') : CL.url('articles/post.html') + '?id=' + encodeURIComponent(p.id);
  CL.coverUrl = p => p.cover || (p.base ? CL.url('assets/insights/' + p.slug + '.jpg') : CL.url('assets/insights/default.jpg'));

  /* ---------- Services ---------- */
  CL.SERVICE_CATS = [
    { id: 'start', label: 'Start a business' }, { id: 'register', label: 'Registrations & licences' },
    { id: 'compliance', label: 'Ongoing compliance' }, { id: 'brand', label: 'Trademark & brand' }
  ];
  const BASE_SERVICES = [
    { id: 'pvt-ltd', cat: 'start', role: 'cs', n: 'Private Limited Company registration', x: 'Incorporate your company with the MCA, end to end, from name approval to PAN and TAN.',
      inc: ['Name search and reservation', 'MOA and AOA drafted for your business', 'Incorporation forms filed with the MCA', 'DIN for all directors', 'Company PAN and TAN', 'MCA queries and resubmissions handled'],
      docs: ['Two proposed company names and the main business activity', 'Capital and shareholding ratio', 'PAN, Aadhaar, photo and address proof of each director', 'Electricity bill and rent agreement or NOC for the registered office', 'A company email ID and phone number'],
      not: ['DSC for directors', 'GST registration', 'Commencement of Business filing', 'Higher government fees for larger authorised capital'], time: '10–12 working days', popular: true },
    { id: 'opc', cat: 'start', role: 'cs', n: 'One Person Company (OPC) registration', x: 'Start a company on your own, with limited liability and a nominee, registered with the MCA.',
      inc: ['Name search and reservation', 'MOA and AOA drafted', 'Incorporation forms filed', 'DIN for the director and nominee consent (INC-3)', 'Company PAN and TAN', 'MCA queries handled'],
      docs: ['Two proposed company names and the main business activity', 'Capital of the company', "Director's PAN, Aadhaar, photo and address proof", "Nominee's PAN, Aadhaar, photo and signed INC-3", 'Registered office bill and rent agreement or NOC'],
      not: ['GST registration', 'DSC for any additional person', 'Commencement of Business filing'], time: '10–12 working days' },
    { id: 'dsc', cat: 'start', role: 'cs', n: 'Digital Signature Certificate (DSC)', x: 'Class 3 DSC for directors and signatories, needed for MCA and many government filings.',
      inc: ['Class 3 DSC', '3 years validity', 'Supplied with USB token', 'Video and OTP verification support'],
      docs: ['PAN and Aadhaar', 'Photo', 'Email ID and mobile number'], not: [], time: 'Quoted on request' },
    { id: 'gst-reg', cat: 'register', role: 'ca', n: 'GST registration', x: 'Get your GSTIN, with MSME (Udyam) registration done alongside.',
      inc: ['Application filed and followed up', 'GST registration certificate', 'MSME (Udyam) certificate', 'Department queries handled'],
      docs: ['PAN and Aadhaar of the proprietor, partners or directors', 'Latest electricity bill of the business premises', 'NOC from the owner if the premises are rented', 'Cancelled cheque of the business bank account'],
      not: ['GST return filing', 'Accounting'], time: '5–7 working days', popular: true },
    { id: 'udyam', cat: 'register', role: 'ca', n: 'MSME (Udyam) registration', x: 'Register as an MSME to access government schemes, priority lending and payment protection.',
      inc: ['Udyam registration filed', 'Udyam certificate delivered'],
      docs: ['Aadhaar of the proprietor or authorised signatory', 'PAN of the business', 'Bank account details'], not: [], time: '2–3 working days' },
    { id: 'fssai', cat: 'register', role: 'ca', n: 'FSSAI registration', x: 'The food licence every food business needs, filed and followed up until the certificate is issued.',
      inc: ['Basic FSSAI registration (turnover up to ₹1.5 crore)', 'Application filed and followed up', 'Department queries handled', 'State or Central licence available for larger turnover'],
      docs: ['Photo and ID proof of the authorised signatory', 'Proof of business premises (sale deed or rent agreement)', 'NOC from the owner if rented', 'Latest electricity or water bill of the premises', 'List of food products', 'For companies: incorporation certificate and directors’ PAN and Aadhaar'],
      not: ['Government fees (at actuals)'], time: '7–10 working days', popular: true },
    { id: 'gst-returns', cat: 'compliance', role: 'ca', n: 'GST return filing', x: 'Monthly GSTR-1 and GSTR-3B prepared and filed on time, with your sales and purchases reconciled.',
      inc: ['GSTR-1 by the 11th', 'GSTR-3B by the 20th', 'Sales and purchase reconciliation', 'Due-date reminders', 'Filed returns shared after every filing'],
      docs: ['Sales and purchase data each month, before the due dates', 'GST portal access'],
      not: ['GSTR-9 / 9C annual return', 'Late fees and interest (at actuals)'], time: 'Every month', popular: true },
    { id: 'roc-annual', cat: 'compliance', role: 'cs', n: 'Annual ROC compliance', x: 'Every yearly MCA filing your company owes, tracked and filed before the deadlines.',
      inc: ['AOC-4 (financial statements)', 'MGT-7 / MGT-7A (annual return)', 'DIR-3 KYC of directors', 'Board and AGM minutes and notices'],
      docs: ['Audited financial statements', 'Director details for KYC', 'A yearly data checklist shared by us'],
      not: ['Statutory audit', 'Event-based filings such as director or capital changes'], time: 'Every year, Sep – Nov' },
    { id: 'accounting', cat: 'compliance', role: 'ca', n: 'Accounting & bookkeeping', x: 'Your books kept up to date, so returns, audits and loan applications are never a scramble.',
      inc: ['Day-to-day bookkeeping', 'Financial statements', 'Compliance-ready records'],
      docs: ['Bank statements', 'Sales and purchase invoices', 'Expense records'], not: [], time: 'Monthly' },
    { id: 'tm-filing', cat: 'brand', role: 'lawyer', n: 'Trademark application', x: 'Protect your brand name or logo. You can use the ™ symbol as soon as the application is filed.',
      inc: ['Trademark search', 'Application (TM-A) drafted and filed', 'Filing in one class', 'Government fee for one class included'],
      docs: ['Brand name and logo (JPG)', 'Description of the goods or services', 'Date the brand was first used, or "proposed to be used"', 'PAN and Aadhaar of the applicant'],
      not: ['Objection reply, hearing or opposition', 'Additional classes'], time: '2–3 working days to file', popular: true },
    { id: 'tm-objection', cat: 'brand', role: 'lawyer', n: 'Trademark objection reply & hearing', x: 'Got an examination report or a hearing notice? We draft the reply and represent you at the hearing.',
      inc: ['Review of the examination report', 'Reply drafted and filed', 'Hearing preparation and attendance', 'Follow-up until a decision'],
      docs: ['Trademark application number', 'Examination report or hearing notice', 'Evidence of use of the brand, if any'],
      not: ['Opposition proceedings'], time: 'Within the reply deadline' }
  ];
  /** Catalogue with admin edits applied (hidden, n, x, time, popular). */
  CL.allServices = () => {
    const ov = CL.store.get('serviceEdits', {});
    return BASE_SERVICES.map(s => Object.assign({}, s, ov[s.id] || {}));
  };
  CL.SERVICES = CL.allServices().filter(s => !s.hidden);
  CL.service = id => CL.SERVICES.find(s => s.id === id) || null;

  /* ---------- Statutory due dates, computed from today ---------- */
  const RECURRING = [
    { day: 7, name: 'TDS / TCS payment', who: 'For tax deducted or collected last month', tag: 'Income tax' },
    { day: 11, name: 'GSTR-1', who: 'Outward supplies for last month (monthly filers)', tag: 'GST' },
    { day: 20, name: 'GSTR-3B', who: 'Summary return and tax payment for last month', tag: 'GST' }
  ];
  const YEARLY = [
    [6, 15, 'Advance tax, 1st instalment', '15% of estimated tax for the year', 'Income tax'], [9, 15, 'Advance tax, 2nd instalment', '45% of estimated tax for the year', 'Income tax'],
    [12, 15, 'Advance tax, 3rd instalment', '75% of estimated tax for the year', 'Income tax'], [3, 15, 'Advance tax, final instalment', '100% of estimated tax for the year', 'Income tax'],
    [7, 31, 'ITR filing (no audit)', 'Individuals whose accounts do not need an audit', 'Income tax'], [9, 30, 'Tax audit report', 'Turnover over ₹1 crore, or professional receipts over ₹50 lakh', 'Income tax'],
    [9, 30, 'DIR-3 KYC', 'Every director with a DIN', 'Company law'], [10, 31, 'ITR filing (audit cases)', 'Taxpayers whose accounts need an audit', 'Income tax'],
    [12, 31, 'GSTR-9 annual return', 'Registered businesses with turnover of ₹2 crore or more', 'GST'],
    [5, 31, 'TDS return (Jan to Mar)', 'Forms 24Q, 26Q and 27EQ', 'Income tax'], [7, 31, 'TDS return (Apr to Jun)', 'Forms 24Q, 26Q and 27EQ', 'Income tax'],
    [10, 31, 'TDS return (Jul to Sep)', 'Forms 24Q, 26Q and 27EQ', 'Income tax'], [1, 31, 'TDS return (Oct to Dec)', 'Forms 24Q, 26Q and 27EQ', 'Income tax']
  ];
  CL.upcomingDeadlines = count => {
    const today = CL.today(), out = [];
    for (let k = 0; k < 3; k++) {
      const base = new Date(today.getFullYear(), today.getMonth() + k, 1);
      RECURRING.forEach(r => out.push({ date: new Date(base.getFullYear(), base.getMonth(), r.day), name: r.name, who: r.who, tag: r.tag }));
    }
    [today.getFullYear(), today.getFullYear() + 1].forEach(y => YEARLY.forEach(([m, d, name, who, tag]) => out.push({ date: new Date(y, m - 1, d), name, who, tag })));
    return out.filter(x => x.date >= today).sort((a, b) => a.date - b.date).slice(0, count || 5);
  };

  /* ---------- Globals used by v2 page scripts (computed from live data) ---------- */
  window.ROLE = CL.ROLE;
  window.EXPERTS = CL.EXPERTS.map(e => { const n = CL.nextSlot(e); return Object.assign(e, { next: n, d: n ? CL.daysBetween(CL.addDays(CL.today(), 1), n.date) : null }); });
  window.INSIGHTS = CL.INSIGHTS;
  window.initials = CL.initials;
  window.avatar = (e, extra = '') => `<div class="av ${e.r}" ${extra}>${CL.initials(e.n)}${CL.photoUrl(e) ? `<img src="${CL.photoUrl(e)}" alt="">` : ''}</div>`;
  window.slotDay = o => CL.addDays(CL.today(), 1 + o);
  window.whenLabel = d => CL.relDay(slotDay(d));
  window.WA_NUMBER = S.waNumber;
  window.WA_DISPLAY = S.waDisplay;
  window.waLink = CL.wa;
  window.SERVICE_CATS = CL.SERVICE_CATS;
  window.SERVICES = CL.SERVICES;
  window.OTHER_SERVICES = ['LLP registration', 'Commencement of Business (INC-20A)', 'Startup India (DPIIT) recognition', 'Director or capital changes', 'GSTR-9 / 9C annual return', 'Income tax return filing', 'Statutory audit support', 'FSSAI State / Central licence'];
  window.BUNDLES = [
    { n: 'New company starter', x: 'Company registration, GST and Udyam, so you can open a bank account and start invoicing.', items: ['Private Limited or OPC registration', 'GST registration', 'MSME (Udyam) certificate', 'Company PAN and TAN'] },
    { n: 'Food business launch', x: 'Everything a new food brand needs to start selling legally.', items: ['FSSAI registration', 'GST registration', 'MSME (Udyam) certificate', 'Trademark application'] },
    { n: 'Company compliance plan', x: 'One team tracking every GST and MCA deadline for the year.', items: ['Monthly GST returns', 'Annual ROC filings', 'DIR-3 KYC', 'Board and AGM minutes'] }
  ];
  window.WA_ICON = '<svg class="wa-ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';
  window.serviceCard = s => `<article class="svc-card rv" id="s-${s.id}">
  ${s.popular ? '<span class="chip gold pop">Popular</span>' : ''}
  <h3>${CL.esc(s.n)}</h3><p class="x">${CL.esc(s.x)}</p>
  <ul class="inc">${s.inc.slice(0, 4).map(i => `<li>${CL.esc(i)}</li>`).join('')}</ul>
  <div class="meta"><span class="chip line"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${CL.esc(s.time)}</span><button class="more" data-sid="${s.id}">What you'll need</button></div>
  <a class="btn btn-wa btn-block" href="${CL.wa('Hi Counsellore, I would like a quote for ' + s.n + '.')}" target="_blank" rel="noopener">${window.WA_ICON}Get a quote on WhatsApp</a>
</article>`;
  window.postCard = p => `<a href="${CL.articleUrl(p)}" class="post rv"><div class="cover"><img src="${CL.coverUrl(p)}" alt="" loading="lazy"></div><div class="body"><div class="cat">${CL.esc(p.cat)}</div><h3>${CL.esc(p.t)}</h3><p>${CL.esc(p.x)}</p><div class="meta"><div class="av ${p.by.startsWith('CS') ? 'cs' : 'ca'}">${CL.initials(p.by)}</div>${CL.esc(p.by)}<span>· ${p.min} min read</span></div></div></a>`;
})(window.CL);
