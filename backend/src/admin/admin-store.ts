import type { DataSource } from 'typeorm';
import { Comment, Lab, LLMModel, Source, User } from '../entities/index.js';
import type { UserRole, UserStatus } from '../entities/User.js';
import { ModelAlias } from '../entities/ModelAlias.js';
import { recalculateCommunityRankings } from '../ranking/recalculate-community-rankings.js';

export interface AdminUserItem {
  id: number;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface AdminCommentItem {
  id: number;
  content: string;
  createdAt: string;
  authorUsername: string;
  modelSlug: string;
  modelName: string;
}

export interface AdminImportSourceItem {
  id: number;
  name: string;
  url: string;
  type: string;
  lastSuccessAt: string | null;
  lastError: string | null;
}

export interface AdminAliasItem {
  id: number;
  sourceId: number;
  sourceName: string;
  externalName: string;
  modelId: number | null;
  modelSlug: string | null;
  modelName: string | null;
}

export interface AliasModelInput {
  name: string;
  slug: string;
  lab: string;
  releaseDate?: string | null;
}

export interface AdminStore {
  listUsers(): Promise<AdminUserItem[]>;
  setUserStatus(id: number, status: UserStatus): Promise<AdminUserItem | null>;
  deleteUser(id: number): Promise<boolean>;
  listComments(): Promise<AdminCommentItem[]>;
  deleteComment(id: number): Promise<boolean>;
  listImportStatuses(): Promise<AdminImportSourceItem[]>;
  listAliases(): Promise<AdminAliasItem[]>;
  linkAliasToModel(
    aliasId: number,
    modelSlug: string,
  ): Promise<'ok' | 'alias_not_found' | 'model_not_found'>;
  createModelForAlias(
    aliasId: number,
    input: AliasModelInput,
  ): Promise<'ok' | 'alias_not_found' | 'lab_not_found' | 'slug_exists'>;
}

function toAdminUser(user: User): AdminUserItem {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
  };
}

export class TypeOrmAdminStore implements AdminStore {
  constructor(private readonly dataSource: DataSource) {}

  async listUsers(): Promise<AdminUserItem[]> {
    const users = await this.dataSource
      .getRepository(User)
      .find({ order: { createdAt: 'DESC', id: 'DESC' } });
    return users.map(toAdminUser);
  }

  async setUserStatus(
    id: number,
    status: UserStatus,
  ): Promise<AdminUserItem | null> {
    const repo = this.dataSource.getRepository(User);
    const user = await repo.findOneBy({ id });
    if (!user) {
      return null;
    }
    user.status = status;
    return toAdminUser(await repo.save(user));
  }

  async deleteUser(id: number): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const result = await manager.getRepository(User).delete({ id });
      const deleted = (result.affected ?? 0) > 0;
      if (deleted) {
        await recalculateCommunityRankings(manager);
      }
      return deleted;
    });
  }

  async listComments(): Promise<AdminCommentItem[]> {
    const comments = await this.dataSource.getRepository(Comment).find({
      relations: { user: true, model: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });

    return comments.map((comment) => ({
      id: comment.id,
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
      authorUsername: comment.user.username,
      modelSlug: comment.model.slug,
      modelName: comment.model.name,
    }));
  }

  async deleteComment(id: number): Promise<boolean> {
    const result = await this.dataSource.getRepository(Comment).delete({ id });
    return (result.affected ?? 0) > 0;
  }

  async listImportStatuses(): Promise<AdminImportSourceItem[]> {
    const sources = await this.dataSource
      .getRepository(Source)
      .find({ order: { id: 'ASC' } });

    return sources.map((source) => ({
      id: source.id,
      name: source.name,
      url: source.url,
      type: source.type,
      lastSuccessAt: source.lastSuccessAt
        ? source.lastSuccessAt.toISOString()
        : null,
      lastError: source.lastError,
    }));
  }

  async listAliases(): Promise<AdminAliasItem[]> {
    const aliases = await this.dataSource.getRepository(ModelAlias).find({
      relations: { source: true, model: true },
      order: { id: 'ASC' },
    });

    return aliases.map((alias) => ({
      id: alias.id,
      sourceId: alias.sourceId,
      sourceName: alias.source.name,
      externalName: alias.externalName,
      modelId: alias.modelId,
      modelSlug: alias.model?.slug ?? null,
      modelName: alias.model?.name ?? null,
    }));
  }

  async linkAliasToModel(
    aliasId: number,
    modelSlug: string,
  ): Promise<'ok' | 'alias_not_found' | 'model_not_found'> {
    const aliasRepo = this.dataSource.getRepository(ModelAlias);
    const alias = await aliasRepo.findOneBy({ id: aliasId });
    if (!alias) {
      return 'alias_not_found';
    }

    const model = await this.dataSource
      .getRepository(LLMModel)
      .findOneBy({ slug: modelSlug });
    if (!model) {
      return 'model_not_found';
    }

    alias.modelId = model.id;
    alias.model = model;
    await aliasRepo.save(alias);
    return 'ok';
  }

  async createModelForAlias(
    aliasId: number,
    input: AliasModelInput,
  ): Promise<'ok' | 'alias_not_found' | 'lab_not_found' | 'slug_exists'> {
    return this.dataSource.transaction(async (manager) => {
      const aliasRepo = manager.getRepository(ModelAlias);
      const alias = await aliasRepo.findOneBy({ id: aliasId });
      if (!alias) {
        return 'alias_not_found';
      }

      const modelRepo = manager.getRepository(LLMModel);
      if (await modelRepo.existsBy({ slug: input.slug })) {
        return 'slug_exists';
      }

      const lab = await manager
        .getRepository(Lab)
        .findOneBy({ name: input.lab });
      if (!lab) {
        return 'lab_not_found';
      }

      const created = await modelRepo.save(
        modelRepo.create({
          name: input.name,
          slug: input.slug,
          releaseDate: input.releaseDate ?? null,
          lab,
        }),
      );

      alias.modelId = created.id;
      alias.model = created;
      await aliasRepo.save(alias);
      return 'ok';
    });
  }
}
