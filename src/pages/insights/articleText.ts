const files = import.meta.glob<string>('/src/content/articles/*.md', { query: '?raw', import: 'default' });

/** Markdown of a built-in guide, or '' when there is none. Loaded only when the guide is opened. */
export const loadArticle = async (slug: string): Promise<string> =>
  (await files[`/src/content/articles/${slug}.md`]?.()) ?? '';
