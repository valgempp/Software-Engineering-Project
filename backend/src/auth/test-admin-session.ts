import type { AuthUser } from '@aimc/shared';
import type { AuthStore } from './auth-store.js';
import { signSessionToken } from './session-token.js';

// Test helper: lets feature tests call the guarded write routes as an admin.
const admin: AuthUser = {
  id: 1,
  email: 'admin@example.com',
  username: 'admin',
  role: 'ADMIN',
};
const secret = 'test-admin-secret-with-32-characters';
const store: AuthStore = {
  register: () => Promise.resolve(null),
  authenticate: () => Promise.resolve('invalid'),
  findActiveUser: (id) => Promise.resolve(id === admin.id ? admin : null),
};

export const adminAuth = { store, secret };
export const adminCookie = `aimc_session=${await signSessionToken(admin.id, secret)}`;
