import { useApi } from '../useApi';

interface NewsItem {
  id: number;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
}

export default function NewsPage() {
  const [state, retry] = useApi<NewsItem[]>('/news');

  return (
    <section>
      <h1 className="mb-6 text-3xl font-bold">News</h1>
      {state.status === 'loading' && <p role="status">Loading news…</p>}
      {state.status === 'error' && (
        <div role="alert">
          <p>Unable to load news.</p>
          <button type="button" onClick={retry}>
            Retry
          </button>
        </div>
      )}
      {state.status === 'success' &&
        (state.data.length === 0 ? (
          <p>No news yet.</p>
        ) : (
          <ul className="space-y-4">
            {state.data.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-slate-200 bg-white p-4"
              >
                <a
                  className="font-semibold text-indigo-700 hover:underline"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.title}
                </a>
                <p className="mt-1 text-sm text-slate-600">
                  {item.source} ·{' '}
                  <time dateTime={item.publishedAt}>
                    {item.publishedAt.slice(0, 10)}
                  </time>
                </p>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
