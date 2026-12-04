import { ModelAlias } from './ModelAlias.js';
import { News } from './News.js';
import { SavedComparison } from './SavedComparison.js';
import { ModelSuggestion } from './ModelSuggestion.js';
import { Benchmark } from './Benchmark.js';
import { Lab } from './Lab.js';
import { LLMModel } from './LLMModel.js';
import { Score } from './Score.js';
import { Source } from './Source.js';
import { Comment } from './Comment.js';
import { User } from './User.js';
import { Vote } from './Vote.js';

export {
  Benchmark,
  Comment,
  Lab,
  LLMModel,
  ModelSuggestion,
  Score,
  Source,
  User,
  Vote,
};
export { SourceType } from './Source.js';

export const entities = [
  ModelAlias,
  News,
  SavedComparison,
  Lab,
  LLMModel,
  Benchmark,
  Score,
  Source,
  ModelSuggestion,
  User,
  Vote,
  Comment,
];
