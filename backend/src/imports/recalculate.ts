import type { DataSource } from 'typeorm';
import { LLMModel, Score } from '../entities/index.js';

// Temporary integration until the team's shared RankingService is merged.
export async function recalculateImportedRankings(db: DataSource): Promise<void> {
  await db.transaction(async (manager) => {
    const models = manager.getRepository(LLMModel);
    const scores = await manager.getRepository(Score).find();
    const groups = new Map<number, number[]>();
    for (const score of scores) {
      if (!Number.isFinite(score.value) || score.value < 0 || score.value > 100) continue;
      const values = groups.get(score.modelId) ?? [];
      values.push(score.value);
      groups.set(score.modelId, values);
    }
    const rows = (await models.find()).map((model) => {
      const values = groups.get(model.id) ?? [];
      return {
        model,
        count: values.length,
        average: values.length ? values.reduce((a, b) => a + b, 0) / values.length : null,
      };
    });
    const ranked = rows.filter((row) => row.count >= 3).sort(
      (a, b) => (b.average ?? 0) - (a.average ?? 0) || b.count - a.count ||
        a.model.name.localeCompare(b.model.name) || a.model.id - b.model.id,
    );
    const ranks = new Map(ranked.map((row, i) => [row.model.id, i + 1]));
    for (const row of rows) {
      await models.update(row.model.id, {
        benchmarkScore: row.average,
        benchmarkRank: ranks.get(row.model.id) ?? null,
      });
    }
  });
}
