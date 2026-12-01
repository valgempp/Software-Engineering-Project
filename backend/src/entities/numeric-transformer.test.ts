import { describe, expect, it } from 'vitest';
import { numericTransformer } from './numeric-transformer.js';

describe('numericTransformer', () => {
  it('keeps a number unchanged when writing to PostgreSQL', () => {
    expect(numericTransformer.to(85.5)).toBe(85.5);
    expect(numericTransformer.to(0)).toBe(0);
  });

  it('preserves null when writing to PostgreSQL', () => {
    expect(numericTransformer.to(null)).toBeNull();
  });

  it('converts PostgreSQL numeric strings into numbers', () => {
    expect(numericTransformer.from('85.50')).toBe(85.5);
    expect(numericTransformer.from('0')).toBe(0);
    expect(numericTransformer.from('-12.25')).toBe(-12.25);
  });

  it('preserves null when reading from PostgreSQL', () => {
    expect(numericTransformer.from(null)).toBeNull();
  });
});
