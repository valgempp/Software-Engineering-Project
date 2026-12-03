import type { AuthUser, ErrorResponse } from '@aimc/shared';
import type { CookieOptions, Request, RequestHandler, Response } from 'express';
import { z } from 'zod';
import type { AuthStore } from '../auth/auth-store.js';
import {
  readSessionToken,
  SESSION_DURATION_MS,
  signSessionToken,
} from '../auth/session-token.js';

const SESSION_COOKIE = 'aimc_session';
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

const emailSchema = z.string().trim().toLowerCase();

const registrationSchema = z.object({
  email: emailSchema.max(254).pipe(z.email()),
  username: z.string().trim().min(1).max(100),
  // bcrypt ignores everything after 72 bytes.
  password: z
    .string()
    .min(8)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
      message: 'Password must not exceed 72 bytes',
    }),
  privacyAccepted: z.literal(true),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

function sessionToken(req: Request): string | undefined {
  return req.headers.cookie
    ?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
}

async function startSession(
  res: Response,
  user: AuthUser,
  secret: string,
): Promise<void> {
  res.cookie(SESSION_COOKIE, await signSessionToken(user.id, secret), {
    ...cookieOptions,
    maxAge: SESSION_DURATION_MS,
  });
}

function notAuthenticated(res: Response): void {
  const body: ErrorResponse = { error: 'Not authenticated' };
  res.status(401).json(body);
}

export function registerController(
  store: AuthStore,
  secret: string,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const result = registrationSchema.safeParse(req.body);
      if (!result.success) {
        res.status(400).json({
          error: 'Invalid registration data',
          details: result.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }

      const { email, username, password } = result.data;
      const user = await store.register({ email, username, password });
      if (!user) {
        const body: ErrorResponse = {
          error: 'Email or username already exists',
        };
        res.status(409).json(body);
        return;
      }

      await startSession(res, user, secret);
      res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  };
}

export function loginController(
  store: AuthStore,
  secret: string,
): RequestHandler {
  return async (req, res, next) => {
    try {
      const result = loginSchema.safeParse(req.body);
      if (!result.success) {
        const body: ErrorResponse = {
          error: 'Invalid or missing required fields',
        };
        res.status(400).json(body);
        return;
      }

      const user = await store.authenticate(
        result.data.email,
        result.data.password,
      );
      if (user === 'invalid') {
        const body: ErrorResponse = { error: 'Invalid email or password' };
        res.status(401).json(body);
        return;
      }
      if (user === 'blocked') {
        const body: ErrorResponse = { error: 'Your account is blocked' };
        res.status(403).json(body);
        return;
      }

      await startSession(res, user, secret);
      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  };
}

export const logoutController: RequestHandler = (_req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.status(204).end();
};

export function meController(store: AuthStore, secret: string): RequestHandler {
  return async (req, res, next) => {
    try {
      const token = sessionToken(req);
      const userId = token ? await readSessionToken(token, secret) : null;
      if (userId === null) {
        notAuthenticated(res);
        return;
      }

      // Re-read on every request: a blocked or deleted account loses its session at once.
      const user = await store.findActiveUser(userId);
      if (!user) {
        res.clearCookie(SESSION_COOKIE, cookieOptions);
        notAuthenticated(res);
        return;
      }

      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  };
}
