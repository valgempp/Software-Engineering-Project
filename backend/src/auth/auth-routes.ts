import { Router } from 'express';
import {
  loginController,
  logoutController,
  meController,
  registerController,
} from '../controllers/auth-controller.js';
import type { AuthStore } from './auth-store.js';
import { requireAuth } from './require-auth.js';

export function authRouter(store: AuthStore, secret: string): Router {
  const router = Router();

  router.post('/register', registerController(store, secret));
  router.post('/login', loginController(store, secret));
  router.post('/logout', logoutController);
  router.get('/me', requireAuth(store, secret), meController);

  return router;
}
