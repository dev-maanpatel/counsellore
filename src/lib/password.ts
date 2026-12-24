import type { PasswordHash } from '@/types';

/* Stored only as a salted PBKDF2-SHA256 hash, never as typed. On the live site hash on the server
   instead (bcrypt or Argon2) and never send hashes to the browser. */
const ROUNDS = 150_000;

const toBase64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return toBase64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256));
}

/** Undefined where the browser cannot hash (crypto.subtle needs https or localhost). */
export async function hashPassword(password: string): Promise<PasswordHash | undefined> {
  if (!globalThis.crypto?.subtle) return undefined;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return {
    s: toBase64(salt),
    h: await derive(password, salt, ROUNDS),
    i: ROUNDS,
  };
}

export async function checkPassword(password: string, stored: PasswordHash): Promise<boolean> {
  if (!globalThis.crypto?.subtle) return false;
  return (await derive(password, fromBase64(stored.s), stored.i || ROUNDS)) === stored.h;
}
