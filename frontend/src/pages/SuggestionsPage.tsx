import { useState, type FormEvent } from 'react';
import { LoadError, Loading } from '../components/RequestStatus';
import { useSuggestions } from '../useSuggestions';

const MAX_LENGTH = 100;

const inputClass =
  'rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none';
const buttonClass =
  'rounded-md px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-50';

export default function SuggestionsPage() {
  const { state, reload, create, remove } = useSuggestions();
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedProvider = provider.trim();

    if (trimmedName.length < 1 || trimmedName.length > MAX_LENGTH) {
      setMessage('Model name must be between 1 and 100 characters.');
      return;
    }

    if (trimmedProvider.length < 1 || trimmedProvider.length > MAX_LENGTH) {
      setMessage('Provider must be between 1 and 100 characters.');
      return;
    }

    setSubmitting(true);
    setMessage(null);
    const error = await create(trimmedName, trimmedProvider);
    setSubmitting(false);

    if (error) {
      setMessage(error);
      return;
    }

    setName('');
    setProvider('');
  }

  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold">Model suggestions</h1>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="mb-6 flex flex-wrap items-end gap-3 rounded-md border border-slate-200 bg-white p-4"
      >
        <div className="flex flex-col gap-1">
          <label
            htmlFor="suggestion-name"
            className="text-sm font-medium text-slate-700"
          >
            Model name
          </label>
          <input
            id="suggestion-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. GPT-6"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="suggestion-provider"
            className="text-sm font-medium text-slate-700"
          >
            Provider
          </label>
          <input
            id="suggestion-provider"
            value={provider}
            onChange={(event) => setProvider(event.target.value)}
            placeholder="e.g. OpenAI"
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? 'Submitting…' : 'Suggest model'}
        </button>
      </form>

      {message && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {message}
        </p>
      )}

      {state.status === 'loading' && <Loading label="Loading suggestions…" />}
      {state.status === 'error' && (
        <LoadError
          message="Suggestions could not be loaded."
          onRetry={reload}
        />
      )}
      {state.status === 'success' &&
        (state.suggestions.length === 0 ? (
          <p className="text-slate-500">No suggestions yet</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
            {state.suggestions.map((suggestion) => (
              <li
                key={suggestion.id}
                className="flex flex-wrap items-center gap-3 p-3"
              >
                <span className="font-medium">{suggestion.name}</span>
                <span className="text-sm text-slate-500">
                  {suggestion.provider}
                </span>
                <button
                  type="button"
                  onClick={() => void remove(suggestion.id).then(setMessage)}
                  className={`ml-auto ${buttonClass}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
