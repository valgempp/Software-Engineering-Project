import { describe, expect, it } from 'vitest';
import {
  Benchmark,
  Comment,
  Lab,
  LLMModel,
  ModelSuggestion,
  Source,
  SourceType,
} from './index.js';
import { SavedComparison } from './SavedComparison.js';

describe('TypeORM entity lifecycle hooks', () => {
  it('normalizes LLMModel name and slug', () => {
    const model = new LLMModel();
    model.name = '  Aurora Lumen 2  ';
    model.slug = '  Aurora-Lumen-2  ';

    model.normalize();

    expect(model.name).toBe('Aurora Lumen 2');
    expect(model.slug).toBe('aurora-lumen-2');
  });

  it('normalizes Lab name and trims or clears blank logoUrl', () => {
    const lab = new Lab();
    lab.name = '  Open Lab  ';
    lab.logoUrl = '  https://example.com/logo.png  ';

    lab.normalize();
    expect(lab.name).toBe('Open Lab');
    expect(lab.logoUrl).toBe('https://example.com/logo.png');

    lab.logoUrl = '   ';
    lab.normalize();
    expect(lab.logoUrl).toBeNull();

    lab.logoUrl = null;
    lab.normalize();
    expect(lab.logoUrl).toBeNull();
  });

  it('normalizes Benchmark name and trims or clears blank description', () => {
    const benchmark = new Benchmark();
    benchmark.name = '  MMLU Pro  ';
    benchmark.description = '  Reasoning suite  ';

    benchmark.normalize();
    expect(benchmark.name).toBe('MMLU Pro');
    expect(benchmark.description).toBe('Reasoning suite');

    benchmark.description = '   ';
    benchmark.normalize();
    expect(benchmark.description).toBeNull();

    benchmark.description = null;
    benchmark.normalize();
    expect(benchmark.description).toBeNull();
  });

  it('normalizes Source name and url', () => {
    const source = new Source();
    source.name = '  Official Feed  ';
    source.url = '  https://example.com/feed.json  ';
    source.type = SourceType.BENCHMARK;

    source.normalize();

    expect(source.name).toBe('Official Feed');
    expect(source.url).toBe('https://example.com/feed.json');
  });

  it('normalizes ModelSuggestion name and provider', () => {
    const suggestion = new ModelSuggestion();
    suggestion.name = '  GPT-6  ';
    suggestion.provider = '  OpenAI  ';

    suggestion.normalize();

    expect(suggestion.name).toBe('GPT-6');
    expect(suggestion.provider).toBe('OpenAI');
  });

  it('normalizes SavedComparison name and model slugs', () => {
    const saved = new SavedComparison();
    saved.name = '  Top Models  ';
    saved.models = ['  Aurora-Lumen  ', ' Borealis-Drift '];

    saved.normalize();

    expect(saved.name).toBe('Top Models');
    expect(saved.models).toEqual(['aurora-lumen', 'borealis-drift']);
  });

  it('normalizes Comment content', () => {
    const comment = new Comment();
    comment.content = '  Helpful benchmark analysis  ';

    comment.normalize();

    expect(comment.content).toBe('Helpful benchmark analysis');
  });
});
