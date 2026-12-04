import type { AuthUser } from '@aimc/shared';
import { useEffect, useState, type FormEvent } from 'react';
import { Loading } from '../components/RequestStatus';
import { formatDateTime } from '../format';

interface AdminUser {
  id: number;
  email: string;
  username: string;
  role: 'USER' | 'ADMIN';
  status: 'ACTIVE' | 'BLOCKED';
  createdAt: string;
}

interface AdminComment {
  id: number;
  content: string;
  createdAt: string;
  authorUsername: string;
  modelSlug: string;
  modelName: string;
}

interface AdminImportSource {
  id: number;
  name: string;
  url: string;
  type: string;
  lastSuccessAt: string | null;
  lastError: string | null;
}

interface AdminAlias {
  id: number;
  sourceId: number;
  sourceName: string;
  externalName: string;
  modelId: number | null;
  modelSlug: string | null;
  modelName: string | null;
}

const buttonClass =
  'rounded-md px-3 py-1 text-xs font-medium ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-50';
const inputClass =
  'rounded-md border border-slate-300 px-2.5 py-1 text-sm focus:border-indigo-500 focus:outline-none';

export default function AdminPage() {
  const [authStatus, setAuthStatus] = useState<'loading' | 'denied' | 'admin'>(
    'loading',
  );
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [imports, setImports] = useState<AdminImportSource[]>([]);
  const [aliases, setAliases] = useState<AdminAlias[]>([]);
  const [linkSlugByAlias, setLinkSlugByAlias] = useState<
    Record<number, string>
  >({});
  const [labName, setLabName] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const meRes = await fetch('/api/auth/me', {
          credentials: 'same-origin',
          signal: controller.signal,
        });
        if (!meRes.ok) {
          if (!controller.signal.aborted) setAuthStatus('denied');
          return;
        }
        const me = (await meRes.json()) as AuthUser;
        if (me.role !== 'ADMIN') {
          if (!controller.signal.aborted) setAuthStatus('denied');
          return;
        }
        if (!controller.signal.aborted) setAuthStatus('admin');

        const [usersRes, commentsRes, importsRes, aliasesRes] =
          await Promise.all([
            fetch('/api/admin/users', {
              credentials: 'same-origin',
              signal: controller.signal,
            }),
            fetch('/api/admin/comments', {
              credentials: 'same-origin',
              signal: controller.signal,
            }),
            fetch('/api/admin/imports', {
              credentials: 'same-origin',
              signal: controller.signal,
            }),
            fetch('/api/admin/aliases', {
              credentials: 'same-origin',
              signal: controller.signal,
            }),
          ]);

        if (controller.signal.aborted) return;
        if (usersRes.ok) setUsers((await usersRes.json()) as AdminUser[]);
        if (commentsRes.ok)
          setComments((await commentsRes.json()) as AdminComment[]);
        if (importsRes.ok)
          setImports((await importsRes.json()) as AdminImportSource[]);
        if (aliasesRes.ok)
          setAliases((await aliasesRes.json()) as AdminAlias[]);
      } catch {
        if (!controller.signal.aborted) {
          setAuthStatus('denied');
        }
      }
    }

    void load();
    return () => controller.abort();
  }, []);

  async function toggleBlockUser(user: AdminUser) {
    setError(null);
    setFeedback(null);
    const nextStatus = user.status === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE';
    const res = await fetch(`/api/admin/users/${user.id}/status`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(body?.error ?? 'Could not update user status.');
      return;
    }
    const updated = (await res.json()) as AdminUser;
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  }

  async function deleteUser(user: AdminUser) {
    if (
      !window.confirm(
        `Delete user "${user.username}" and recalculate community rankings?`,
      )
    ) {
      return;
    }
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(body?.error ?? 'Could not delete user.');
      return;
    }
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
  }

  async function deleteComment(id: number) {
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/comments/${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (!res.ok) {
      setError('Could not delete comment.');
      return;
    }
    setComments((prev) => prev.filter((c) => c.id !== id));
  }

  async function linkAlias(aliasId: number) {
    const modelSlug = (linkSlugByAlias[aliasId] ?? '').trim();
    if (!modelSlug) return;
    setError(null);
    setFeedback(null);
    const res = await fetch(`/api/admin/aliases/${aliasId}/link`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelSlug }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(body?.error ?? 'Could not link alias.');
      return;
    }
    setAliases((prev) =>
      prev.map((a) => (a.id === aliasId ? { ...a, modelSlug } : a)),
    );
    setFeedback(`Alias linked to ${modelSlug}.`);
  }

  async function createLab(event: FormEvent) {
    event.preventDefault();
    const trimmed = labName.trim();
    if (!trimmed) {
      setError('Lab name is required.');
      return;
    }
    setError(null);
    setFeedback(null);
    const res = await fetch('/api/admin/labs', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: trimmed }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(body?.error ?? 'Could not create lab.');
      return;
    }
    setLabName('');
    setFeedback(`Lab "${trimmed}" created.`);
  }

  if (authStatus === 'loading') {
    return <Loading label="Checking admin access…" />;
  }

  if (authStatus === 'denied') {
    return (
      <section className="py-12 text-center">
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="mt-2 text-slate-600">
          Administrator privileges are required to view this page.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-bold">Administration</h1>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {feedback && (
        <p role="status" className="text-sm text-emerald-700">
          {feedback}
        </p>
      )}

      <section aria-labelledby="admin-labs" className="space-y-3">
        <h2 id="admin-labs" className="text-lg font-semibold">
          Create lab
        </h2>
        <form
          onSubmit={(event) => void createLab(event)}
          className="flex flex-wrap gap-2"
        >
          <label htmlFor="admin-lab-name" className="sr-only">
            Lab name
          </label>
          <input
            id="admin-lab-name"
            value={labName}
            onChange={(event) => setLabName(event.target.value)}
            placeholder="Lab name"
            className={inputClass}
          />
          <button
            type="submit"
            className="rounded-md bg-indigo-600 px-4 py-1 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Create lab
          </button>
        </form>
      </section>

      <section aria-labelledby="admin-users" className="space-y-3">
        <h2 id="admin-users" className="text-lg font-semibold">
          Users
        </h2>
        <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
          {users.map((user) => (
            <li
              key={user.id}
              className="flex flex-wrap items-center gap-3 p-3 text-sm"
            >
              <span className="font-medium">{user.username}</span>
              <span className="text-slate-500">{user.email}</span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs">
                {user.role} · {user.status}
              </span>
              <span className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={() => void toggleBlockUser(user)}
                  className={buttonClass}
                >
                  {user.status === 'ACTIVE' ? 'Block' : 'Unblock'}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteUser(user)}
                  className={buttonClass}
                >
                  Delete user
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="admin-comments" className="space-y-3">
        <h2 id="admin-comments" className="text-lg font-semibold">
          Comments moderation
        </h2>
        {comments.length === 0 ? (
          <p className="text-sm text-slate-500">No comments</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
            {comments.map((comment) => (
              <li
                key={comment.id}
                className="flex flex-wrap items-center gap-3 p-3 text-sm"
              >
                <span className="font-medium">{comment.authorUsername}</span>
                <span className="text-slate-500">on {comment.modelName}</span>
                <span className="whitespace-pre-wrap text-slate-800">
                  {comment.content}
                </span>
                <button
                  type="button"
                  onClick={() => void deleteComment(comment.id)}
                  className={`ml-auto ${buttonClass}`}
                >
                  Delete comment
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-imports" className="space-y-3">
        <h2 id="admin-imports" className="text-lg font-semibold">
          Import statuses
        </h2>
        <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
          {imports.map((source) => (
            <li key={source.id} className="space-y-1 p-3 text-sm">
              <div className="font-medium">
                {source.name} ({source.type})
              </div>
              <div className="text-slate-600">
                Last success:{' '}
                {source.lastSuccessAt
                  ? formatDateTime(source.lastSuccessAt)
                  : 'Never'}
              </div>
              {source.lastError && (
                <div className="text-red-700">
                  Last error: {source.lastError}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="admin-aliases" className="space-y-3">
        <h2 id="admin-aliases" className="text-lg font-semibold">
          Model aliases
        </h2>
        {aliases.length === 0 ? (
          <p className="text-sm text-slate-500">No aliases</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
            {aliases.map((alias) => (
              <li
                key={alias.id}
                className="flex flex-wrap items-center gap-3 p-3 text-sm"
              >
                <span className="font-medium">{alias.externalName}</span>
                <span className="text-slate-500">({alias.sourceName})</span>
                <span className="text-slate-600">
                  {alias.modelSlug
                    ? `Linked to ${alias.modelSlug}`
                    : 'Unlinked'}
                </span>
                <div className="ml-auto flex gap-2">
                  <input
                    aria-label={`Model slug for ${alias.externalName}`}
                    value={linkSlugByAlias[alias.id] ?? ''}
                    onChange={(event) =>
                      setLinkSlugByAlias((prev) => ({
                        ...prev,
                        [alias.id]: event.target.value,
                      }))
                    }
                    placeholder="model-slug"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => void linkAlias(alias.id)}
                    className={buttonClass}
                  >
                    Link
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
