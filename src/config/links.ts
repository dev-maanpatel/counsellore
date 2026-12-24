export const SOCIAL_LINKS = [
  { name: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/company/counsellore/' },
  { name: 'Instagram', icon: 'instagram', href: 'https://www.instagram.com/counsellore_' },
  { name: 'X', icon: 'x', href: 'https://x.com/counsellore25' },
  { name: 'YouTube', icon: 'youtube', href: 'https://www.youtube.com/@Counsellore' },
  { name: 'Facebook', icon: 'facebook', href: 'https://www.facebook.com/share/179GTpFPyM/' },
] as const;

/**
 * Where to go after signing in, from ?next=. Only paths on this site are accepted, so a crafted
 * link cannot send someone elsewhere.
 */
export const safeNext = (next: string | null, fallback: string) =>
  next && /^\/(?![/\\])/.test(next) ? next : fallback;

export const loginPath = (next?: string, pro = false) => {
  const params = new URLSearchParams();
  if (pro) params.set('pro', '1');
  if (next) params.set('next', next);
  const query = params.toString();
  return `/login${query && `?${query}`}`;
};
