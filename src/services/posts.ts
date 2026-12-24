import { storage } from '@/lib/storage';
import { slugify, uid } from '@/lib/format';
import { GUIDES } from '@/data/insights';
import type { Post, PostStatus, Role } from '@/types';

type PostEdits = Record<string, Partial<Post>>;
const getEdits = () => storage.get<PostEdits>('postEdits', {});
const getPortalPosts = () => storage.get<Post[]>('posts', []);

/** Every post the admin portal can see: built-in guides with admin edits applied, and portal posts. Newest first. */
export function getAllPosts(): Post[] {
  const edits = getEdits();
  const guides = GUIDES.map((g): Post => ({
    status: 'published',
    ...g,
    ...edits[g.slug],
    id: g.slug,
    base: true,
  }));
  return [...getPortalPosts(), ...guides].sort((a, b) => b.iso.localeCompare(a.iso));
}
export const getPublishedPosts = () => getAllPosts().filter((p) => p.status === 'published');
export const getPost = (id: string | null | undefined) => getAllPosts().find((p) => p.id === id);

export const postPath = (p: Post) => (p.base ? `/articles/${p.slug}` : `/articles/post?id=${encodeURIComponent(p.id)}`);
export const postPreviewPath = (p: Post) => `${postPath(p)}${p.base ? '?' : '&'}preview=1`;

export const defaultCover = (p: Pick<Post, 'base' | 'slug'>) => `/assets/insights/${p.base ? p.slug : 'default'}.jpg`;
export const coverUrl = (p: Post) => p.cover || defaultCover(p);

/** Which profession the "book a call" links on a post lead to. */
export const postRole = (p: Pick<Post, 'role' | 'author' | 'category'>): Role =>
  p.role ?? (/^CS\b/.test(p.author) ? 'cs' : p.category === 'Legal' ? 'lawyer' : 'ca');

export const readMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));

export type PostFields = Pick<Post, 'title' | 'summary' | 'category' | 'author' | 'iso'> & {
  role: Role;
  cover: string;
  body: string;
};

/** False when the browser is out of storage. */
export function saveGuideEdits(slug: string, fields: PostFields, by: string): boolean {
  const { cover, body, ...rest } = fields;
  return storage.set('postEdits', {
    ...getEdits(),
    [slug]: {
      ...rest,
      ...(cover && { cover }),
      ...(body && { body, minutes: readMinutes(body) }),
      status: 'published',
      updatedAt: new Date().toISOString(),
      updatedBy: by,
    } satisfies Partial<Post>,
  });
}
export function resetGuide(slug: string) {
  const edits = { ...getEdits() };
  delete edits[slug];
  storage.set('postEdits', edits);
}

/** Create (no id) or update a portal post. Returns its id, or null when the browser is out of storage. */
export function savePost(id: string | null, fields: PostFields, status: PostStatus, by: string): string | null {
  const posts = getPortalPosts();
  const now = new Date().toISOString();
  const common = {
    ...fields,
    minutes: readMinutes(fields.body),
    status,
    updatedAt: now,
    updatedBy: by,
  };
  if (id) {
    const next = posts.map((p) => (p.id === id ? { ...p, ...common } : p));
    return storage.set('posts', next) ? id : null;
  }
  let slug = slugify(fields.title) || 'post';
  if (getAllPosts().some((p) => p.slug === slug)) slug += `-${Date.now().toString(36).slice(-4)}`;
  const post: Post = {
    ...common,
    id: uid('P'),
    slug,
    base: false,
    createdAt: now,
  };
  return storage.set('posts', [...posts, post]) ? post.id : null;
}

export function hidePost(post: Post) {
  const patch: Partial<Post> = {
    status: 'unpublished',
    updatedAt: new Date().toISOString(),
  };
  if (post.base) {
    const edits = getEdits();
    storage.set('postEdits', {
      ...edits,
      [post.slug]: { ...edits[post.slug], ...patch },
    });
  } else {
    storage.set(
      'posts',
      getPortalPosts().map((p) => (p.id === post.id ? { ...p, ...patch } : p)),
    );
  }
}
export const deletePost = (id: string) =>
  storage.set(
    'posts',
    getPortalPosts().filter((p) => p.id !== id),
  );
