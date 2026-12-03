import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { LLMModel } from './LLMModel.js';
import { User } from './User.js';
import type { VoteDirection } from '../ranking/vote-rules.js';

@Entity({ name: 'votes' })
@Index('IDX_votes_model_id', ['modelId'])
export class Vote {
  @PrimaryColumn({ name: 'user_id', type: 'int' })
  userId!: number;

  @ManyToOne(() => User, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_votes_user' })
  user!: Relation<User>;

  @PrimaryColumn({ name: 'model_id', type: 'int' })
  modelId!: number;

  @ManyToOne(() => LLMModel, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'model_id', foreignKeyConstraintName: 'FK_votes_model' })
  model!: Relation<LLMModel>;

  @Column({
    type: 'enum',
    enum: ['UP', 'DOWN'],
    enumName: 'vote_direction',
  })
  direction!: VoteDirection;
}
