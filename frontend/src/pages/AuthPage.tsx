import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';

type Mode = 'login' | 'register' | 'account';

interface User {
  id: number;
  username: string;
  email: string;
}

export default function AuthPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(mode === 'account');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode !== 'account') return;

    const controller = new AbortController();

    void fetch('/api/auth/me', {
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          void void navigate('/login', { replace: true });
          return;
        }

        const data = (await response.json()) as User;
        if (!controller.signal.aborted) {
          setUser(data);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Unable to load your account.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [mode, navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setPending(true);

    try {
      const body =
        mode === 'register'
          ? { email, username, password, privacyAccepted }
          : { email, password };

      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        setError(data?.error ?? 'Authentication failed.');
        return;
      }

      void void navigate('/account', { replace: true });
    } catch {
      setError('Unable to connect to the server.');
    } finally {
      setPending(false);
    }
  }

  async function logout() {
    setPending(true);
    setError('');

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });

      if (!response.ok) {
        setError('Unable to log out.');
        return;
      }

      void void navigate('/login', { replace: true });
    } catch {
      setError('Unable to log out.');
    } finally {
      setPending(false);
    }
  }

  if (mode === 'account') {
    return (
      <section className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="mb-5 text-2xl font-bold">My account</h1>

        {loading && <p role="status">Loading account...</p>}

        {user && (
          <div className="space-y-4">
            <p>
              Signed in as <strong>{user.username}</strong>
            </p>
            <p className="text-sm text-slate-600">{user.email}</p>

            <div className="flex flex-wrap gap-3">
              <Link to="/suggestions" className="text-indigo-700 underline">
                Suggestions
              </Link>
              <Link to="/models" className="text-indigo-700 underline">
                Vote on models
              </Link>
              <Link to="/compare" className="text-indigo-700 underline">
                Comparisons
              </Link>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              disabled={pending}
              className="rounded-md bg-slate-800 px-4 py-2 text-white disabled:opacity-50"
            >
              Log out
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 text-red-700">
            {error}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="mb-2 text-2xl font-bold">
        {mode === 'login' ? 'Log in' : 'Create an account'}
      </h1>

      <p className="mb-6 text-sm text-slate-600">
        {mode === 'login'
          ? 'Sign in to vote, save comparisons and suggest models.'
          : 'Join the community to explore and evaluate AI models.'}
      </p>

      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        {mode === 'register' && (
          <div>
            <label
              htmlFor="auth-username"
              className="mb-1 block text-sm font-medium"
            >
              Username
            </label>
            <input
              id="auth-username"
              required
              maxLength={100}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1 block text-sm font-medium"
          >
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="mb-1 block text-sm font-medium"
          >
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={mode === 'register' ? 8 : undefined}
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>

        {mode === 'register' && (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              required
              checked={privacyAccepted}
              onChange={(event) => setPrivacyAccepted(event.target.checked)}
            />
            I accept the privacy policy.
          </label>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {pending
            ? 'Please wait...'
            : mode === 'login'
              ? 'Log in'
              : 'Create account'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm">
        {mode === 'login' ? (
          <>
            No account?{' '}
            <Link to="/register" className="text-indigo-700 underline">
              Register
            </Link>
          </>
        ) : (
          <>
            Already registered?{' '}
            <Link to="/login" className="text-indigo-700 underline">
              Log in
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
