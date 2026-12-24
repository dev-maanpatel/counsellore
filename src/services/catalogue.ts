import { storage } from '@/lib/storage';
import { BASE_SERVICES } from '@/data/services';
import type { Service } from '@/types';

export type ServiceEdit = Partial<Pick<Service, 'name' | 'summary' | 'timeline' | 'popular' | 'hidden'>>;

export const getServiceEdits = () => storage.get<Record<string, ServiceEdit>>('serviceEdits', {});

/** The catalogue with admin edits applied, hidden services included. */
export function getAllServices(): Service[] {
  const edits = getServiceEdits();
  return BASE_SERVICES.map((s) => ({ ...s, ...edits[s.id] }));
}
export const getServices = () => getAllServices().filter((s) => !s.hidden);

export const editService = (id: string, edit: ServiceEdit) =>
  storage.set('serviceEdits', {
    ...getServiceEdits(),
    [id]: { ...getServiceEdits()[id], ...edit },
  });

export function resetService(id: string) {
  const edits = { ...getServiceEdits() };
  delete edits[id];
  storage.set('serviceEdits', edits);
}
