import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  readSessionToken,
  SESSION_DURATION_MS,
  signSessionToken,
} from './session-token.js';

const SECRET = 'test-secret-with-at-least-32-characters';

afterEach(() => {
  vi.useRealTimers();
});

describe('session token', () => {
  it('reads back the user id it was signed with', async () => {
    const token = await signSessionToken(42, SECRET);

    expect(await readSessionToken(token, SECRET)).toBe(42);
  });

  it('rejects a token signed with another secret', async () => {
    const token = await signSessionToken(42, SECRET);

    expect(
      await readSessionToken(token, 'another-secret-with-32-characters!!'),
    ).toBeNull();
  });

  it('rejects a token once its 7 days are over', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T00:00:00Z'));
    const token = await signSessionToken(42, SECRET);

    vi.setSystemTime(Date.now() + SESSION_DURATION_MS + 1000);

    expect(await readSessionToken(token, SECRET)).toBeNull();
  });

  it.each(['', 'not-a-jwt', 'a.b.c'])('rejects %j', async (token) => {
    expect(await readSessionToken(token, SECRET)).toBeNull();
  });
});
