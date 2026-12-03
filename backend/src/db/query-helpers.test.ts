import { describe, expect, it, vi } from 'vitest';
import { Lab, LLMModel, Score } from '../entities/index.js';
import {
  findLabByName,
  findModelBySlugOrFail,
  findModelBySlugWithDetails,
  findModelsWithLab,
  findScoreWithRelations,
  modelExistsBySlug,
  type QuerySource,
} from './query-helpers.js';

function createMockSource(repos: Map<unknown, unknown>): QuerySource {
  return {
    getRepository: ((entity: unknown) => {
      const repo = repos.get(entity);
      if (!repo) {
        throw new Error(`Unexpected repository request`);
      }
      return repo;
    }) as QuerySource['getRepository'],
  };
}

describe('repository query helpers', () => {
  it('findModelsWithLab queries all models with lab relation when no filter is given', async () => {
    const expected = [{ id: 1, slug: 'alpha' }];
    const find = vi.fn().mockResolvedValue(expected);
    const source = createMockSource(new Map([[LLMModel, { find }]]));

    const result = await findModelsWithLab(source);

    expect(result).toBe(expected);
    expect(find).toHaveBeenCalledWith({ relations: { lab: true } });
  });

  it('findModelsWithLab filters by lab name when provided', async () => {
    const expected = [{ id: 1, slug: 'alpha' }];
    const find = vi.fn().mockResolvedValue(expected);
    const source = createMockSource(new Map([[LLMModel, { find }]]));

    const result = await findModelsWithLab(source, 'Open Lab');

    expect(result).toBe(expected);
    expect(find).toHaveBeenCalledWith({
      where: { lab: { name: 'Open Lab' } },
      relations: { lab: true },
    });
  });

  it('modelExistsBySlug delegates to existsBy({ slug })', async () => {
    const existsBy = vi.fn().mockResolvedValue(true);
    const source = createMockSource(new Map([[LLMModel, { existsBy }]]));

    const exists = await modelExistsBySlug(source, 'alpha');

    expect(exists).toBe(true);
    expect(existsBy).toHaveBeenCalledWith({ slug: 'alpha' });
  });

  it('findModelBySlugOrFail delegates to findOneByOrFail({ slug })', async () => {
    const model = { id: 1, slug: 'alpha' };
    const findOneByOrFail = vi.fn().mockResolvedValue(model);
    const source = createMockSource(new Map([[LLMModel, { findOneByOrFail }]]));

    const result = await findModelBySlugOrFail(source, 'alpha');

    expect(result).toBe(model);
    expect(findOneByOrFail).toHaveBeenCalledWith({ slug: 'alpha' });
  });

  it('findModelBySlugWithDetails loads lab and score relations', async () => {
    const model = { id: 1, slug: 'alpha', scores: [] };
    const findOne = vi.fn().mockResolvedValue(model);
    const source = createMockSource(new Map([[LLMModel, { findOne }]]));

    const result = await findModelBySlugWithDetails(source, 'alpha');

    expect(result).toBe(model);
    expect(findOne).toHaveBeenCalledWith({
      where: { slug: 'alpha' },
      relations: { lab: true, scores: { benchmark: true, source: true } },
    });
  });

  it('findLabByName delegates to Lab repository findOneBy({ name })', async () => {
    const lab = { id: 1, name: 'Open Lab' };
    const findOneBy = vi.fn().mockResolvedValue(lab);
    const source = createMockSource(new Map([[Lab, { findOneBy }]]));

    const result = await findLabByName(source, 'Open Lab');

    expect(result).toBe(lab);
    expect(findOneBy).toHaveBeenCalledWith({ name: 'Open Lab' });
  });

  it('findScoreWithRelations loads score by composite key with model, benchmark and source', async () => {
    const score = { modelId: 1, benchmarkId: 2, value: 88.5 };
    const findOne = vi.fn().mockResolvedValue(score);
    const source = createMockSource(new Map([[Score, { findOne }]]));

    const result = await findScoreWithRelations(source, 1, 2);

    expect(result).toBe(score);
    expect(findOne).toHaveBeenCalledWith({
      where: { modelId: 1, benchmarkId: 2 },
      relations: { model: true, benchmark: true, source: true },
    });
  });
});
