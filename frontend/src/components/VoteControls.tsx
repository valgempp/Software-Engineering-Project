export type VoteDirection = 'UP' | 'DOWN';

interface VoteControlsProps {
  authenticated: boolean;
  myVote: VoteDirection | null;
  voteCount: number;
  onVote: (direction: VoteDirection) => void;
  pending?: boolean;
}

export default function VoteControls({
  authenticated,
  myVote,
  voteCount,
  onVote,
  pending = false,
}: VoteControlsProps) {
  if (!authenticated) {
    return <p className="text-sm text-slate-500">Log in to vote</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        {voteCount} {voteCount === 1 ? 'vote' : 'votes'}
      </p>

      <div className="flex gap-3">
        {(['UP', 'DOWN'] as const).map((direction) => (
          <button
            key={direction}
            type="button"
            aria-label={direction === 'UP' ? 'Upvote' : 'Downvote'}
            aria-pressed={myVote === direction}
            disabled={pending}
            onClick={() => onVote(direction)}
            className={`rounded-lg border px-4 py-2 font-medium disabled:opacity-50 ${
              myVote === direction
                ? 'border-indigo-700 bg-indigo-700 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {direction === 'UP' ? 'Upvote' : 'Downvote'}
          </button>
        ))}
      </div>
    </div>
  );
}
