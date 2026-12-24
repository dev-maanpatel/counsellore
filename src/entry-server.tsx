/** Used at build time only, by scripts/prerender.mjs: what to write into the HTML file of each page. */
import { renderToString } from 'react-dom/server';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router';
import { routes } from '@/app/routes';
import { ARTICLE_BODY_CLASS, PAGES, SITE_URL, type PageConfig } from '@/config/pages';
import { GUIDES } from '@/data/insights';

export interface PrerenderedPage {
  /** Path of the HTML file inside dist. */
  file: string;
  head: string;
  bodyClass: string;
  lang: string;
  html: string;
}

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const meta = (key: 'name' | 'property', name: string, content: string) =>
  `<meta ${key}="${name}" content="${escape(content)}">`;

const handler = createStaticHandler(routes);

async function render(path: string): Promise<string> {
  const context = await handler.query(new Request(new URL(path, SITE_URL)));
  if (context instanceof Response) throw new Error(`${path} redirects and cannot be prerendered`);
  if (context.errors) throw new Error(`${path} failed`, { cause: Object.values(context.errors)[0] });
  const router = createStaticRouter(handler.dataRoutes, context);
  return renderToString(<StaticRouterProvider router={router} context={context} hydrate={false} />);
}

async function sitePage({ path, title, description, noindex, bodyClass }: PageConfig): Promise<PrerenderedPage> {
  /* Private pages depend on who is signed in, so only their head is written. */
  const isPrivate = noindex && path !== PAGES.notFound.path;
  return {
    file: path === '/' ? 'index.html' : `${path.slice(1)}.html`,
    head: [
      `<title>${escape(title)}</title>`,
      description && meta('name', 'description', description),
      noindex && meta('name', 'robots', 'noindex'),
    ]
      .filter(Boolean)
      .join('\n    '),
    bodyClass,
    lang: 'en',
    html: isPrivate ? '' : await render(path),
  };
}

async function articlePage(guide: (typeof GUIDES)[number]): Promise<PrerenderedPage> {
  const { slug, title, metaDescription, iso, author } = guide;
  const url = `${SITE_URL}/articles/${slug}`;
  const image = `${SITE_URL}/assets/insights/${slug}.jpg`;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: metaDescription,
    datePublished: iso,
    author: { '@type': 'Person', name: author },
    publisher: { '@type': 'Organization', name: 'Counsellore' },
    image,
    mainEntityOfPage: url,
  };
  return {
    file: `articles/${slug}.html`,
    head: [
      `<title>${escape(title)} | Counsellore Insights</title>`,
      meta('name', 'description', metaDescription),
      `<link rel="canonical" href="${url}">`,
      meta('property', 'og:type', 'article'),
      meta('property', 'og:title', title),
      meta('property', 'og:description', metaDescription),
      meta('property', 'og:image', image),
      `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`,
    ].join('\n    '),
    bodyClass: ARTICLE_BODY_CLASS,
    lang: 'en-IN',
    html: await render(`/articles/${slug}`),
  };
}

export const prerenderAll = () =>
  Promise.all([
    ...Object.values(PAGES).map(sitePage),
    /* Posts written in the admin portal are read from storage in the browser. */
    sitePage({
      path: '/articles/post',
      title: 'Counsellore Insights',
      noindex: true,
      bodyClass: ARTICLE_BODY_CLASS,
    }),
    ...GUIDES.map(articlePage),
  ]);
