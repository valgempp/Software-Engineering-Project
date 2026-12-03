import { describe, expect, it } from 'vitest';
import { getMetadataArgsStorage } from 'typeorm';
import { Vote } from './Vote.js';

describe('Vote entity', () => {
  it('uses the votes table', () => {
    const table = getMetadataArgsStorage().tables.find(
      (entry) => entry.target === Vote,
    );

    expect(table?.name).toBe('votes');
  });

  it('uses userId and modelId as a composite primary key', () => {
    const columns = getMetadataArgsStorage().columns.filter(
      (column) => column.target === Vote && column.options.primary,
    );

    expect(columns.map((column) => column.propertyName).sort()).toEqual([
      'modelId',
      'userId',
    ]);
  });

  it('allows UP and DOWN votes', () => {
    const direction = getMetadataArgsStorage().columns.find(
      (column) => column.target === Vote && column.propertyName === 'direction',
    );

    expect(direction?.options.enum).toEqual(['UP', 'DOWN']);
  });

  it('restricts deletion of models with votes', () => {
    const relation = getMetadataArgsStorage().relations.find(
      (entry) => entry.target === Vote && entry.propertyName === 'model',
    );

    expect(relation?.options.onDelete).toBe('RESTRICT');
  });
});
