import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminConfigured, checkPassword, sessionToken } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return NextResponse.json(
      { error: "Panel nie jest skonfigurowany – ustaw ADMIN_PASSWORD (min. 8 znaków) w pliku .env.local." },
      { status: 503 },
    );
  }
  let password = "";
  try {
    password = String((await req.json()).password ?? "");
  } catch {}

  if (!checkPassword(password)) {
    await new Promise((r) => setTimeout(r, 600)); // spowalnia zgadywanie hasła
    return NextResponse.json({ error: "Złe hasło." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, sessionToken(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}
