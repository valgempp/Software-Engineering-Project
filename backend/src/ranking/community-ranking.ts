interface CommunityModel {
  id: number;
  name: string;
  up: number;
  down: number;
}

interface CommunityRanking {
  id: number;
  score: number | null;
  rank: number | null;
}

export function calculateCommunityScore(
  up: number,
  down: number,
): number | null {
  const total = up + down;

  if (total === 0) {
    return null;
  }

  return (up / total) * 100;
}

export function calculateCommunityRanking(
  models: CommunityModel[],
): CommunityRanking[] {
  const results = models.map((model) => ({
    id: model.id,
    name: model.name,
    score: calculateCommunityScore(model.up, model.down),
    voteCount: model.up + model.down,
    rank: null as number | null,
  }));

  const eligible = results
    .filter((model) => model.voteCount >= 10)
    .sort(
      (a, b) =>
        (b.score ?? 0) - (a.score ?? 0) ||
        b.voteCount - a.voteCount ||
        a.name.localeCompare(b.name) ||
        a.id - b.id,
    );

  eligible.forEach((model, index) => {
    model.rank = index + 1;
  });

  const unranked = results.filter((model) => model.rank === null);

  return [...eligible, ...unranked].map(({ id, score, rank }) => ({
    id,
    score,
    rank,
  }));
}
