import { useEffect, useState } from 'react';
import { compareModels, listModels } from '../api/generated/sdk.gen';
import type {
  CatalogModel,
  CompareModelsResponse,
} from '../api/generated/types.gen';
import { extractErrorMessage } from '../api';
import SavedComparisons from '../components/SavedComparisons';
import { isPresentationModel } from '../presentation-models';

type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

type ComparisonState =
  | { status: 'idle' }
  | (LoadState<CompareModelsResponse> & { selectionKey: string });

export default function ComparePage() {
  const [selected, setSelected] = useState<string[]>([]);
  const selectionKey = selected.join(',');
  const [catalog, setCatalog] = useState<LoadState<CatalogModel[]>>({
    status: 'loading',
  });
  const [comparison, setComparison] = useState<ComparisonState>({
    status: 'idle',
  });

  useEffect(() => {
    const controller = new AbortController();

    void listModels({ signal: controller.signal }).then(
      (result) => {
        if (controller.signal.aborted) return;

        if (result.error !== undefined) {
          setCatalog({
            status: 'error',
            message:
              extractErrorMessage(result.error) ??
              'The models could not be loaded.',
          });
        } else {
          setCatalog({
            status: 'success',
            data: (result.data ?? []).filter((model) =>
              isPresentationModel(model.slug),
            ),
          });
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setCatalog({
            status: 'error',
            message: 'The models could not be loaded.',
          });
        }
      },
    );

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (selected.length < 2) {
      return;
    }

    const controller = new AbortController();

    void compareModels({
      query: { models: selected.join(',') },
      signal: controller.signal,
    }).then(
      (result) => {
        if (controller.signal.aborted) return;

        if (result.error !== undefined) {
          setComparison({
            selectionKey,
            status: 'error',
            message:
              extractErrorMessage(result.error) ??
              'The comparison could not be loaded.',
          });
        } else if (result.data) {
          setComparison({ selectionKey, status: 'success', data: result.data });
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setComparison({
            selectionKey,
            status: 'error',
            message: 'The comparison could not be loaded.',
          });
        }
      },
    );

    return () => controller.abort();
  }, [selected, selectionKey]);

  function toggleModel(slug: string) {
    setSelected((current) => {
      if (current.includes(slug)) {
        return current.filter((value) => value !== slug);
      }

      if (current.length >= 10) return current;

      return [...current, slug];
    });
  }

  const visibleComparison: ComparisonState =
    selected.length < 2
      ? { status: 'idle' }
      : comparison.status !== 'idle' && comparison.selectionKey === selectionKey
        ? comparison
        : { status: 'loading', selectionKey };

  const models =
    visibleComparison.status === 'success' ? visibleComparison.data.models : [];

  const benchmarks = Array.from(
    new Set(
      models.flatMap((model) =>
        model.benchmarks.map((score) => score.benchmark),
      ),
    ),
  );

  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Compare Models</h1>

      <p className="mb-4 text-slate-600">
        Select 2 to 10 AI models to compare their benchmark scores.
      </p>

      <h2 className="mb-3 text-lg font-semibold">Select models</h2>

      {catalog.status === 'loading' && <p role="status">Loading models...</p>}

      {catalog.status === 'error' && (
        <p role="alert" className="text-red-700">
          {catalog.message}
        </p>
      )}

      {catalog.status === 'success' && (
        <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.data.map((model) => {
            const checked = selected.includes(model.slug);

            return (
              <label
                key={model.slug}
                className="flex cursor-pointer items-center gap-3 rounded-md border border-slate-200 bg-white p-3"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && selected.length >= 10}
                  onChange={() => toggleModel(model.slug)}
                />
                <span>{model.name}</span>
              </label>
            );
          })}
        </div>
      )}

      <p className="mb-3 text-sm text-slate-600">
        {selected.length} of 10 models selected
      </p>

      <button
        type="button"
        onClick={() => setSelected([])}
        disabled={selected.length === 0}
        className="mb-8 rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
      >
        Clear selection
      </button>

      <h2 className="mb-4 text-lg font-semibold">Benchmark comparison</h2>

      {selected.length < 2 && (
        <p className="text-slate-500">Select at least 2 models to compare.</p>
      )}

      {visibleComparison.status === 'loading' && (
        <p role="status">Loading comparison...</p>
      )}

      {visibleComparison.status === 'error' && (
        <p role="alert" className="text-red-700">
          {visibleComparison.message}
        </p>
      )}

      {visibleComparison.status === 'success' && (
        <>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  <th className="border-b p-3">Benchmark</th>
                  {models.map((model) => (
                    <th key={model.slug} className="border-b p-3">
                      {model.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {benchmarks.map((benchmark) => (
                  <tr key={benchmark}>
                    <th className="border-b p-3">{benchmark}</th>
                    {models.map((model) => (
                      <td key={model.slug} className="border-b p-3">
                        {model.benchmarks.find(
                          (score) => score.benchmark === benchmark,
                        )?.value ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 sm:hidden">
            {models.map((model) => (
              <article
                key={model.slug}
                className="rounded-lg border border-slate-200 p-4"
              >
                <h3 className="mb-3 font-semibold">{model.name}</h3>
                {benchmarks.map((benchmark) => (
                  <p key={benchmark} className="mb-2 text-sm">
                    <span className="font-medium">{benchmark}: </span>
                    {model.benchmarks.find(
                      (score) => score.benchmark === benchmark,
                    )?.value ?? '—'}
                  </p>
                ))}
              </article>
            ))}
          </div>

          {benchmarks.length === 0 && (
            <p className="text-slate-500">
              No benchmark scores available for these models.
            </p>
          )}
        </>
      )}

      <SavedComparisons
        selection={selected}
        onOpen={(slugs) =>
          setSelected(slugs.filter(isPresentationModel))
        }
      />
    </section>
  );
}
