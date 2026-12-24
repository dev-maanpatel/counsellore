import { Link, useNavigate } from 'react-router';
import { EmptyState } from '@/components/ui/EmptyState';
import { useStored } from '@/hooks/useStore';
import { formatStamp, timeAgo } from '@/lib/dates';
import { matches } from '@/lib/format';
import { getAllPosts, postPreviewPath } from '@/services/posts';
import { AdminPage } from './components/AdminPage';
import { FilterSelect, SearchBox } from './components/filters';
import { ClickableRow, Table } from './components/Table';
import { PostTag } from './components/tags';
import { useFilters } from './useFilters';

const WriteLink = () => (
  <Link className="btn btn-primary" to="/admin/insights/new">
    Write a post
  </Link>
);

export function Component() {
  const all = useStored(getAllPosts);
  const navigate = useNavigate();
  const [{ query, status }, change] = useFilters('insights', { query: '', status: 'all' });
  const rows = all.filter(
    (p) => (status === 'all' || p.status === status) && matches(query, p.title, p.summary, p.category, p.author),
  );
  return (
    <AdminPage
      title="Insights"
      sub="Write, edit and publish guides on Counsellore Insights. Changes show on the website straight away."
      actions={
        <>
          <a className="btn btn-ghost" href="/insights" target="_blank" rel="noopener">
            Open Insights
          </a>
          <WriteLink />
        </>
      }
    >
      <div className="toolbar">
        <SearchBox label="Search posts" value={query} onChange={(v) => change({ query: v })} />
        <FilterSelect
          label="Status"
          value={status}
          onChange={(v) => change({ status: v })}
          options={[
            { value: 'all', label: 'All posts' },
            { value: 'published', label: 'Published' },
            { value: 'draft', label: 'Drafts' },
            { value: 'unpublished', label: 'Hidden' },
          ]}
        />
        <span className="count">
          {rows.length} of {all.length} posts
        </span>
      </div>
      {rows.length ? (
        <Table columns={['Post', 'Category', 'Author', 'Date', 'Status']}>
          {rows.map((p) => (
            <ClickableRow key={p.id} onOpen={() => void navigate(`/admin/insights/${encodeURIComponent(p.id)}`)}>
              <td data-label="Post">
                <b>{p.title}</b>
                <span className="sub">
                  {p.base ? 'Original guide' : 'Written in the portal'}
                  {p.updatedAt && ` · edited ${timeAgo(p.updatedAt)}`}
                </span>
              </td>
              <td data-label="Category">{p.category}</td>
              <td data-label="Author">{p.author}</td>
              <td data-label="Date" className="nowrap">
                {formatStamp(p.iso)}
              </td>
              <td data-label="Status">
                <PostTag status={p.status} />
              </td>
              <td className="acts">
                <a className="btn btn-ghost btn-sm" href={postPreviewPath(p)} target="_blank" rel="noopener">
                  View
                </a>
                <button type="button" className="btn btn-ghost btn-sm">
                  Edit
                </button>
              </td>
            </ClickableRow>
          ))}
        </Table>
      ) : (
        <EmptyState title="No posts match" text="Try a different search or filter.">
          <WriteLink />
        </EmptyState>
      )}
    </AdminPage>
  );
}
