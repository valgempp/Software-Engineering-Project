import type { DataSource, EntityManager } from 'typeorm';
import { LLMModel, Score } from '../entities/index.js';
import { calculateBenchmarkRanking } from './ranking-service.js';

export async function recalculateBenchmarkRankings(
  db: DataSource,
  existingManager?: EntityManager,
): Promise<void> {
  const recalculate = async (manager: EntityManager): Promise<void> => {
    const models = await manager.getRepository(LLMModel).find();
    const scores = await manager.getRepository(Score).find();

    const ranking = calculateBenchmarkRanking(
      models.map((model) => ({
        id: model.id,
        name: model.name,
        scores: scores
          .filter((score) => score.modelId === model.id)
          .map((score) => score.value),
      })),
    );

    for (const result of ranking) {
      await manager.getRepository(LLMModel).update(result.id, {
        benchmarkScore:
          result.score === null ? null : Math.round(result.score * 100) / 100,
        benchmarkRank: result.rank,
      });
    }
  };

  if (existingManager) {
    await recalculate(existingManager);
  } else {
    await db.transaction(recalculate);
  }
}
