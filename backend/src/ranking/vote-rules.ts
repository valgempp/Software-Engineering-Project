export type VoteDirection = 'UP' | 'DOWN';

export function nextVote(
  current: VoteDirection | null,
  requested: VoteDirection,
): VoteDirection | null {
  return current === requested ? null : requested;
}
