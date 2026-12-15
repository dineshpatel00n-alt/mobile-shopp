// Lightweight salted SHA-256 password hashing using Web Crypto.
// Salt is fixed app-wide (acceptable for this offline shop app; not exposed beyond anon key scope).
const APP_SALT = 'repairpay-v1';

export async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password + APP_SALT);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
