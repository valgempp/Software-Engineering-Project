import { describe, expect, it } from 'vitest';
import { nextVote } from './vote-rules.js';

describe('vote rules', () => {
  it('creates an UP vote', () => {
    expect(nextVote(null, 'UP')).toBe('UP');
  });

  it('creates a DOWN vote', () => {
    expect(nextVote(null, 'DOWN')).toBe('DOWN');
  });

  it('removes an UP vote when clicked again', () => {
    expect(nextVote('UP', 'UP')).toBeNull();
  });

  it('removes a DOWN vote when clicked again', () => {
    expect(nextVote('DOWN', 'DOWN')).toBeNull();
  });

  it('changes UP to DOWN', () => {
    expect(nextVote('UP', 'DOWN')).toBe('DOWN');
  });

  it('changes DOWN to UP', () => {
    expect(nextVote('DOWN', 'UP')).toBe('UP');
  });
});
