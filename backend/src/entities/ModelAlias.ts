import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Source } from './Source.js';
import { LLMModel } from './LLMModel.js';

@Entity({ name: 'model_aliases' })
@Unique(['sourceId', 'externalName'])
export class ModelAlias {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'source_id', type: 'int' })
  sourceId!: number;

  @ManyToOne(() => Source, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'source_id' })
  source!: Relation<Source>;

  @Column({ name: 'external_name', type: 'varchar', length: 255 })
  externalName!: string;

  @Column({ name: 'model_id', type: 'int', nullable: true })
  modelId!: number | null;

  @ManyToOne(() => LLMModel, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'model_id' })
  model!: Relation<LLMModel> | null;
}
