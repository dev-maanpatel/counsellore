import { storage } from '@/lib/storage';
import { slugify, uid } from '@/lib/format';
import { getExpert, saveListing } from '@/services/experts';
import type { Application } from '@/types';

export const getApplications = () => storage.get<Application[]>('applications', []);
export const getApplication = (ref: string) => getApplications().find((a) => a.ref === ref);

/** INTEGRATION POINT: the live site must also upload the documents. This build keeps only their names. */
export function submitApplication(input: Omit<Application, 'ref' | 'status' | 'submittedAt'>): string {
  const ref = uid('APP');
  const application: Application = {
    ...input,
    ref,
    status: 'pending',
    submittedAt: new Date().toISOString(),
  };
  storage.set('applications', [...getApplications(), application]);
  return ref;
}

const update = (ref: string, patch: Partial<Application>) =>
  storage.set(
    'applications',
    getApplications().map((a) => (a.ref === ref ? { ...a, ...patch } : a)),
  );

export function approveApplication(a: Application, by: string) {
  let id = `pro-${slugify(a.name, 40)}`;
  if (getExpert(id)) id += `-${a.ref.slice(-4).toLowerCase()}`;
  const decidedAt = new Date().toISOString();
  update(a.ref, { status: 'approved', expertId: id, decidedAt, decidedBy: by });
  saveListing(id, {
    name: a.name,
    role: a.profession,
    specialisations: a.specialisations,
    subs: a.subs,
    bio: a.bio,
    joined: decidedAt,
  });
}

export const rejectApplication = (ref: string, reason: string, by: string) =>
  update(ref, {
    status: 'rejected',
    reason,
    decidedAt: new Date().toISOString(),
    decidedBy: by,
  });
