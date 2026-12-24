import { storage } from '@/lib/storage';
import { addDays, daysBetween, today, toYmd } from '@/lib/dates';
import { BASE_EXPERTS } from '@/data/experts';
import { SPECIALISATIONS } from '@/data/specialisations';
import { takenTimes } from '@/services/bookings';
import { getSettings } from '@/services/settings';
import type { BaseExpert, Expert, ProProfile, Role, Schedule, Slot, SubAreas } from '@/types';

/** Public listing of an approved professional: no contact details. */
interface Listing {
  name: string;
  role: Role;
  specialisations: string[];
  subs: SubAreas;
  bio: string;
  joined: string;
}
type StatusNote = { reason: string; at: string; by: string };

const getListings = () => storage.get<Record<string, Listing>>('listed', {});
export const saveListing = (id: string, listing: Listing) => storage.set('listed', { ...getListings(), [id]: listing });

/** Only a JPEG data URL made by the site's own cropper is ever shown. */
export const isPhoto = (v: unknown): v is string =>
  typeof v === 'string' && v.length < 120_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v);

/** Keep known heads, in the official order. */
const cleanSpecialisations = (role: Role, names: string[]) =>
  SPECIALISATIONS[role].map((s) => s.name).filter((n) => names.includes(n));

/** Keep known areas, under heads the expert has. */
function cleanSubs(role: Role, names: string[], subs: SubAreas = {}): SubAreas {
  const out: SubAreas = {};
  SPECIALISATIONS[role].forEach(({ name, areas }) => {
    const kept = names.includes(name) ? areas.filter((a) => subs[name]?.includes(a)) : [];
    if (kept.length) out[name] = kept;
  });
  return out;
}

export const getProProfile = (id: string) => storage.get<ProProfile | null>(`proProfile:${id}`, null);
export const saveProProfile = (id: string, profile: ProProfile) => storage.set(`proProfile:${id}`, profile);

const getStatuses = () => storage.get<Record<string, 'suspended'>>('proStatus', {});
export const getStatusNote = (id: string) => storage.get<Record<string, StatusNote>>('proStatusNote', {})[id];

export function suspendExpert(id: string, reason: string, by: string) {
  storage.set('proStatus', { ...getStatuses(), [id]: 'suspended' });
  const notes = storage.get<Record<string, StatusNote>>('proStatusNote', {});
  storage.set('proStatusNote', {
    ...notes,
    [id]: { reason, at: new Date().toISOString(), by },
  });
}
export function reactivateExpert(id: string) {
  const statuses = { ...getStatuses() };
  const notes = {
    ...storage.get<Record<string, StatusNote>>('proStatusNote', {}),
  };
  delete statuses[id];
  delete notes[id];
  storage.set('proStatus', statuses);
  storage.set('proStatusNote', notes);
}

export const isFoundingExpert = (id: string) => BASE_EXPERTS.some((e) => e.id === id);

/** Everyone: the founding team and approved applicants, with their own profile edits applied. */
export function getAllExperts(): Expert[] {
  const statuses = getStatuses();
  const listed = Object.entries(getListings()).map(([id, l]) => ({
    ...l,
    id,
    firstFree: 0,
  }));
  const people: (BaseExpert & Partial<Listing>)[] = [...BASE_EXPERTS, ...listed];
  return people.map((e) => {
    const profile = getProProfile(e.id);
    const own = profile?.specs.length ? profile : null;
    const specialisations = cleanSpecialisations(e.role, own?.specs ?? e.specialisations);
    return {
      ...e,
      specialisations,
      subs: cleanSubs(e.role, specialisations, own ? own.subs : e.subs),
      bio: profile?.bio || e.bio || '',
      photo: isPhoto(profile?.photo) ? profile.photo : '',
      status: statuses[e.id] ?? 'active',
    };
  });
}

/** Experts visitors can see and book. */
export const getExperts = () => getAllExperts().filter((e) => e.status === 'active');
export const getExpert = (id: string | undefined) => getAllExperts().find((e) => e.id === id);
export const expertName = (id: string) => getExpert(id)?.name ?? 'Removed expert';
export const allAreas = (subs: SubAreas) => Object.values(subs).flat();

/* ---------- Availability ---------- */

export const SLOT_TIMES = ['10:00', '11:00', '12:00', '15:00', '16:00', '17:00', '18:00'];

export const getSchedule = (id: string) => storage.get<Schedule | null>(`schedule:${id}`, null);
export const saveSchedule = (id: string, schedule: Schedule) => storage.set(`schedule:${id}`, schedule);

/** FNV-1a. Gives each expert a stable, varied default pattern until they save their own schedule. */
function hash(s: string): number {
  let h = 2_166_136_261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16_777_619);
  return h >>> 0;
}

/** Open times for an expert on a date, minus anything already booked. */
export function slotsFor(expert: Expert, date: Date): string[] {
  if (expert.status !== 'active' || !getSettings().bookingsOpen) return [];
  const ymd = toYmd(date);
  const saved = getSchedule(expert.id);
  let open: string[];
  if (saved) {
    if (daysBetween(today(), date) < 1 || saved.off?.includes(ymd)) return [];
    /* A schedule that does not repeat only covers the week it was saved for. */
    if (saved.repeat === false && saved.until && ymd > saved.until) return [];
    open = [...(saved.week[date.getDay()] ?? [])].sort();
  } else {
    if (expert.firstFree === null || date.getDay() === 0) return [];
    if (daysBetween(addDays(today(), 1 + expert.firstFree), date) < 0) return [];
    open = SLOT_TIMES.filter((t) => hash(expert.id + ymd + t) % 5 > 1);
  }
  const taken = takenTimes(expert.id, ymd);
  return open.filter((t) => !taken.includes(t));
}

/** The first free slot in the next three weeks. */
export function nextSlot(expert: Expert): Slot | null {
  for (let i = 1; i <= 21; i++) {
    const date = addDays(today(), i);
    const [time] = slotsFor(expert, date);
    if (time) return { date, time };
  }
  return null;
}

export type ExpertWithSlot = Expert & { next: Slot | null };

/** Bookable experts, soonest free first, fully booked last. */
export function getExpertsByAvailability(): ExpertWithSlot[] {
  const at = (s: Slot | null) => s?.date.getTime() ?? Number.MAX_SAFE_INTEGER;
  return getExperts()
    .map((e) => ({ ...e, next: nextSlot(e) }))
    .sort(
      (a, b) =>
        at(a.next) - at(b.next) ||
        (a.next?.time ?? '').localeCompare(b.next?.time ?? '') ||
        a.name.localeCompare(b.name),
    );
}
