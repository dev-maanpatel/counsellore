/** Shapes of every stored record. A backend should return exactly these. */

export type Role = 'ca' | 'cs' | 'lawyer';
/** Specialisation heads mapped to the areas handled under each. */
export type SubAreas = Record<string, string[]>;

export interface Settings {
  fee: number;
  /** Digits only, with country code. */
  waNumber: string;
  waDisplay: string;
  supportEmail: string;
  supportPhone: string;
  company: CompanyDetails;
  callMinutes: number;
  bookingsOpen: boolean;
  announcement: string;
  admins: Admin[];
}
export interface CompanyDetails {
  name: string;
  address: string;
  gstin: string;
  hsn: string;
}
export interface Admin {
  email: string;
  name: string;
}

export interface BaseExpert {
  id: string;
  name: string;
  role: Role;
  specialisations: string[];
  /** Days from tomorrow to the first open day under the default pattern; null = fully booked. */
  firstFree: number | null;
}
export interface Expert extends BaseExpert {
  subs: SubAreas;
  bio: string;
  photo: string;
  status: 'active' | 'suspended';
  joined?: string;
}
export interface Slot {
  date: Date;
  /** HH:MM, 24 hour, IST. */
  time: string;
}

/** Weekly availability saved by a professional. Keys of `week` are 0 (Sunday) to 6. */
export interface Schedule {
  week: Record<number, string[]>;
  /** Days off, yyyy-mm-dd. */
  off: string[];
  repeat?: boolean;
  /** Last day covered when the schedule does not repeat. */
  until?: string;
}
export interface ProProfile {
  bio: string;
  languages: string;
  years: string;
  specs: string[];
  subs?: SubAreas;
  photo?: string;
}

export interface ClientDetails {
  name: string;
  email: string;
  phone: string;
}
export interface Payment {
  paymentId: string;
  method: string;
  paidAt: string;
}
export interface Refund {
  status: 'refunded';
  at: string;
  by: string;
  reason: string;
}
export interface Booking {
  id: string;
  expertId: string;
  date: string;
  time: string;
  minutes: number;
  fee: number;
  status: 'confirmed' | 'completed' | 'cancelled';
  question: string;
  client: ClientDetails;
  createdAt: string;
  invoiceNo: string;
  payment?: Payment;
  refund?: Refund;
  rescheduledAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelledBy?: 'client' | 'admin';
  cancelReason?: string;
  adminNotes?: { text: string; by: string; at: string }[];
}
/** Public, anonymous record of a slot that is in use. */
export type TakenSlot = Pick<Booking, 'expertId' | 'date' | 'time' | 'status'>;

export interface PasswordHash {
  /** Salt, base64. */
  s: string;
  /** Hash, base64. */
  h: string;
  /** PBKDF2 iterations. */
  i: number;
}
export interface Account {
  name: string;
  phone: string;
  createdAt: string;
  verified: boolean;
  verifiedAt?: string;
  verifiedBy?: string;
  lastSignIn?: string;
  source?: string;
  pw?: PasswordHash;
}
export interface Session {
  name: string;
  email: string;
  phone: string;
  role: 'client' | 'pro';
  since: string;
  expertId?: string;
}
export interface AdminSession extends Admin {
  since: string;
  mfa: 'email';
}
export interface UserFlag {
  blocked: boolean;
  reason: string;
  at: string;
  by: string;
}
export interface NotificationPrefs {
  remind: boolean;
  deadlines: boolean;
  guides: boolean;
}

export interface Application {
  ref: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  profession: Role;
  name: string;
  membership: string;
  email: string;
  phone: string;
  dob: string;
  bio: string;
  years: string;
  languages: string;
  specialisations: string[];
  subs: SubAreas;
  gstin: string;
  documents: { type: string; name: string; size: number }[];
  expertId?: string;
  decidedAt?: string;
  decidedBy?: string;
  reason?: string;
}

export interface Message {
  ref: string;
  at: string;
  status: 'new' | 'replied' | 'archived';
  who: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
}
export interface WaitlistEntry {
  expertId: string;
  phone: string;
  at: string;
}
export interface Subscriber {
  email: string;
  at: string;
  source: string;
}

export type PostStatus = 'published' | 'draft' | 'unpublished';
export interface Post {
  /** The slug for built-in guides, a generated id for posts written in the admin portal. */
  id: string;
  slug: string;
  category: string;
  /** Publish date, yyyy-mm-dd. */
  iso: string;
  author: string;
  minutes: number;
  title: string;
  summary: string;
  /** True for the guides that ship with the site (src/content/articles). */
  base: boolean;
  status: PostStatus;
  role?: Role;
  cover?: string;
  /** Markdown. Empty for a built-in guide whose text has not been replaced. */
  body?: string;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ServiceCategory {
  id: string;
  label: string;
}
export interface Service {
  id: string;
  category: string;
  role: Role;
  name: string;
  summary: string;
  included: string[];
  documents: string[];
  excluded: string[];
  timeline: string;
  popular?: boolean;
  hidden?: boolean;
}

export interface AuditEntry {
  at: string;
  by: string;
  action: string;
  detail: string;
}
