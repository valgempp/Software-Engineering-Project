import { useEffect, useState } from 'react';
import VoteControls, { type VoteDirection } from './VoteControls';

interface CommunityVotingProps {
  slug: string;
  voteCount: number;
  myVote: VoteDirection | null;
  onUpdated: () => void;
}

export default function CommunityVoting({
  slug,
  voteCount,
  myVote,
  onUpdated,
}: CommunityVotingProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void fetch('/api/auth/me', {
      credentials: 'same-origin',
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setAuthenticated(response.ok);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Unable to verify your session.');
        }
      });

    return () => controller.abort();
  }, []);

  async function handleVote(direction: VoteDirection) {
    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/models/${encodeURIComponent(slug)}/vote`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ direction }),
        },
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setAuthenticated(false);
        }
        throw new Error('Unable to save your vote.');
      }

      onUpdated();
    } catch {
      setError('Unable to save your vote.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <VoteControls
        authenticated={authenticated}
        voteCount={voteCount}
        myVote={myVote}
        onVote={(direction) => void handleVote(direction)}
        pending={pending}
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
