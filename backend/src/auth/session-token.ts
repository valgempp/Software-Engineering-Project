import { jwtVerify, SignJWT } from 'jose';

export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_SECRET_LENGTH = 32;
const encoder = new TextEncoder();

export function readJwtSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.JWT_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set to at least ${String(MIN_SECRET_LENGTH)} characters`,
    );
  }
  return secret;
}

export function signSessionToken(
  userId: number,
  secret: string,
): Promise<string> {
  return new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(Math.floor((Date.now() + SESSION_DURATION_MS) / 1000))
    .sign(encoder.encode(secret));
}

/** Returns the user id, or null for a forged, malformed or expired token. */
export async function readSessionToken(
  token: string,
  secret: string,
): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, encoder.encode(secret), {
      algorithms: ['HS256'],
    });
    const id = Number(payload.sub);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}
