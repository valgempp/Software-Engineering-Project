import type { AuthStore } from '../auth/auth-store.js';
import { readSessionToken } from '../auth/session-token.js';

export function createVoteSessionResolver(store: AuthStore, secret: string) {
  return async (cookieHeader: string | undefined) => {
    const token = cookieHeader
      ?.split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith('aimc_session='))
      ?.slice('aimc_session='.length);

    if (!token) return null;

    const userId = await readSessionToken(token, secret);
    if (userId === null) return null;

    const user = await store.findActiveUser(userId);
    if (!user) return null;

    return { id: user.id, active: true };
  };
}
