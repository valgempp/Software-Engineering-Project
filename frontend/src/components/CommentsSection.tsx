import type { AuthUser } from '@aimc/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { formatDateTime } from '../format';

export interface CommentItem {
  id: number;
  content: string;
  createdAt: string;
  author: {
    id: number;
    username: string;
  };
}

interface CommentPage {
  comments: CommentItem[];
  hasMore: boolean;
  nextCursor: number | null;
}

const MAX_LENGTH = 1000;

export default function CommentsSection({ slug }: { slug: string }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void fetch('/api/auth/me', {
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<AuthUser>) : null))
      .then((me) => {
        if (!controller.signal.aborted) {
          setUser(me);
        }
      })
      .catch(() => {
        // Visitor or network error: leave user as null.
      });

    void fetch(`/api/models/${encodeURIComponent(slug)}/comments?limit=20`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? (res.json() as Promise<CommentPage>) : null))
      .then((page) => {
        if (controller.signal.aborted) return;
        if (page && Array.isArray(page.comments)) {
          setComments(page.comments);
          setHasMore(page.hasMore);
          setNextCursor(page.nextCursor);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [slug]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = content.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_LENGTH) {
      setError('Comment must be between 1 and 1000 characters.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/models/${encodeURIComponent(slug)}/comments`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: trimmed }),
        },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(body?.error ?? 'Could not post comment.');
        return;
      }

      const created = (await res.json()) as CommentItem;
      setComments((prev) => [
        created,
        ...prev.filter((c) => c.id !== created.id),
      ]);
      setContent('');
    } catch {
      setError('Could not post comment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(body?.error ?? 'Could not delete comment.');
        return;
      }
      setComments((prev) => prev.filter((c) => c.id !== id));
    } catch {
      setError('Could not delete comment.');
    }
  }

  async function handleLoadMore() {
    if (nextCursor === null) return;
    setLoadingMore(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/models/${encodeURIComponent(slug)}/comments?limit=20&beforeId=${nextCursor}`,
      );
      if (!res.ok) {
        setError('Could not load more comments.');
        return;
      }
      const page = (await res.json()) as CommentPage;
      setComments((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...page.comments.filter((c) => !seen.has(c.id))];
      });
      setHasMore(page.hasMore);
      setNextCursor(page.nextCursor);
    } catch {
      setError('Could not load more comments.');
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section aria-labelledby="comments" className="space-y-4">
      <h2 id="comments" className="text-lg font-semibold">
        Comments
      </h2>

      {user ? (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="space-y-2 rounded-md border border-slate-200 bg-white p-4"
        >
          <label
            htmlFor="new-comment"
            className="block text-sm font-medium text-slate-700"
          >
            Add a comment
          </label>
          <textarea
            id="new-comment"
            rows={3}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Share your experience with this model…"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Posting…' : 'Post comment'}
          </button>
        </form>
      ) : (
        <p className="text-sm text-slate-600">
          <Link to="/login" className="text-indigo-700 hover:underline">
            Log in to comment
          </Link>
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {!loading && comments.length === 0 && (
        <p className="text-slate-500">No comments yet</p>
      )}

      {comments.length > 0 && (
        <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
          {comments.map((comment) => {
            const canDelete =
              user !== null &&
              (user.id === comment.author.id || user.role === 'ADMIN');
            return (
              <li key={comment.id} className="space-y-1 p-4">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-900">
                    {comment.author.username}
                  </span>
                  <div className="flex items-center gap-3">
                    <time
                      dateTime={comment.createdAt}
                      className="text-slate-500"
                    >
                      {formatDateTime(comment.createdAt)}
                    </time>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(comment.id)}
                        className="rounded px-2 py-1 text-xs font-medium text-red-700 ring-1 ring-red-200 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-sm text-slate-800">
                  {comment.content}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {hasMore && (
        <button
          type="button"
          onClick={() => void handleLoadMore()}
          disabled={loadingMore}
          className="rounded-md px-4 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-50"
        >
          {loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}
    </section>
  );
}
