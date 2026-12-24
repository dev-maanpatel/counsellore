import { useMemo } from 'react';
import { Link, useLoaderData, useParams, useSearchParams, type LoaderFunctionArgs } from 'react-router';
import { Markdown } from '@/components/content/Markdown';
import { Avatar } from '@/components/experts/Avatar';
import { PostCard } from '@/components/insights/PostCard';
import { SplitText } from '@/components/motion/SplitText';
import { WhatsAppLink } from '@/components/ui/WhatsAppLink';
import { ARTICLE_BODY_CLASS } from '@/config/pages';
import { PROFESSIONS } from '@/data/professions';
import { useBodyClass, usePageMeta } from '@/hooks/usePage';
import { useScrollSpy } from '@/hooks/useScrollSpy';
import { useSettings } from '@/hooks/useSettings';
import { useStoreVersion } from '@/hooks/useStore';
import { formatDate } from '@/lib/dates';
import { initials } from '@/lib/format';
import { parseMarkdown, plainText } from '@/lib/markdown';
import { getExperts } from '@/services/experts';
import { coverUrl, getPost, getPublishedPosts, postRole } from '@/services/posts';
import { getAdminSession } from '@/services/session';
import type { Post } from '@/types';
import { loadArticle } from './articleText';
import { ReadingProgress } from './ReadingProgress';
import { ShareLinks } from './ShareLinks';

export const loader = ({ params }: LoaderFunctionArgs) => loadArticle(params.slug ?? '');

/** /articles/<slug> is a built-in guide; /articles/post?id=<id> is a post written in the admin portal. */
export function Component() {
  useStoreVersion();
  useBodyClass(ARTICLE_BODY_CLASS);
  const { slug } = useParams();
  const [params] = useSearchParams();
  const text = useLoaderData<string>();
  const post = getPost(slug === 'post' ? params.get('id') : slug);
  const previewing = params.get('preview') === '1' && !!getAdminSession();

  if (!post || (post.status !== 'published' && !previewing)) return <NotAvailable />;
  return <Article key={post.id} post={post} body={post.body || text} />;
}

function NotAvailable() {
  usePageMeta({ title: 'Article not available | Counsellore', noindex: true });
  return (
    <main id="main">
      <div className="not-found">
        <h1 style={{ fontSize: 34, marginBottom: 12 }}>This article is not available</h1>
        <p className="muted" style={{ marginBottom: 24 }}>
          It may have been moved or taken down. Browse the latest guides instead.
        </p>
        <Link className="btn btn-primary" to="/insights">
          Go to Insights
        </Link>
      </div>
    </main>
  );
}

function Article({ post, body }: { post: Post; body: string }) {
  usePageMeta({
    title: `${post.title} | Counsellore Insights`,
    description: post.summary,
    noindex: post.status !== 'published',
  });
  const { feeText } = useSettings();
  const role = postRole(post);
  const { withArticle } = PROFESSIONS[role];
  const expertsPath = `/experts?role=${role}`;
  const headings = useMemo(
    () => parseMarkdown(body).flatMap((b) => (b.type === 'heading' && b.level === 2 ? [b] : [])),
    [body],
  );
  const active = useScrollSpy(headings.map((h) => h.id));
  /* Same category first. */
  const related = getPublishedPosts()
    .filter((p) => p.id !== post.id)
    .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
    .slice(0, 3);

  return (
    <>
      <a className="sr-only" href="#prose">
        Skip to article
      </a>
      <ReadingProgress targetId="prose" />
      <main id="main">
        {post.status !== 'published' && (
          <div
            role="status"
            style={{
              background: 'var(--gold-50)',
              color: 'var(--gold-ink)',
              padding: '12px 20px',
              textAlign: 'center',
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Preview: this post is not published, so visitors cannot see it.
          </div>
        )}
        <header className="ah">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/insights">Insights</Link>
              <span aria-hidden="true">/</span>
              <span>{post.category}</span>
            </nav>
            <div className="cat">
              <span className="chip">{post.category}</span>
            </div>
            <SplitText as="h1">{post.title}</SplitText>
            <p className="dek">{post.summary}</p>
            <div className="byline">
              <div className={role === 'cs' ? 'av cs' : 'av ca'} aria-hidden="true">
                {initials(post.author)}
              </div>
              <div>
                <b>{post.author}</b>
                <span>
                  {formatDate(post.iso, { day: 'numeric', month: 'long', year: 'numeric' })} · {post.minutes} min read
                </span>
              </div>
              <ShareLinks title={post.title} />
            </div>
          </div>
        </header>

        <div className="hero-img">
          <img src={coverUrl(post)} alt="" width={1200} height={675} />
        </div>

        <div className="layout" data-role={role}>
          <article className="prose" id="prose">
            <Markdown source={body} lede />
            <aside className="end-cta" aria-labelledby="end-h">
              <h2 id="end-h">Have a question about your own situation?</h2>
              <p>
                Talk to {withArticle} for {feeText}. Pick a time that suits you and they call you.
              </p>
              <div className="btns">
                <Link className="btn btn-white" to={expertsPath}>
                  Book {withArticle}
                </Link>
                <WhatsAppLink
                  className="btn btn-ghost"
                  style={{ color: '#fff', borderColor: 'rgba(255,255,255,.3)' }}
                  message={`Hi Counsellore, I read your guide "${post.title}" and have a question.`}
                >
                  Ask on WhatsApp
                </WhatsAppLink>
              </div>
            </aside>
          </article>

          <aside className="side">
            {headings.length > 1 && (
              <nav className="toc" aria-label="In this guide">
                <b>In this guide</b>
                {headings.map((h) => (
                  <a key={h.id} href={`#${h.id}`} className={active === h.id ? 'on' : undefined}>
                    {plainText(h.text)}
                  </a>
                ))}
              </nav>
            )}
            <div className="ask">
              <div className="row">
                {getExperts()
                  .filter((e) => e.role === role)
                  .slice(0, 4)
                  .map((e) => (
                    <Avatar key={e.id} person={e} />
                  ))}
              </div>
              <b>Talk to {withArticle}</b>
              <p>Verified and available this week. {feeText} per call.</p>
              <Link to={expertsPath} className="btn btn-primary btn-block">
                Book {withArticle}
              </Link>
            </div>
          </aside>
        </div>

        <section className="s">
          <div className="wrap">
            <div className="s-head">
              <div>
                <span className="eyebrow">Keep reading</span>
                <SplitText>More from Insights</SplitText>
              </div>
              <Link to="/insights" className="btn btn-ghost">
                All articles
              </Link>
            </div>
            <div className="grid-3">
              {related.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
