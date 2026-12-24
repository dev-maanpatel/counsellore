import { storage } from '@/lib/storage';
import type { CompanyDetails, Settings } from '@/types';

export const DEFAULT_SETTINGS: Settings = {
  fee: 590,
  waNumber: '916354829011',
  waDisplay: '+91 63548 29011',
  supportEmail: 'support@counsellore.com',
  supportPhone: '+91 90164 77418',
  /* From the GST registration certificate (Form GST REG-06, issued 20/12/2025). */
  company: {
    name: 'Counsellore LLP',
    address: 'Vesu, Surat, Gujarat 395007',
    gstin: '24AAVFC8861G1ZY',
    hsn: '998311',
  },
  callMinutes: 30,
  bookingsOpen: true,
  announcement: '',
  admins: [{ email: 'admin@counsellore.com', name: 'Admin' }],
};

export function getSettings(): Settings {
  const saved = storage.get<Partial<Settings>>('settings', {});
  /* Invoice fields saved empty fall back to the registered details. */
  const company = { ...DEFAULT_SETTINGS.company };
  (Object.keys(company) as (keyof CompanyDetails)[]).forEach((k) => {
    company[k] = saved.company?.[k] || company[k];
  });
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    fee: Number(saved.fee) || DEFAULT_SETTINGS.fee,
    company,
  };
}

export const saveSettings = (patch: Partial<Settings>) =>
  storage.set('settings', {
    ...storage.get<Partial<Settings>>('settings', {}),
    ...patch,
  });

/** WhatsApp chat link with a prefilled message. */
export const whatsappLink = (message = 'Hi Counsellore, I would like to know more about your services.') =>
  `https://wa.me/${getSettings().waNumber}?text=${encodeURIComponent(message)}`;
