import { useState } from 'react';

export default function ComparePage() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <section>
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Compare Models</h1>

      <p className="mb-4 text-slate-600">
        Select 2 to 10 AI models to compare their benchmark scores.
      </p>

      {selected.length < 2 ? (
        <p className="text-slate-500">Select at least 2 models to compare.</p>
      ) : (
        <p>{selected.length} models selected.</p>
      )}

      <button
        type="button"
        onClick={() => setSelected([])}
        disabled={selected.length === 0}
        className="mt-4 rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
      >
        Clear selection
      </button>

      {/* Future integration:
          <SavedComparisons
            selection={selected}
            onOpen={setSelected}
          />
      */}
    </section>
  );
}
