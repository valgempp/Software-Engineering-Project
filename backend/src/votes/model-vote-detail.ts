import type { ModelDetail } from '@aimc/shared';
import type { VoteSummary } from './vote-summary.js';

export interface ModelWithVotes extends ModelDetail, VoteSummary {}

export function withVoteSummary(
  model: ModelDetail,
  summary: VoteSummary,
): ModelWithVotes {
  return {
    ...model,
    voteCount: summary.voteCount,
    myVote: summary.myVote,
  };
}
