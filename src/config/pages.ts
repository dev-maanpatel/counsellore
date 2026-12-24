import { PROFESSION_PAGES } from '@/data/professionPages';

export interface PageConfig {
  path: string;
  title: string;
  description?: string;
  /** Keep out of search results. Private pages are not prerendered either. */
  noindex?: boolean;
  /** Class on <body>. Each page's stylesheet in src/styles/pages is scoped to it. */
  bodyClass: string;
}

/** Title, search description and stylesheet scope of every page except articles. */
export const PAGES = {
  home: {
    path: '/',
    title: 'Counsellore | Talk to a verified CA, CS or Lawyer',
    description:
      'Book a direct call with a verified Chartered Accountant, Company Secretary or Lawyer in India. Clear answers on tax, GST, company law and legal matters. ₹590 per consultation, no retainer.',
    bodyClass: 'page-home',
  },
  experts: {
    path: '/experts',
    title: 'Find a verified CA, CS or Lawyer | Counsellore',
    description:
      'Browse verified Chartered Accountants, Company Secretaries and Lawyers on Counsellore. See specialisations and availability, then book a ₹590 consultation.',
    bodyClass: 'page-experts',
  },
  ca: {
    path: '/chartered-accountants',
    title: PROFESSION_PAGES.ca.title,
    description: PROFESSION_PAGES.ca.description,
    bodyClass: 'page-profession',
  },
  cs: {
    path: '/company-secretaries',
    title: PROFESSION_PAGES.cs.title,
    description: PROFESSION_PAGES.cs.description,
    bodyClass: 'page-profession',
  },
  lawyer: {
    path: '/lawyers',
    title: PROFESSION_PAGES.lawyer.title,
    description: PROFESSION_PAGES.lawyer.description,
    bodyClass: 'page-profession',
  },
  services: {
    path: '/services',
    title: 'Counsellore Services | Company, GST, FSSAI and trademark registration',
    description:
      'Counsellore handles the work for you: company and OPC registration, GST, Udyam and FSSAI registration, trademark filing, GST returns and annual ROC compliance. Get a quote on WhatsApp.',
    bodyClass: 'page-services',
  },
  insights: {
    path: '/insights',
    title: 'Counsellore Insights | Tax, GST, company law and legal guides',
    description:
      'Plain-language guides on income tax, GST, company law, legal notices and business finance, written by verified CAs, CSs and Lawyers.',
    bodyClass: 'page-insights',
  },
  about: {
    path: '/about',
    title: 'About Counsellore | Verified CAs, CSs and Lawyers, one call away',
    description:
      "Counsellore was built for people who don't know what applies to them but know they need to get it right. Learn why we exist and how we verify every expert.",
    bodyClass: 'page-about',
  },
  contact: {
    path: '/contact',
    title: 'Contact Counsellore | Support for clients and professionals',
    description:
      'Questions about a booking, a payment or joining as a professional? Call +91 90164 77418 or email support@counsellore.com.',
    bodyClass: 'page-contact',
  },
  forProfessionals: {
    path: '/for-professionals',
    title: 'Join Counsellore as a CA, CS or Lawyer | For professionals',
    description:
      'Verified Chartered Accountants, Company Secretaries and Lawyers: take paid consultations from clients across India, on your own schedule. Apply to join Counsellore.',
    bodyClass: 'page-for-professionals',
  },
  terms: {
    path: '/terms',
    title: 'Terms of use | Counsellore',
    description: 'The rules for using Counsellore, for clients and professionals.',
    bodyClass: 'page-legal',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy policy | Counsellore',
    description: 'What we collect, why, and the rights you have over your data.',
    bodyClass: 'page-legal',
  },
  refund: {
    path: '/refund',
    title: 'Refund policy | Counsellore',
    description: 'When a consultation can be refunded, and how to ask.',
    bodyClass: 'page-legal',
  },
  notFound: {
    path: '/404',
    title: 'Page not found | Counsellore',
    noindex: true,
    bodyClass: 'page-not-found',
  },
  login: {
    path: '/login',
    title: 'Sign in | Counsellore',
    description: 'Sign in to see your consultations and invoices, or create a Counsellore account.',
    noindex: true,
    bodyClass: 'page-login',
  },
  invoice: {
    path: '/invoice',
    title: 'Invoice | Counsellore',
    noindex: true,
    bodyClass: 'page-invoice',
  },
  account: {
    path: '/account',
    title: 'My consultations | Counsellore',
    noindex: true,
    bodyClass: 'app',
  },
  proDashboard: {
    path: '/pro-dashboard',
    title: 'Professional dashboard | Counsellore',
    noindex: true,
    bodyClass: 'app page-pro-dashboard',
  },
  adminLogin: {
    path: '/admin/login',
    title: 'Admin sign in | Counsellore',
    noindex: true,
    bodyClass: 'page-admin-login',
  },
  admin: {
    path: '/admin',
    title: 'Admin | Counsellore',
    noindex: true,
    bodyClass: 'app admin',
  },
} satisfies Record<string, PageConfig>;

export type PageKey = keyof typeof PAGES;
export const ARTICLE_BODY_CLASS = 'page-article';
export const SITE_URL = 'https://counsellore.com';
