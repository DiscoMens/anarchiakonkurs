import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

// Hasło do panelu /admin ustawiasz w pliku .env.local:  ADMIN_PASSWORD=twoje-haslo
export const ADMIN_COOKIE = "anarchia_admin";

function secret() {
  return process.env.ADMIN_PASSWORD || "";
}

export function adminConfigured() {
  return secret().length >= 8;
}

// Token sesji = HMAC z hasła – zmiana hasła automatycznie wylogowuje wszystkich.
export function sessionToken() {
  return createHmac("sha256", secret()).update("anarchia-admin-session").digest("hex");
}

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function checkPassword(password: string) {
  return adminConfigured() && safeEqual(password, secret());
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value ?? "";
  return safeEqual(token, sessionToken());
}
