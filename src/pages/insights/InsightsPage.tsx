import { useState } from 'react';
import { Link } from 'react-router';
import { PostCard } from '@/components/insights/PostCard';
import { Crumbs } from '@/components/layout/Crumbs';
import { SplitText } from '@/components/motion/SplitText';
import { Icon } from '@/components/ui/Icon';
import { useGridFiller } from '@/hooks/useGridFiller';
import { usePage } from '@/hooks/usePage';
import { useStored } from '@/hooks/useStore';
import { formatDate } from '@/lib/dates';
import { initials, matches, plural } from '@/lib/format';
import { coverUrl, getPublishedPosts, postPath } from '@/services/posts';
import type { Post } from '@/types';
import { SubscribePanel } from './SubscribePanel';

function FeaturedPost({ post }: { post: Post }) {
  return (
    <Link className="feat" to={postPath(post)}>
      <div className="img">
        <img src={coverUrl(post)} alt="" />
      </div>
      <div className="txt">
        <div className="tag">
          <span className="chip">Latest</span>
          {post.category} · {formatDate(post.iso, { day: 'numeric', month: 'short', year: 'numeric' })}
        </div>
        <h2>{post.title}</h2>
        <p>{post.summary}</p>
        <div className="by">
          <div className="av ca">{initials(post.author)}</div>
          <div>
            <b>{post.author}</b>
            <span>{post.minutes} min read</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function Component() {
  usePage('insights');
  const posts = useStored(getPublishedPosts);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const [latest, ...rest] = posts;
  const categories = ['All', ...new Set(posts.map((p) => p.category))];
  const list = rest.filter(
    (p) =>
      (category === 'All' || p.category === category) &&
      matches(query.trim(), p.title, p.summary, p.category, p.author),
  );
  const { gridRef, free, partial, style } = useGridFiller(list.length);

  return (
    <>
      <section className="phero">
        <div className="wrap">
          <Crumbs trail={[['/', 'Home']]} current="Insights" />
          <div className="ih">
            <div>
              <SplitText as="h1">
                Counsellore <em>Insights.</em>
              </SplitText>
              <p className="lead">
                Plain-language guides on tax, GST, company law and legal matters, written by the verified experts on
                Counsellore.
              </p>
            </div>
            <label className="search">
              <Icon name="search" strokeWidth={2} />
              <input
                type="search"
                aria-label="Search articles"
                placeholder="Search articles, e.g. GST, notice"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
        </div>
      </section>

      <section className="wrap ins-main">
        {latest && <FeaturedPost post={latest} />}
        <div className="cats" id="cats">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={category === c ? 'on' : undefined}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
          <span className="n">{plural(list.length, 'article')}</span>
        </div>
        <div className="grid-3" id="grid" ref={gridRef}>
          {list.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
          {!list.length && (
            <div className="empty">
              <h3>No articles match that yet</h3>
              <p className="muted">Try another word, or ask an expert directly.</p>
            </div>
          )}
          <SubscribePanel compact={partial && free < 2} style={style} />
        </div>
      </section>
    </>
  );
}
