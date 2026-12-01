import type {
  CatalogModel,
  LabDetail,
  LabInput,
  LabSummary,
  ModelDetail,
  NewModelInput,
} from '@aimc/shared';
import type { DataSource } from 'typeorm';
import { Lab, LLMModel, Score } from '../entities/index.js';

export interface Catalog {
  listLabs(): Promise<LabSummary[]>;
  findModel(slug: string): Promise<ModelDetail | null>;
  listModels(lab?: string): Promise<CatalogModel[]>;
  modelExists(slug: string): Promise<boolean>;
  /** Resolves to null when the lab does not exist: a model is never created without its lab. */
  createModel(input: NewModelInput): Promise<CatalogModel | null>;
  /** Resolves to null when the lab does not exist. */
  updateModel(
    slug: string,
    input: Omit<NewModelInput, 'slug'>,
  ): Promise<CatalogModel | null>;
  /** Resolves to false when the model still has benchmark scores. */
  deleteModel(slug: string): Promise<boolean>;
  findLab(id: number): Promise<LabDetail | null>;
  /** True when a lab other than `exceptId` already uses this name. */
  labNameTaken(name: string, exceptId?: number): Promise<boolean>;
  createLab(input: LabInput): Promise<LabDetail>;
  updateLab(id: number, input: LabInput): Promise<LabDetail>;
  /** Resolves to false when the lab still has models. */
  deleteLab(id: number): Promise<boolean>;
}

// Sorted in code rather than by PostgreSQL: the result does not depend on the database collation.
const collator = new Intl.Collator('en', {
  sensitivity: 'base',
  numeric: true,
});
const byName = (a: { name: string }, b: { name: string }) =>
  collator.compare(a.name, b.name);

export class CatalogService implements Catalog {
  constructor(private readonly dataSource: DataSource) {}

  async listLabs(): Promise<LabSummary[]> {
    const labs = await this.dataSource
      .getRepository(Lab)
      .find({ relations: { models: true } });

    return labs.sort(byName).map((lab) => ({
      ...toLabDetail(lab),
      models: lab.models.sort(byName).map(({ name, slug }) => ({ name, slug })),
    }));
  }

  async findLab(id: number): Promise<LabDetail | null> {
    const lab = await this.dataSource.getRepository(Lab).findOneBy({ id });
    return lab && toLabDetail(lab);
  }

  async labNameTaken(name: string, exceptId?: number): Promise<boolean> {
    const lab = await this.dataSource.getRepository(Lab).findOneBy({ name });
    return lab !== null && lab.id !== exceptId;
  }

  async createLab(input: LabInput): Promise<LabDetail> {
    const repo = this.dataSource.getRepository(Lab);
    const lab = await repo.save(
      repo.create({ name: input.name, logoUrl: null }),
    );
    return toLabDetail(lab);
  }

  async updateLab(id: number, input: LabInput): Promise<LabDetail> {
    const repo = this.dataSource.getRepository(Lab);
    const lab = await repo.findOneByOrFail({ id });
    lab.name = input.name;
    return toLabDetail(await repo.save(lab));
  }

  async deleteLab(id: number): Promise<boolean> {
    const hasModels = await this.dataSource
      .getRepository(LLMModel)
      .existsBy({ lab: { id } });
    if (hasModels) {
      return false;
    }

    await this.dataSource.getRepository(Lab).delete({ id });
    return true;
  }

  async listModels(lab?: string): Promise<CatalogModel[]> {
    const models = await this.dataSource.getRepository(LLMModel).find({
      where: lab ? { lab: { name: lab } } : {},
      relations: { lab: true },
    });

    return models.sort(byName).map(toCatalogModel);
  }

  modelExists(slug: string): Promise<boolean> {
    return this.dataSource.getRepository(LLMModel).existsBy({ slug });
  }

  async createModel(input: NewModelInput): Promise<CatalogModel | null> {
    const lab = await this.dataSource
      .getRepository(Lab)
      .findOneBy({ name: input.lab });
    if (!lab) {
      return null;
    }

    const repo = this.dataSource.getRepository(LLMModel);
    const model = await repo.save(
      repo.create({
        name: input.name,
        slug: input.slug,
        releaseDate: input.releaseDate ?? null,
        lab,
      }),
    );
    return toCatalogModel(model);
  }

  async updateModel(
    slug: string,
    input: Omit<NewModelInput, 'slug'>,
  ): Promise<CatalogModel | null> {
    const lab = await this.dataSource
      .getRepository(Lab)
      .findOneBy({ name: input.lab });
    if (!lab) {
      return null;
    }

    const repo = this.dataSource.getRepository(LLMModel);
    const model = await repo.findOneByOrFail({ slug });
    model.name = input.name;
    model.releaseDate = input.releaseDate ?? null;
    model.lab = lab;
    return toCatalogModel(await repo.save(model));
  }

  async deleteModel(slug: string): Promise<boolean> {
    const repo = this.dataSource.getRepository(LLMModel);
    const model = await repo.findOneByOrFail({ slug });
    const hasScores = await this.dataSource
      .getRepository(Score)
      .existsBy({ modelId: model.id });
    if (hasScores) {
      return false;
    }

    await repo.delete({ id: model.id });
    return true;
  }

  async findModel(slug: string): Promise<ModelDetail | null> {
    const model = await this.dataSource.getRepository(LLMModel).findOne({
      where: { slug },
      relations: { lab: true, scores: { benchmark: true, source: true } },
    });
    if (!model) {
      return null;
    }

    return {
      name: model.name,
      slug: model.slug,
      releaseDate: model.releaseDate,
      lab: { name: model.lab.name, logoUrl: model.lab.logoUrl },
      benchmarkScore: model.benchmarkScore,
      benchmarkRank: model.benchmarkRank,
      communityScore: model.communityScore,
      communityRank: model.communityRank,
      benchmarks: model.scores
        .map((score) => ({
          benchmark: score.benchmark.name,
          value: score.value,
          source: { name: score.source.name, url: score.source.url },
          fetchedAt: score.fetchedAt.toISOString(),
        }))
        .sort((a, b) => collator.compare(a.benchmark, b.benchmark)),
    };
  }
}

function toCatalogModel(model: LLMModel): CatalogModel {
  return {
    name: model.name,
    slug: model.slug,
    lab: model.lab.name,
    releaseDate: model.releaseDate,
  };
}

function toLabDetail(lab: Lab): LabDetail {
  return { id: lab.id, name: lab.name, logoUrl: lab.logoUrl };
}
