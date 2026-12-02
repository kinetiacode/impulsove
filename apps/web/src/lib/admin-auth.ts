import 'server-only';
import { cookies } from 'next/headers';

/**
 * Acceso al panel interno: una contraseña (secreto `ADMIN_PASSWORD` del servidor) y una cookie
 * firmada con ella. Sin la variable, o si es corta, el panel queda cerrado. Cambiar la contraseña
 * cierra todas las sesiones.
 */
const COOKIE = 'iv_admin';
const SESSION_SECONDS = 12 * 60 * 60;
export const MIN_PASSWORD = 12;

export function adminPassword(): string | null {
  const p = process.env.ADMIN_PASSWORD;
  return p && p.length >= MIN_PASSWORD ? p : null;
}

async function sign(value: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(value));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Comparación de tiempo constante (sobre firmas de igual longitud). */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function passwordMatches(input: string): Promise<boolean> {
  const secret = adminPassword();
  if (!secret) return false;
  return same(await sign('login', input || ' '), await sign('login', secret));
}

export async function startSession(): Promise<void> {
  const secret = adminPassword();
  if (!secret) return;
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  (await cookies()).set(COOKIE, `${expires}.${await sign(expires, secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/admin',
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).set(COOKIE, '', { path: '/admin', maxAge: 0 });
}

export async function isAdmin(): Promise<boolean> {
  const secret = adminPassword();
  if (!secret) return false;
  const [expires, mac] = ((await cookies()).get(COOKIE)?.value ?? '').split('.');
  if (!expires || !mac || Number(expires) < Date.now() / 1000) return false;
  return same(mac, await sign(expires, secret));
}
