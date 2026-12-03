import type { DataSource } from 'typeorm';
import { Lab, LLMModel, Score } from '../entities/index.js';

export type QuerySource = Pick<DataSource, 'getRepository'>;

export function findModelsWithLab(
  source: QuerySource,
  labName?: string,
): Promise<LLMModel[]> {
  return source
    .getRepository(LLMModel)
    .find(
      labName
        ? { where: { lab: { name: labName } }, relations: { lab: true } }
        : { relations: { lab: true } },
    );
}

export function modelExistsBySlug(
  source: QuerySource,
  slug: string,
): Promise<boolean> {
  return source.getRepository(LLMModel).existsBy({ slug });
}

export function findModelBySlugOrFail(
  source: QuerySource,
  slug: string,
): Promise<LLMModel> {
  return source.getRepository(LLMModel).findOneByOrFail({ slug });
}

export function findModelBySlugWithDetails(
  source: QuerySource,
  slug: string,
): Promise<LLMModel | null> {
  return source.getRepository(LLMModel).findOne({
    where: { slug },
    relations: { lab: true, scores: { benchmark: true, source: true } },
  });
}

export function findLabByName(
  source: QuerySource,
  name: string,
): Promise<Lab | null> {
  return source.getRepository(Lab).findOneBy({ name });
}

export function findScoreWithRelations(
  source: QuerySource,
  modelId: number,
  benchmarkId: number,
): Promise<Score | null> {
  return source.getRepository(Score).findOne({
    where: { modelId, benchmarkId },
    relations: { model: true, benchmark: true, source: true },
  });
}
