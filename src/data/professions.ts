import type { Role } from '@/types';

export interface Profession {
  label: string;
  plural: string;
  short: string;
  /** Short plural used in filters and buttons. */
  shortPlural: string;
  /** With its article, for sentences such as "Talk to a CA". */
  withArticle: string;
  /** Registration body. */
  body: string;
  path: string;
}

export const PROFESSIONS: Record<Role, Profession> = {
  ca: {
    label: 'Chartered Accountant',
    plural: 'Chartered Accountants',
    short: 'CA',
    shortPlural: 'CAs',
    withArticle: 'a CA',
    body: 'ICAI',
    path: '/chartered-accountants',
  },
  cs: {
    label: 'Company Secretary',
    plural: 'Company Secretaries',
    short: 'CS',
    shortPlural: 'CSs',
    withArticle: 'a Company Secretary',
    body: 'ICSI',
    path: '/company-secretaries',
  },
  lawyer: {
    label: 'Lawyer',
    plural: 'Lawyers',
    short: 'Lawyer',
    shortPlural: 'Lawyers',
    withArticle: 'a lawyer',
    body: 'Bar Council',
    path: '/lawyers',
  },
};

export const ROLES = Object.keys(PROFESSIONS) as Role[];
export const isRole = (v: string | null | undefined): v is Role => !!v && v in PROFESSIONS;
