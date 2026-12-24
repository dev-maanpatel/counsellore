import { Link } from 'react-router';
import { initials } from '@/lib/format';
import { coverUrl, postPath } from '@/services/posts';
import type { Post } from '@/types';

export const authorClass = (author: string) => (author.startsWith('CS') ? 'av cs' : 'av ca');

export function PostCard({ post }: { post: Post }) {
  return (
    <Link to={postPath(post)} className="post rv">
      <div className="cover">
        <img src={coverUrl(post)} alt="" loading="lazy" />
      </div>
      <div className="body">
        <div className="cat">{post.category}</div>
        <h3>{post.title}</h3>
        <p>{post.summary}</p>
        <div className="meta">
          <div className={authorClass(post.author)}>{initials(post.author)}</div>
          {post.author}
          <span>· {post.minutes} min read</span>
        </div>
      </div>
    </Link>
  );
}
