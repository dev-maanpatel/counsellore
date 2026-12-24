import type { Role } from '@/types';

/** Copy for the three profession pages. {fee} and {whatsapp} are filled in from settings; answers are Markdown. */
export interface ProfessionPageContent {
  title: string;
  description: string;
  hero: { lead: string; emphasis: string; text: string };
  areas: {
    heading: string;
    intro: string;
    items: { title: string; summary: string; points: string[] }[];
  };
  questions: { intro: string; items: string[] };
  when: {
    eyebrow: string;
    heading: string;
    text: string;
    table?: {
      head: string[];
      rows: { name: string; note?: string; cells: string[] }[];
    };
    moments?: { title: string; text: string }[];
  };
  service: { message: string; anchor: string; ids: string[] };
  process: string;
  faqHeading: string;
  faqs: { question: string; answer: string }[];
  cta: { heading: string; text: string; button: string };
}

export const PROFESSION_PAGES: Record<Role, ProfessionPageContent> = {
  ca: {
    title: 'Consult a Chartered Accountant online | Counsellore',
    description:
      'Talk to a verified Chartered Accountant about income tax, GST, notices, audits and business finance. ₹590 per consultation by phone, anywhere in India.',
    hero: {
      lead: 'Tax, GST and money questions,',
      emphasis: 'answered by a verified CA.',
      text: 'From your first ITR to a GST notice or a funding plan, talk directly to a Chartered Accountant who handles it every day. Every CA on Counsellore is verified against ICAI membership.',
    },
    areas: {
      heading: 'Everything a CA can help you with.',
      intro:
        'Not sure your question fits? If it involves tax, GST, accounts or business finance, a CA is the right first call.',
      items: [
        {
          title: 'Income tax & ITR',
          summary: 'For salaried people, freelancers and business owners.',
          points: [
            'ITR filing and the right ITR form',
            'Old vs new tax regime',
            'Capital gains on shares and property',
            'Advance tax and TDS',
          ],
        },
        {
          title: 'GST',
          summary: 'From registration to monthly returns.',
          points: [
            'Do you need to register?',
            'GSTR-1, GSTR-3B and annual returns',
            'Input tax credit and reconciliation',
            'E-invoicing setup',
          ],
        },
        {
          title: 'Notices & tax disputes',
          summary: 'Understand the notice before you reply.',
          points: [
            'Income tax notices (143(1), 143(2), 148)',
            'GST notices and departmental queries',
            'Assessments and appeals',
            'Rectification requests',
          ],
        },
        {
          title: 'Audit & assurance',
          summary: 'Know which audits apply to you.',
          points: ['Statutory and internal audit', 'Tax audit under section 44AB', 'Stock audit', 'Due diligence'],
        },
        {
          title: 'Accounts & startup CFO',
          summary: 'Get your numbers in order.',
          points: [
            'Bookkeeping and financial statements',
            'Budgeting and cash-flow forecasts',
            'Investor-ready financials',
            'Virtual CFO guidance',
          ],
        },
        {
          title: 'Loans, funding & valuation',
          summary: 'Before you approach a bank or investor.',
          points: [
            'Business loan applications',
            'Working capital and government schemes',
            'Business valuation',
            'Financial modelling',
          ],
        },
      ],
    },
    questions: {
      intro:
        'If your question looks anything like these, a 30-minute call with a CA is the fastest way to a clear answer.',
      items: [
        'I got an income tax notice',
        'Old or new tax regime?',
        'Do I need GST registration?',
        'My 26AS doesn’t match my ITR',
        'Do I need a tax audit?',
        'How do I pay advance tax?',
        'Can I claim this input tax credit?',
        'I’m a freelancer. How am I taxed?',
      ],
    },
    when: {
      eyebrow: 'Compliance calendar',
      heading: 'Income tax and GST dates that matter.',
      text: 'The recurring deadlines most individuals and businesses need to track.',
      table: {
        head: ['Compliance', 'Who it applies to', 'Frequency', 'Due date'],
        rows: [
          {
            name: 'Advance tax',
            note: 'Income tax paid in instalments',
            cells: ['Anyone with expected tax liability', 'Quarterly', '15 Jun, 15 Sep, 15 Dec, 15 Mar'],
          },
          {
            name: 'Tax audit',
            cells: ['Business turnover over ₹1 crore; professional receipts over ₹50 lakh', 'Annual', '30 September'],
          },
          {
            name: 'ITR filing',
            cells: [
              'Individuals, firms and companies above the basic exemption',
              'Annual',
              '31 July (no audit) · 31 October (audit)',
            ],
          },
          {
            name: 'TDS / TCS payment',
            cells: ['Anyone who deducted or collected tax at source', 'Monthly', '7th of the next month'],
          },
          {
            name: 'TDS / TCS returns',
            note: '24Q, 26Q, 27EQ',
            cells: ['Anyone who deducted or collected tax at source', 'Quarterly', '31 May, 31 Jul, 31 Oct, 31 Jan'],
          },
          {
            name: 'GSTR-1',
            note: 'Outward supplies',
            cells: ['GST-registered businesses (not composition)', 'Monthly', '11th of the next month'],
          },
          {
            name: 'GSTR-3B',
            note: 'Summary return and payment',
            cells: ['GST-registered businesses (not composition)', 'Monthly', '20th of the next month'],
          },
          {
            name: 'GSTR-9',
            note: 'Annual return',
            cells: ['GST-registered businesses with turnover of ₹2 crore or more', 'Annual', '31 December'],
          },
        ],
      },
    },
    service: {
      message: 'Hi Counsellore, I would like a quote for a CA-related service.',
      anchor: 'register',
      ids: ['gst-reg', 'gst-returns', 'fssai', 'accounting'],
    },
    process:
      'Talk through your numbers with a CA, understand what applies, and leave the call knowing exactly what to do next.',
    faqHeading: 'Questions about consulting a CA',
    faqs: [
      {
        question: 'Can Counsellore file my GST registration or returns for me?',
        answer:
          'Yes. A consultation is advice on a call. If you want the work done, [Counsellore Services](/services) handles GST registration, monthly GST returns, FSSAI and more. Message us on WhatsApp at {whatsapp} for a quote.',
      },
      {
        question: 'What should I keep ready before the call?',
        answer:
          'Anything related to your question: the notice, Form 26AS or AIS, your last ITR, GST returns or invoices. Mention them when you book so the CA knows what to ask for.',
      },
      {
        question: 'Are the CAs really verified?',
        answer: 'Yes. Every CA is checked against ICAI membership before they can take consultations on Counsellore.',
      },
      {
        question: 'How long is a consultation?',
        answer:
          'Each consultation is a single phone call at the time you booked. If your matter needs more time, you can book again with the same CA.',
      },
    ],
    cta: {
      heading: 'Stop guessing about tax. Talk to a CA.',
      text: 'Verified Chartered Accountants, one call away. {fee}, no retainer.',
      button: 'Book a CA →',
    },
  },
  cs: {
    title: 'Consult a Company Secretary online | Counsellore',
    description:
      'Talk to a verified Company Secretary about company registration, ROC filings, director changes, governance and fundraising compliance. ₹590 per consultation.',
    hero: {
      lead: 'Company law and ROC compliance,',
      emphasis: 'handled right.',
      text: 'Set up the right structure, stay on top of MCA filings and keep your company investor-ready. Every Company Secretary on Counsellore is verified against ICSI membership.',
    },
    areas: {
      heading: 'Everything a CS can help you with.',
      intro:
        'If it involves your company, its directors, its shares or the MCA, a Company Secretary is the right first call.',
      items: [
        {
          title: 'Incorporation & structure',
          summary: 'Start with the right entity.',
          points: [
            'Private Limited, LLP and OPC',
            'Choosing the right structure',
            'Shareholding and founder splits',
            'Company strike-off',
          ],
        },
        {
          title: 'ROC annual filings',
          summary: 'The filings every company owes.',
          points: [
            'Annual return (MGT-7 / 7A)',
            'Financial statements (AOC-4)',
            'DIR-3 KYC for directors',
            'MSME Form I',
          ],
        },
        {
          title: 'Event-based changes',
          summary: 'When something in the company changes.',
          points: [
            'Appointing or removing directors',
            'Shifting the registered office',
            'Increasing authorised capital',
            'Changing name or objects',
          ],
        },
        {
          title: 'Board & governance',
          summary: 'Run the company the way the law expects.',
          points: [
            'Board meetings and minutes',
            'AGM and EGM planning',
            'Statutory registers',
            'Related party transactions and CSR',
          ],
        },
        {
          title: 'Startups & fundraising',
          summary: 'Get investor-ready.',
          points: [
            'Cap table and ESOP planning',
            'Pre-funding secretarial clean-up',
            'Due diligence preparation',
            'FEMA and FDI compliance',
          ],
        },
        {
          title: 'Restructuring & exit',
          summary: 'For bigger changes.',
          points: [
            'Mergers and amalgamations',
            'Buyback or reduction of capital',
            'Converting entity type',
            'Slump sale and demergers',
          ],
        },
      ],
    },
    questions: {
      intro:
        'If your question looks anything like these, a 30-minute call with a Company Secretary is the fastest way to a clear answer.',
      items: [
        'Pvt Ltd or LLP for my startup?',
        'Which ROC filings do I owe this year?',
        'How do I add a new director?',
        'My DIR-3 KYC is overdue',
        'How do I close my company?',
        'Do I need a Company Secretary?',
        'How do I issue ESOPs?',
        'An investor asked for due diligence',
      ],
    },
    when: {
      eyebrow: 'Key compliances',
      heading: 'Company filings you can’t afford to miss.',
      text: 'Late ROC filings attract additional fees for every day of delay. These are the core annual requirements.',
      table: {
        head: ['Compliance', 'Applies to', 'Frequency', 'Deadline'],
        rows: [
          {
            name: 'Annual return',
            note: 'MGT-7 / MGT-7A',
            cells: ['All companies', 'Annual', 'Within 60 days of the AGM'],
          },
          {
            name: 'Financial statements',
            note: 'AOC-4',
            cells: ['All companies', 'Annual', 'Within 30 days of the AGM'],
          },
          {
            name: 'Board meetings',
            cells: ['All companies', 'At least 4 a year', 'Minutes within 30 days of each meeting'],
          },
          {
            name: 'DIR-3 KYC',
            cells: ['Every director with a DIN', 'Annual', '30 September'],
          },
          {
            name: 'MSME Form I',
            cells: ['Companies with dues to MSMEs over 45 days', 'Half-yearly', '30 April and 31 October'],
          },
          {
            name: 'Secretarial audit',
            note: 'MR-3',
            cells: ['Listed and specified public / private companies', 'Annual', 'With the annual return'],
          },
        ],
      },
    },
    service: {
      message: 'Hi Counsellore, I would like a quote for a CS-related service.',
      anchor: 'start',
      ids: ['pvt-ltd', 'opc', 'roc-annual', 'dsc'],
    },
    process:
      'Walk through your company’s situation with a CS and leave knowing which filings apply, what they need, and by when.',
    faqHeading: 'Questions about consulting a Company Secretary',
    faqs: [
      {
        question: 'Can Counsellore register my company or do the MCA filings?',
        answer:
          'Yes. A consultation is advice on a call. If you want the work done, [Counsellore Services](/services) handles Private Limited and OPC registration, annual ROC filings and DSCs. Message us on WhatsApp at {whatsapp} for a quote.',
      },
      {
        question: 'What should I keep ready before the call?',
        answer:
          'Your company’s CIN, latest financial statements, and any MCA notice or document your question is about.',
      },
      {
        question: 'Are the Company Secretaries verified?',
        answer: 'Yes. Every CS is checked against ICSI membership before they can take consultations on Counsellore.',
      },
      {
        question: 'I’m only planning a business. Is it too early to call?',
        answer: 'No. Choosing the right structure before you register is one of the most valuable calls you can make.',
      },
    ],
    cta: {
      heading: 'Keep your company compliant. Talk to a CS.',
      text: 'Verified Company Secretaries, one call away. {fee}, no retainer.',
      button: 'Book a CS →',
    },
  },
  lawyer: {
    title: 'Get legal advice from a verified lawyer online | Counsellore',
    description:
      'Talk to a verified lawyer about contracts, legal notices, property, family matters, IP and workplace issues. ₹590 per consultation by phone, anywhere in India.',
    hero: {
      lead: 'Legal advice,',
      emphasis: 'before it becomes a dispute.',
      text: 'Understand your rights, your options and your next step on contracts, notices, property, family or workplace matters. Every lawyer on Counsellore is verified against Bar Council registration.',
    },
    areas: {
      heading: 'What you can talk to a lawyer about.',
      intro: 'Consultations are advisory: you get a clear view of where you stand and what to do next.',
      items: [
        {
          title: 'Contracts & agreements',
          summary: 'Read it properly before you sign.',
          points: [
            'Business contracts and NDAs',
            'Employment agreements',
            'Rental and lease agreements',
            'Founder and partnership deeds',
          ],
        },
        {
          title: 'Notices & recovery',
          summary: 'Respond on time, and correctly.',
          points: [
            'Replying to a legal notice',
            'Sending a legal notice',
            'Cheque bounce (section 138)',
            'Debt recovery options',
          ],
        },
        {
          title: 'Property & civil',
          summary: 'Protect what you own.',
          points: [
            'Title due diligence',
            'Property registration and mutation',
            'Land and tenancy disputes',
            'Real estate transactions',
          ],
        },
        {
          title: 'Family & matrimonial',
          summary: 'Sensitive matters, handled with care.',
          points: [
            'Marriage registration',
            'Divorce and separation',
            'Child custody and guardianship',
            'Maintenance and alimony',
          ],
        },
        {
          title: 'Intellectual property',
          summary: 'Protect your brand and work.',
          points: ['Trademark registration', 'Copyright', 'IP licensing and transfer', 'Infringement advice'],
        },
        {
          title: 'Work, consumer & criminal',
          summary: 'Advisory guidance.',
          points: [
            'POSH policy and workplace issues',
            'Termination and severance',
            'Consumer complaints',
            'FIRs and bail (advisory only)',
          ],
        },
      ],
    },
    questions: {
      intro:
        'If your question looks anything like these, a 30-minute call with a lawyer is the fastest way to a clear answer.',
      items: [
        'I received a legal notice',
        'A client hasn’t paid me',
        'My cheque bounced',
        'Can you check this contract?',
        'How do I register a trademark?',
        'My landlord won’t return my deposit',
        'Is this property title clean?',
        'What are my rights at work?',
      ],
    },
    when: {
      eyebrow: 'When to call',
      heading: 'The best time to call a lawyer is earlier than you think.',
      text: 'A short call before you act is almost always cheaper than fixing a problem afterwards.',
      moments: [
        {
          title: 'Before you sign',
          text: 'Contracts, rental agreements, partnership and employment terms.',
        },
        {
          title: 'When a notice arrives',
          text: 'Legal notices have deadlines. Know your position before you reply.',
        },
        {
          title: 'Before you send a notice',
          text: 'Unpaid dues, a bounced cheque or a breach. Get the wording right.',
        },
        {
          title: 'Before you buy property',
          text: 'Check the title and documents before money changes hands.',
        },
        {
          title: 'When something goes wrong at work',
          text: 'Termination, harassment or unpaid salary. Understand your rights.',
        },
      ],
    },
    service: {
      message: 'Hi Counsellore, I would like a quote for a lawyer-related service.',
      anchor: 'brand',
      ids: ['tm-filing', 'tm-objection'],
    },
    process:
      'Explain your situation to a lawyer in confidence and leave the call knowing your rights, your options and your next step.',
    faqHeading: 'Questions about consulting a lawyer',
    faqs: [
      {
        question: 'Can Counsellore file my trademark?',
        answer:
          'Yes. [Counsellore Services](/services#brand) handles trademark search and filing, and replies to objections and hearings. Message us on WhatsApp at {whatsapp} for a quote.',
      },
      {
        question: 'Will the lawyer represent me in court?',
        answer:
          'Consultations on Counsellore are advisory calls. If your matter needs representation, you can discuss engaging the lawyer directly after the call.',
      },
      {
        question: 'Is what I share confidential?',
        answer:
          'Yes. Professionals on Counsellore are bound by professional confidentiality. Share only what is needed for your question.',
      },
      {
        question: 'Are the lawyers verified?',
        answer:
          'Yes. Every lawyer is checked against Bar Council registration before they can take consultations on Counsellore.',
      },
      {
        question: 'What should I keep ready?',
        answer: 'The notice, agreement or documents your question is about, and the key dates involved.',
      },
    ],
    cta: {
      heading: 'Know where you stand. Talk to a lawyer.',
      text: 'Verified Lawyers, one call away. {fee}, no retainer.',
      button: 'Book a lawyer →',
    },
  },
};
