import type { CookieOptions, Request, Response } from 'express';
import { SESSION_DURATION_MS, signSessionToken } from './session-token.js';

const SESSION_COOKIE = 'aimc_session';
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

export function readSessionCookie(req: Request): string | undefined {
  return req.headers.cookie
    ?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
}

export async function setSessionCookie(
  res: Response,
  userId: number,
  secret: string,
): Promise<void> {
  res.cookie(SESSION_COOKIE, await signSessionToken(userId, secret), {
    ...cookieOptions,
    maxAge: SESSION_DURATION_MS,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
}
