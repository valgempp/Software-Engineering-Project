import { useState, type FormEvent } from 'react';
import {
  useSavedComparisons,
  type SavedComparison,
} from '../useSavedComparisons';
import { LoadError, Loading } from './RequestStatus';

interface SavedComparisonsProps {
  selection: string[];
  onOpen: (models: string[]) => void;
}

const buttonClass =
  'rounded-md px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-50';
const inputClass =
  'rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none';

export default function SavedComparisons({
  selection,
  onOpen,
}: SavedComparisonsProps) {
  const { state, reload, create, rename, remove } = useSavedComparisons();
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(
    null,
  );
  const [message, setMessage] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const error = await create(name.trim(), selection);
    setMessage(error);
    if (!error) {
      setName('');
    }
  }

  async function saveName(event: FormEvent, comparison: SavedComparison) {
    event.preventDefault();
    if (!editing) {
      return;
    }
    const error = await rename(comparison, editing.name.trim());
    setMessage(error);
    if (!error) {
      setEditing(null);
    }
  }

  return (
    <section aria-labelledby="saved-comparisons" className="mt-10">
      <h2 id="saved-comparisons" className="mb-4 text-lg font-semibold">
        Saved comparisons
      </h2>

      <form
        onSubmit={(event) => void save(event)}
        className="mb-4 flex flex-wrap gap-2"
      >
        <label htmlFor="comparison-name" className="sr-only">
          Comparison name
        </label>
        <input
          id="comparison-name"
          value={name}
          maxLength={100}
          placeholder="Name of the comparison"
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={selection.length < 2 || name.trim() === ''}
          className="rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Save selection
        </button>
      </form>

      {message && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          {message}
        </p>
      )}

      {state.status === 'loading' && (
        <Loading label="Loading saved comparisons…" />
      )}
      {state.status === 'error' && (
        <LoadError
          message="Saved comparisons could not be loaded."
          onRetry={reload}
        />
      )}
      {state.status === 'success' &&
        (state.comparisons.length === 0 ? (
          <p className="text-slate-500">No saved comparisons yet</p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
            {state.comparisons.map((comparison) => (
              <li
                key={comparison.id}
                className="flex flex-wrap items-center gap-3 p-3"
              >
                {editing?.id === comparison.id ? (
                  <form
                    onSubmit={(event) => void saveName(event, comparison)}
                    className="flex flex-wrap gap-2"
                  >
                    <input
                      aria-label={`New name for ${comparison.name}`}
                      value={editing.name}
                      maxLength={100}
                      onChange={(event) =>
                        setEditing({ ...editing, name: event.target.value })
                      }
                      className={inputClass}
                    />
                    <button
                      type="submit"
                      disabled={editing.name.trim() === ''}
                      className={buttonClass}
                    >
                      Save name
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className={buttonClass}
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="font-medium">{comparison.name}</span>
                    <span className="text-sm text-slate-500">
                      {comparison.models.join(', ')}
                    </span>
                    <span className="ml-auto flex gap-2">
                      <button
                        type="button"
                        onClick={() => onOpen(comparison.models)}
                        className={buttonClass}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            id: comparison.id,
                            name: comparison.name,
                          })
                        }
                        className={buttonClass}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void remove(comparison.id).then(setMessage)
                        }
                        className={buttonClass}
                      >
                        Delete
                      </button>
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
