import { today } from '@/lib/dates';

export interface Deadline {
  date: Date;
  name: string;
  who: string;
  tag: 'Income tax' | 'GST' | 'Company law';
}

const MONTHLY: (Omit<Deadline, 'date'> & { day: number })[] = [
  {
    day: 7,
    name: 'TDS / TCS payment',
    who: 'For tax deducted or collected last month',
    tag: 'Income tax',
  },
  {
    day: 11,
    name: 'GSTR-1',
    who: 'Outward supplies for last month (monthly filers)',
    tag: 'GST',
  },
  {
    day: 20,
    name: 'GSTR-3B',
    who: 'Summary return and tax payment for last month',
    tag: 'GST',
  },
];

/** [month, day, name, who it applies to, tag] */
const YEARLY: [number, number, string, string, Deadline['tag']][] = [
  [6, 15, 'Advance tax, 1st instalment', '15% of estimated tax for the year', 'Income tax'],
  [9, 15, 'Advance tax, 2nd instalment', '45% of estimated tax for the year', 'Income tax'],
  [12, 15, 'Advance tax, 3rd instalment', '75% of estimated tax for the year', 'Income tax'],
  [3, 15, 'Advance tax, final instalment', '100% of estimated tax for the year', 'Income tax'],
  [7, 31, 'ITR filing (no audit)', 'Individuals whose accounts do not need an audit', 'Income tax'],
  [9, 30, 'Tax audit report', 'Turnover over ₹1 crore, or professional receipts over ₹50 lakh', 'Income tax'],
  [9, 30, 'DIR-3 KYC', 'Every director with a DIN', 'Company law'],
  [10, 31, 'ITR filing (audit cases)', 'Taxpayers whose accounts need an audit', 'Income tax'],
  [12, 31, 'GSTR-9 annual return', 'Registered businesses with turnover of ₹2 crore or more', 'GST'],
  [5, 31, 'TDS return (Jan to Mar)', 'Forms 24Q, 26Q and 27EQ', 'Income tax'],
  [7, 31, 'TDS return (Apr to Jun)', 'Forms 24Q, 26Q and 27EQ', 'Income tax'],
  [10, 31, 'TDS return (Jul to Sep)', 'Forms 24Q, 26Q and 27EQ', 'Income tax'],
  [1, 31, 'TDS return (Oct to Dec)', 'Forms 24Q, 26Q and 27EQ', 'Income tax'],
];

/** The next statutory due dates, computed from today. */
export function upcomingDeadlines(count: number): Deadline[] {
  const now = today();
  const year = now.getFullYear();
  const all: Deadline[] = [];
  for (let k = 0; k < 3; k++) {
    MONTHLY.forEach(({ day, ...rest }) => all.push({ ...rest, date: new Date(year, now.getMonth() + k, day) }));
  }
  [year, year + 1].forEach((y) =>
    YEARLY.forEach(([m, d, name, who, tag]) => all.push({ date: new Date(y, m - 1, d), name, who, tag })),
  );
  return all
    .filter((d) => d.date >= now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, count);
}
