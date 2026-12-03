import type { AuthUser } from '@aimc/shared';
import bcrypt from 'bcrypt';
import { QueryFailedError, type DataSource } from 'typeorm';
import { User, UserStatus } from '../entities/User.js';

const BCRYPT_COST = 12;
const UNIQUE_VIOLATION = '23505';

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export interface RegistrationInput {
  email: string;
  username: string;
  password: string;
}

export interface AuthStore {
  /** Returns null when the e-mail or the username is already used. */
  register(input: RegistrationInput): Promise<AuthUser | null>;
  authenticate(
    email: string,
    password: string,
  ): Promise<AuthUser | 'invalid' | 'blocked'>;
  /** Returns null when the account no longer exists or is blocked. */
  findActiveUser(id: number): Promise<AuthUser | null>;
}

function toAuthUser({ id, email, username, role }: User): AuthUser {
  return { id, email, username, role };
}

export class TypeOrmAuthStore implements AuthStore {
  constructor(private readonly db: DataSource) {}

  private get users() {
    return this.db.getRepository(User);
  }

  async register({
    email,
    username,
    password,
  }: RegistrationInput): Promise<AuthUser | null> {
    if (await this.users.existsBy([{ email }, { username }])) {
      return null;
    }

    const passwordHash = await hashPassword(password);
    try {
      const user = await this.users.save(
        this.users.create({
          email,
          username,
          passwordHash,
          privacyAcceptedAt: new Date(),
        }),
      );
      return toAuthUser(user);
    } catch (error) {
      // Two simultaneous registrations can both pass the check above.
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
      ) {
        return null;
      }
      throw error;
    }
  }

  async authenticate(
    email: string,
    password: string,
  ): Promise<AuthUser | 'invalid' | 'blocked'> {
    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return 'invalid';
    }
    return user.status === UserStatus.BLOCKED ? 'blocked' : toAuthUser(user);
  }

  async findActiveUser(id: number): Promise<AuthUser | null> {
    const user = await this.users.findOneBy({ id, status: UserStatus.ACTIVE });
    return user ? toAuthUser(user) : null;
  }
}
