import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { LLMModel } from './LLMModel.js';
import { User } from './User.js';

@Entity({ name: 'comments' })
@Index('IDX_comments_model_id', ['modelId'])
export class Comment {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: Relation<User>;

  @Column({ name: 'model_id', type: 'int' })
  modelId!: number;

  @ManyToOne(() => LLMModel, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'model_id' })
  model!: Relation<LLMModel>;

  @Column({ type: 'varchar', length: 1000 })
  content!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @BeforeInsert()
  @BeforeUpdate()
  normalize(): void {
    this.content = this.content.trim();
  }
}
