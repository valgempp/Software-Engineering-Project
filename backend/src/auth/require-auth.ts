import type { AuthUser, ErrorResponse } from '@aimc/shared';
import type { RequestHandler, Response } from 'express';
import type { AuthStore } from './auth-store.js';
import { clearSessionCookie, readSessionCookie } from './session-cookie.js';
import { readSessionToken } from './session-token.js';

function notAuthenticated(res: Response): void {
  const body: ErrorResponse = { error: 'Not authenticated' };
  res.status(401).json(body);
}

/**
 * Puts the logged-in account in `res.locals.user`. The account is re-read on every
 * request, so blocking or deleting it ends its session at once.
 */
export function requireAuth(
  store: Pick<AuthStore, 'findActiveUser'>,
  secret: string,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const token = readSessionCookie(req);
      if (token === undefined) {
        notAuthenticated(res);
        return;
      }

      const userId = await readSessionToken(token, secret);
      const user = userId === null ? null : await store.findActiveUser(userId);
      if (!user) {
        clearSessionCookie(res);
        notAuthenticated(res);
        return;
      }

      res.locals.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** Only valid after `requireAuth`. */
export function currentUser(res: Response): AuthUser {
  return res.locals.user as AuthUser;
}

/** Must run after `requireAuth`. */
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (currentUser(res).role !== 'ADMIN') {
    const body: ErrorResponse = { error: 'Admin access required' };
    res.status(403).json(body);
    return;
  }
  next();
};
