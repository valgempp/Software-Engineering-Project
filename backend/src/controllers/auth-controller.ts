import type { ErrorResponse } from '@aimc/shared';
import type { RequestHandler } from 'express';
import { z } from 'zod';
import type { AuthStore } from '../auth/auth-store.js';
import { currentUser } from '../auth/require-auth.js';
import {
  clearSessionCookie,
  setSessionCookie,
} from '../auth/session-cookie.js';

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

      await setSessionCookie(res, user.id, secret);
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

      await setSessionCookie(res, user.id, secret);
      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  };
}

export const logoutController: RequestHandler = (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
};

/** Runs after `requireAuth`. */
export const meController: RequestHandler = (_req, res) => {
  res.status(200).json(currentUser(res));
};
