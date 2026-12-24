import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getServerClient } from './supabase';
import type { UserRow } from './types';

export const SESSION_COOKIE = 'sfraa_session';
const SESSION_DAYS = 30;

// Password hashing with scrypt (Node built-in, no extra dependency).
// Stored format: "scrypt$<salt-hex>$<hash-hex>".
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [, salt, hash] = stored.split('$');
    if (!salt || !hash) return false;
    const derived = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function newSessionToken(): string {
  return randomBytes(32).toString('hex');
}

// Sessions are stored as SHA-256 hashes so a database leak does not leak
// usable session tokens. Legacy plaintext rows (created before this change)
// are still accepted on lookup until they expire or are logged out.
export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string): Promise<string> {
  const db = getServerClient();
  const token = newSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await db
    .from('sessions')
    .insert({ user_id: userId, token: hashSessionToken(token), expires_at: expiresAt });
  if (error) throw new Error(error.message);
  return token;
}

export function setSessionCookie(token: string): void {
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(): void {
  cookies().set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<UserRow | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = getServerClient();
  const { data: session } = await db
    .from('sessions')
    .select('user_id, expires_at')
    .in('token', [hashSessionToken(token), token])
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();
  if (!session) return null;
  const { data: user } = await db.from('users').select('*').eq('id', session.user_id).maybeSingle();
  return (user as UserRow | null) ?? null;
}

export async function requireUser(): Promise<UserRow> {
  const user = await getSessionUser();
  if (!user) throw new Error('UNAUTHENTICATED');
  return user;
}

export function publicUser(u: UserRow): Record<string, unknown> {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    bio: u.bio,
    nationality: u.nationality,
    city: u.city,
    website: u.website,
    role: u.role,
    is_admin: u.is_admin,
    is_verified: u.is_verified,
    avatar_url: u.avatar_url,
    cover_url: u.cover_url,
    consult_price_cents: u.consult_price_cents,
    referral_code: u.referral_code,
    points: u.points,
    created_at: u.created_at,
  };
}
