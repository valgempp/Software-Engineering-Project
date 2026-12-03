import type { DataSource } from 'typeorm';
import { hashPassword } from '../../auth/auth-store.js';
import { User, UserRole, UserStatus } from '../../entities/User.js';

/** Creates the admin account, or promotes and unblocks it when the e-mail is already registered. */
export async function seedAdmin(
  db: DataSource,
  email: string,
  password: string,
): Promise<void> {
  const users = db.getRepository(User);
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await users.findOneBy({ email: normalizedEmail });
  if (existing) {
    await users.update(existing.id, {
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    });
    return;
  }

  await users.save(
    users.create({
      email: normalizedEmail,
      username: 'admin',
      passwordHash: await hashPassword(password),
      role: UserRole.ADMIN,
      privacyAcceptedAt: new Date(),
    }),
  );
}
