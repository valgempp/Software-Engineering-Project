import { LessThan, type DataSource } from 'typeorm';
import { Comment, LLMModel, User } from '../entities/index.js';

export interface CommentItem {
  id: number;
  content: string;
  createdAt: string;
  author: {
    id: number;
    username: string;
  };
}

export interface CommentPage {
  comments: CommentItem[];
  hasMore: boolean;
  nextCursor: number | null;
}

export interface CommentStore {
  listByModelSlug(
    slug: string,
    options: { limit: number; beforeId?: number },
  ): Promise<CommentPage | null>;
  create(
    slug: string,
    userId: number,
    content: string,
  ): Promise<CommentItem | null>;
  findOwnership(id: number): Promise<{ id: number; userId: number } | null>;
  delete(id: number): Promise<boolean>;
}

function toCommentItem(comment: Comment): CommentItem {
  return {
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    author: {
      id: comment.user.id,
      username: comment.user.username,
    },
  };
}

export class TypeOrmCommentStore implements CommentStore {
  constructor(private readonly dataSource: DataSource) {}

  async listByModelSlug(
    slug: string,
    options: { limit: number; beforeId?: number },
  ): Promise<CommentPage | null> {
    const model = await this.dataSource
      .getRepository(LLMModel)
      .findOneBy({ slug });
    if (!model) {
      return null;
    }

    const rows = await this.dataSource.getRepository(Comment).find({
      where:
        options.beforeId !== undefined
          ? { modelId: model.id, id: LessThan(options.beforeId) }
          : { modelId: model.id },
      relations: { user: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: options.limit + 1,
    });

    const hasMore = rows.length > options.limit;
    const page = hasMore ? rows.slice(0, options.limit) : rows;
    const last = page.at(-1);

    return {
      comments: page.map(toCommentItem),
      hasMore,
      nextCursor: hasMore && last ? last.id : null,
    };
  }

  async create(
    slug: string,
    userId: number,
    content: string,
  ): Promise<CommentItem | null> {
    const model = await this.dataSource
      .getRepository(LLMModel)
      .findOneBy({ slug });
    if (!model) {
      return null;
    }

    const user = await this.dataSource
      .getRepository(User)
      .findOneByOrFail({ id: userId });

    const repo = this.dataSource.getRepository(Comment);
    const saved = await repo.save(
      repo.create({
        modelId: model.id,
        userId: user.id,
        content,
      }),
    );

    return {
      id: saved.id,
      content: saved.content,
      createdAt: saved.createdAt.toISOString(),
      author: {
        id: user.id,
        username: user.username,
      },
    };
  }

  async findOwnership(
    id: number,
  ): Promise<{ id: number; userId: number } | null> {
    const comment = await this.dataSource
      .getRepository(Comment)
      .findOneBy({ id });
    return comment ? { id: comment.id, userId: comment.userId } : null;
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.dataSource.getRepository(Comment).delete({ id });
    return (result.affected ?? 0) > 0;
  }
}
