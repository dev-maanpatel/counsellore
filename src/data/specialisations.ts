import type { Role } from '@/types';

export interface Specialisation {
  name: string;
  /** What a professional can handle under this head. */
  areas: string[];
}

/** Professionals choose main heads, then the areas they handle under each. */
export const SPECIALISATIONS: Record<Role, Specialisation[]> = {
  ca: [
    {
      name: 'Taxation',
      areas: [
        'Direct Taxation (Income Tax, Corporate Tax)',
        'Indirect Taxation (GST)',
        'International Taxation',
        'Tax Planning & Optimization',
        'TDS/TCS Compliance',
        'Tax Assessments & Appeals',
      ],
    },
    {
      name: 'Audit & Assurance',
      areas: [
        'Statutory Audit',
        'Internal Audit',
        'Concurrent Audit',
        'Forensic Audit',
        'Management Audit',
        'GST Audit',
      ],
    },
    {
      name: 'Finance & Accounting',
      areas: [
        'Financial Statement Preparation',
        'Accounting & Bookkeeping',
        'MIS & Financial Reporting',
        'Cost Accounting',
        'Budgeting & Forecasting',
        'Financial Analysis',
      ],
    },
    {
      name: 'Business & Management Consulting',
      areas: [
        'Business Valuation',
        'Project Feasibility Reports',
        'Financial Modelling',
        'Start-up Advisory',
        'Due Diligence',
      ],
    },
    {
      name: 'CFO / Virtual CFO Services',
      areas: ['Cash Flow Management', 'Investor Reporting', 'Strategic Finance Advisory'],
    },
  ],
  cs: [
    {
      name: 'Corporate Laws & Compliance',
      areas: [
        'Incorporation & Company Formation',
        'Annual ROC Filings',
        'Drafting Board & Shareholder Resolutions',
        'Director & Shareholder Changes',
        'XBRL Filing',
      ],
    },
    {
      name: 'Secretarial Audit',
      areas: ['Secretarial Audit Reports under Companies Act, 2013', 'Compliance Certificate'],
    },
    {
      name: 'Corporate Governance',
      areas: ['Board Meeting Management', 'Drafting Notices, Minutes & Agendas', 'Corporate Policy Advisory'],
    },
    {
      name: 'FEMA & RBI Compliances',
      areas: ['FDI Reporting', 'ODI Reporting', 'Liaison Office Setup'],
    },
    {
      name: 'Mergers, Amalgamations & Restructuring',
      areas: ['Due Diligence', 'Drafting Schemes', 'Legal Documentation'],
    },
  ],
  lawyer: [
    {
      name: 'Corporate & Commercial Law',
      areas: [
        'Contract Drafting & Review',
        'Business Agreements & MoUs',
        'Partnership & LLP Agreements',
        'Corporate Disputes',
      ],
    },
    {
      name: 'Civil & Criminal Law',
      areas: ['Civil Litigation', 'Criminal Defense & Bail Matters', 'Consumer Court Cases'],
    },
    {
      name: 'Family & Personal Law',
      areas: ['Marriage & Divorce Matters', 'Succession & Inheritance', 'Domestic Violence Cases'],
    },
    {
      name: 'Intellectual Property Rights',
      areas: ['Trademark Registration & Disputes', 'Copyrights', 'Patents Advisory'],
    },
    {
      name: 'Real Estate & Property Law',
      areas: ['Title Verification', 'Sale/Purchase/Lease Deeds', 'RERA Advisory'],
    },
  ],
};
