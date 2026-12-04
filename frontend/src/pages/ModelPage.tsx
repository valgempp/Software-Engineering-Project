import type { BenchmarkResult, ModelDetail } from '@aimc/shared';
import { Link, useParams } from 'react-router';
import { ApiError } from '../api';
import LabLogo from '../components/LabLogo';
import { LoadError, Loading } from '../components/RequestStatus';
import { formatDate, formatDateTime, formatPercent } from '../format';
import { useApi } from '../useApi';
import NotFoundPage from './NotFoundPage';
import VoteControls from '../components/VoteControls';
import CommunityVoting from '../components/CommunityVoting';
import CommentsSection from '../components/CommentsSection';
import { isPresentationModel, presentationMode } from '../presentation-models';

const formatRank = (rank: number | null) =>
  rank === null ? 'Not ranked' : `#${rank}`;

interface RankedModel {
  slug: string;
  rank: number | null;
}

function RankCards({
  benchmark,
  community,
}: {
  benchmark: string;
  community: string;
}) {
  return (
    <section aria-labelledby="ranks">
      <h2 id="ranks" className="sr-only">
        Ranks
      </h2>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <dt className="text-sm text-slate-500">Benchmark rank</dt>
          <dd className="mt-1 text-xl font-semibold">{benchmark}</dd>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <dt className="text-sm text-slate-500">Community rank</dt>
          <dd className="mt-1 text-xl font-semibold">{community}</dd>
        </div>
      </dl>
    </section>
  );
}

function PresentationRankCards({ slug }: { slug: string }) {
  const [benchmarkState] = useApi<{ models: RankedModel[] }>(
    '/rankings?type=benchmark',
  );
  const [communityState] = useApi<{ models: RankedModel[] }>(
    '/rankings?type=community',
  );

  function visibleRank(state: typeof benchmarkState): string {
    if (state.status === 'loading') return 'Loading...';
    if (state.status === 'error') return 'Unavailable';

    const ranked = state.data.models
      .filter((row) => isPresentationModel(row.slug) && row.rank !== null)
      .sort((a, b) => a.rank! - b.rank!);

    const index = ranked.findIndex((row) => row.slug === slug);
    return index === -1 ? 'Not ranked' : `#${index + 1}`;
  }

  return (
    <RankCards
      benchmark={visibleRank(benchmarkState)}
      community={visibleRank(communityState)}
    />
  );
}

function ModelRankCards({ model }: { model: ModelDetail }) {
  if (presentationMode) {
    return <PresentationRankCards slug={model.slug} />;
  }

  return (
    <RankCards
      benchmark={formatRank(model.benchmarkRank)}
      community={formatRank(model.communityRank)}
    />
  );
}

function BenchmarkTable({ results }: { results: BenchmarkResult[] }) {
  const cell =
    'block py-1 before:mr-2 before:font-medium before:text-slate-500 before:content-[attr(data-label)] sm:table-cell sm:px-3 sm:py-2 sm:before:content-none';

  return (
    <table className="w-full text-left text-sm">
      <thead className="hidden border-b border-slate-200 text-slate-500 sm:table-header-group">
        <tr>
          <th className="px-3 py-2 font-medium">Benchmark</th>
          <th className="px-3 py-2 font-medium">Score</th>
          <th className="px-3 py-2 font-medium">Source</th>
          <th className="px-3 py-2 font-medium">Imported</th>
        </tr>
      </thead>
      <tbody>
        {results.map((result) => (
          <tr
            key={result.benchmark}
            className="block border-b border-slate-100 py-3 sm:table-row sm:py-0"
          >
            <td data-label="Benchmark" className={`${cell} font-medium`}>
              {result.benchmark}
            </td>
            <td data-label="Score" className={cell}>
              {formatPercent(result.value)}
            </td>
            <td data-label="Source" className={cell}>
              <a
                href={result.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-700 hover:underline"
              >
                {result.source.name}
              </a>
            </td>
            <td data-label="Imported" className={cell}>
              <time dateTime={result.fetchedAt}>
                {formatDateTime(result.fetchedAt)}
              </time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ModelDetails({
  model,
  onVoteUpdated,
}: {
  model: ModelDetail & {
    voteCount?: number;
    myVote?: 'UP' | 'DOWN' | null;
  };
  onVoteUpdated: () => void;
}) {
  return (
    <article className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {model.name}
        </h1>
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div className="flex items-center gap-2">
            <dt className="text-slate-500">Lab</dt>
            <dd className="flex items-center gap-2 font-medium">
              <LabLogo
                name={model.lab.name}
                logoUrl={model.lab.logoUrl}
                size="sm"
              />
              {model.lab.name}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="text-slate-500">Released</dt>
            <dd className="font-medium">
              {model.releaseDate === null ? (
                'Unknown'
              ) : (
                <time dateTime={model.releaseDate}>
                  {formatDate(model.releaseDate)}
                </time>
              )}
            </dd>
          </div>
        </dl>
      </header>

      <ModelRankCards model={model} />

      <section aria-labelledby="benchmarks">
        <h2 id="benchmarks" className="mb-3 text-lg font-semibold">
          Benchmark results
        </h2>
        {model.benchmarks.length === 0 ? (
          <p className="text-slate-500">No benchmark results available yet</p>
        ) : (
          <BenchmarkTable results={model.benchmarks} />
        )}
      </section>

      <section aria-labelledby="community">
        <h2 id="community" className="mb-3 text-lg font-semibold">
          Community
        </h2>
        <p className={model.communityScore === null ? 'text-slate-500' : ''}>
          {model.communityScore === null
            ? 'No votes yet'
            : `${formatPercent(model.communityScore)} up`}
        </p>
        <div className="mt-4">
          {typeof model.voteCount === 'number' ? (
            <CommunityVoting
              slug={model.slug}
              voteCount={model.voteCount}
              myVote={model.myVote ?? null}
              onUpdated={onVoteUpdated}
            />
          ) : (
            <VoteControls
              authenticated={false}
              myVote={null}
              voteCount={0}
              onVote={() => {}}
            />
          )}
        </div>
      </section>

      {typeof model.voteCount === 'number' && (
        <CommentsSection slug={model.slug} />
      )}
    </article>
  );
}

// Only an answer of our API about this slug means "not found": a network failure,
// or a 404 page from a proxy, is shown as a loading error that can be retried.
function isModelNotFound(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.apiMessage !== null &&
    (error.status === 404 || error.status === 400)
  );
}

function ModelContent({ slug }: { slug: string }) {
  const [state, retry] = useApi<ModelDetail>(
    `/models/${encodeURIComponent(slug)}`,
  );

  if (state.status === 'error' && isModelNotFound(state.error)) {
    return <NotFoundPage title="Model not found" />;
  }

  return (
    <>
      <Link
        to="/models"
        className="mb-6 inline-block text-sm font-medium text-indigo-700 hover:underline"
      >
        ← All models
      </Link>
      {state.status === 'loading' && <Loading label="Loading model…" />}
      {state.status === 'error' && (
        <LoadError message="The model could not be loaded." onRetry={retry} />
      )}
      {state.status === 'success' && (
        <ModelDetails model={state.data} onVoteUpdated={retry} />
      )}
    </>
  );
}

export default function ModelPage() {
  const { slug = '' } = useParams();

  return <ModelContent key={slug} slug={slug} />;
}
