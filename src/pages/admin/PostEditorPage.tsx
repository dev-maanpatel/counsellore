import { useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Markdown } from '@/components/content/Markdown';
import { SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form } from '@/components/forms/Form';
import { EmptyState } from '@/components/ui/EmptyState';
import { INSIGHT_CATEGORIES } from '@/data/insights';
import { PROFESSIONS, ROLES } from '@/data/professions';
import { useForm } from '@/hooks/useForm';
import { useStored } from '@/hooks/useStore';
import { today, toYmd } from '@/lib/dates';
import { loadImage } from '@/lib/files';
import { minLength, required } from '@/lib/validation';
import { useConfirm } from '@/providers/confirm';
import { useToast } from '@/providers/toast';
import { logAction } from '@/services/audit';
import { getAllExperts } from '@/services/experts';
import {
  defaultCover,
  deletePost,
  getPost,
  hidePost,
  postPreviewPath,
  postRole,
  readMinutes,
  resetGuide,
  saveGuideEdits,
  savePost,
} from '@/services/posts';
import type { Post, Role } from '@/types';
import { useAdmin } from './AdminLayout';
import { AdminPage } from './components/AdminPage';
import { PostTag } from './components/tags';

const STORAGE_FULL = 'Could not save: browser storage is full. Use a smaller cover image.';

/** /admin/insights/new, or /admin/insights/<post id>. */
export function Component() {
  const { id } = useParams();
  const post = useStored(() => getPost(id));
  if (id === 'new') return <Editor key="new" />;
  /* Keyed by the last edit, so undoing the edits to a guide reloads the form. */
  if (post) return <Editor key={`${post.id}-${post.updatedAt}`} post={post} />;
  return (
    <AdminPage title="Post not found">
      <EmptyState title="This post does not exist" text="It may have been deleted.">
        <Link className="btn btn-primary" to="/admin/insights">
          Back to Insights
        </Link>
      </EmptyState>
    </AdminPage>
  );
}

/** Shrink a cover to a JPEG at most 960px wide (about 60 to 120 KB), so it fits in browser storage. */
async function readCover(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file (JPG, PNG or WebP)');
  if (file.size > 8 * 1024 * 1024) throw new Error('Choose an image under 8 MB');
  const img = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(960, img.width);
  canvas.height = Math.round((img.height * canvas.width) / img.width);
  canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}

function Editor({ post }: { post?: Post }) {
  const admin = useAdmin();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const isGuide = !!post?.base;
  const isPublished = post?.status === 'published';
  const [cover, setCover] = useState(post?.cover ?? '');
  const [previewing, setPreviewing] = useState(false);
  /** Which button was pressed. */
  const asDraft = useRef(false);

  const form = useForm({
    id: 'post',
    initial: {
      title: post?.title ?? '',
      summary: post?.summary ?? '',
      body: post?.body ?? '',
      category: post?.category ?? INSIGHT_CATEGORIES[0] ?? '',
      author: post?.author ?? '',
      role: post ? postRole(post) : 'ca',
      iso: post?.iso ?? toYmd(today()),
    },
    rules: {
      title: [required('Give the post a title'), minLength(10, 'Use a title of at least 10 characters')],
      summary: [required('Write a one or two sentence summary')],
      body: isGuide ? [] : [required('Write the article'), minLength(200, 'Write at least 200 characters')],
      author: [required('Add the author, for example CA Karan Parmar')],
      iso: [required('Choose a date')],
    },
    onSubmit: async (v) => {
      const fields = { ...v, role: v.role as Role, cover };
      if (isGuide) {
        if (!saveGuideEdits(post.slug, fields, admin.email)) {
          toast(STORAGE_FULL, 'error');
          return;
        }
        logAction('Edited guide', v.title);
        toast('Guide updated');
        return;
      }
      const draft = asDraft.current;
      const id = savePost(post?.id ?? null, fields, draft ? 'draft' : 'published', admin.email);
      if (!id) {
        toast(STORAGE_FULL, 'error');
        return;
      }
      logAction(draft ? 'Saved draft' : isPublished ? 'Updated post' : 'Published post', v.title);
      toast(draft ? 'Draft saved' : isPublished ? 'Post updated' : 'Published');
      if (!post) await navigate(`/admin/insights/${id}`, { replace: true });
    },
  });
  const { body } = form.values;
  const words = body.split(/\s+/).filter(Boolean).length;
  const save = (draft: boolean) => {
    asDraft.current = draft;
    void form.submit();
  };

  const uploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setCover(await readCover(file));
      toast('Cover ready. Save the post to keep it.');
    } catch (error) {
      toast((error as Error).message, 'error');
    }
  };
  const authors = getAllExperts().map((e) => `${e.role === 'lawyer' ? 'Adv.' : PROFESSIONS[e.role].short} ${e.name}`);

  return (
    <AdminPage
      title={post ? 'Edit post' : 'Write a post'}
      sub={
        <>
          <Link to="/admin/insights">← All posts</Link>
          {post && (
            <>
              {' '}
              · <PostTag status={post.status} />
            </>
          )}
        </>
      }
      actions={
        post && (
          <a className="btn btn-ghost" href={postPreviewPath(post)} target="_blank" rel="noopener">
            Preview on the site
          </a>
        )
      }
    >
      <Form form={form} className="editor">
        <div className="panel">
          <TextField form={form} name="title" label="Title" maxLength={120} />
          <TextAreaField
            form={form}
            name="summary"
            label="Summary"
            rows={2}
            maxLength={220}
            hint="Shown on the Insights page, in search results and under the title."
          />
          <div className="tabs-row" role="tablist" aria-label="Body">
            <button type="button" role="tab" aria-selected={!previewing} onClick={() => setPreviewing(false)}>
              Write
            </button>
            <button type="button" role="tab" aria-selected={previewing} onClick={() => setPreviewing(true)}>
              Preview
            </button>
          </div>
          {previewing ? (
            <div className="preview-pane">
              {body.trim() ? (
                <Markdown source={body} />
              ) : (
                <p className="muted">{isGuide ? 'The original guide text is used.' : 'Nothing written yet.'}</p>
              )}
            </div>
          ) : (
            <TextAreaField
              form={form}
              name="body"
              label="Article text"
              className="input body"
              placeholder={
                isGuide
                  ? 'Leave empty to keep the original guide text.'
                  : 'Start with an opening paragraph, then use ## for section headings.'
              }
              hint={
                words
                  ? `${words} words · about ${readMinutes(body)} min read`
                  : isGuide && 'Using the original guide text.'
              }
            />
          )}
        </div>

        <div>
          <div className="panel">
            <h3 style={{ fontSize: 18, marginBottom: 14 }}>Publishing</h3>
            <SelectField form={form} name="category" label="Category" options={INSIGHT_CATEGORIES} />
            <TextField form={form} name="author" label="Author" list="post-authors" />
            <datalist id="post-authors">
              {authors.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
            <SelectField
              form={form}
              name="role"
              label="Readers are sent to book"
              options={ROLES.map((r) => ({ value: r, label: `${PROFESSIONS[r].label}s` }))}
            />
            <TextField form={form} name="iso" label="Publish date" type="date" />
            <div className="f">
              <span style={{ fontWeight: 600, fontSize: 13.5, display: 'block', marginBottom: 6 }}>Cover image</span>
              <img className="cover-prev" alt="" src={cover || defaultCover(post ?? { base: false, slug: '' })} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <label className="btn btn-ghost btn-sm" htmlFor="post-cover">
                  Upload image
                </label>
                <input type="file" id="post-cover" accept="image/*" className="sr-only" onChange={uploadCover} />
                {cover && (
                  <button type="button" className="btn btn-link btn-sm" onClick={() => setCover('')}>
                    Remove
                  </button>
                )}
              </div>
              <div className="hint">16:9 works best, at least 1200 px wide.</div>
            </div>
            <div style={{ display: 'grid', gap: 8, marginTop: 6 }}>
              <button type="button" className="btn btn-primary btn-block" onClick={() => save(false)}>
                {isPublished ? 'Update post' : 'Publish'}
              </button>
              {!isPublished && !isGuide && (
                <button type="button" className="btn btn-ghost btn-block" onClick={() => save(true)}>
                  Save draft
                </button>
              )}
              {post && isPublished && (
                <button
                  type="button"
                  className="btn btn-ghost btn-block"
                  onClick={() =>
                    confirm({
                      title: 'Hide this post?',
                      message:
                        'It comes off the Insights page and its link shows “not available”. You can publish it again at any time.',
                      yes: 'Hide post',
                      onYes: () => {
                        hidePost(post);
                        logAction('Hid post', post.title);
                        toast('Post hidden');
                      },
                    })
                  }
                >
                  Hide from the website
                </button>
              )}
              {post && !isGuide && (
                <button
                  type="button"
                  className="btn btn-link btn-block"
                  style={{ color: 'var(--red)' }}
                  onClick={() =>
                    confirm({
                      title: 'Delete this post?',
                      message: `“${post.title}” is deleted for good, and its link stops working. To take it down for now, hide it instead.`,
                      yes: 'Delete post',
                      danger: true,
                      onYes: () => {
                        void navigate('/admin/insights');
                        deletePost(post.id);
                        logAction('Deleted post', post.title);
                        toast('Post deleted');
                      },
                    })
                  }
                >
                  Delete post
                </button>
              )}
              {isGuide && post.updatedAt && (
                <button
                  type="button"
                  className="btn btn-link btn-block"
                  onClick={() =>
                    confirm({
                      title: 'Undo all edits?',
                      message: 'The guide goes back to its original title, summary, cover and text, and is published.',
                      yes: 'Undo edits',
                      onYes: () => {
                        resetGuide(post.slug);
                        logAction('Reset guide to original', post.slug);
                        toast('Guide reset');
                      },
                    })
                  }
                >
                  Undo all edits to this guide
                </button>
              )}
            </div>
          </div>
          <FormattingHelp />
        </div>
      </Form>
    </AdminPage>
  );
}

const FormattingHelp = () => (
  <div className="panel">
    <h3 style={{ fontSize: 16, marginBottom: 8 }}>Formatting</h3>
    <p className="help">
      <code>## Heading</code> section heading
      <br />
      <code>### Subheading</code>
      <br />
      <code>**bold**</code> and <code>*italic*</code>
      <br />
      <code>- item</code> bullet list, <code>1. item</code> numbered list
      <br />
      <code>&gt; text</code> “The short answer” box
      <br />
      <code>! text</code> highlighted note
      <br />
      <code>^ text</code> small print, for a disclaimer
      <br />
      <code>[text](https://…)</code> link
      <br />
      <code>| a | b |</code> table, first row is the header
    </p>
  </div>
);
