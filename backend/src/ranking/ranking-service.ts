function validScores(scores: number[]): number[] {
  return scores.filter(
    (score) => Number.isFinite(score) && score >= 0 && score <= 100,
  );
}

export function calculateBenchmarkScore(scores: number[]): number | null {
  const valid = validScores(scores);

  if (valid.length === 0) {
    return null;
  }

  const total = valid.reduce((sum, score) => sum + score, 0);

  return total / valid.length;
}

interface ModelScores {
  id: number;
  name: string;
  scores: number[];
}

interface ModelRanking {
  id: number;
  score: number | null;
  rank: number | null;
}

export function calculateBenchmarkRanking(
  models: ModelScores[],
): ModelRanking[] {
  const results = models.map((model) => ({
    id: model.id,
    name: model.name,
    score: calculateBenchmarkScore(model.scores),
    benchmarkCount: validScores(model.scores).length,
    rank: null as number | null,
  }));

  const eligible = results
    .filter((model) => model.benchmarkCount >= 3)
    .sort(
      (a, b) =>
        (b.score ?? 0) - (a.score ?? 0) ||
        b.benchmarkCount - a.benchmarkCount ||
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
