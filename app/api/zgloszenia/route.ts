import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { CONTEST_END, OPERATORS } from "@/lib/config";
import { readEntries, saveEntry } from "@/lib/entries";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (Date.now() > new Date(CONTEST_END).getTime()) {
    return NextResponse.json({ error: "Zgłoszenia są już zamknięte." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane." }, { status: 400 });
  }

  const nick = String(body.nick ?? "").trim();
  const discord = String(body.discord ?? "").trim();
  const odpowiedz = String(body.odpowiedz ?? "").trim().slice(0, 300);

  if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) {
    return NextResponse.json({ error: "Podaj poprawny nick Minecraft (3–16 znaków: litery, cyfry, _)." }, { status: 400 });
  }
  if (discord.length < 2 || discord.length > 40) {
    return NextResponse.json({ error: "Podaj swój nick z Discorda." }, { status: 400 });
  }
  const operator = String(body.operator ?? "");
  if (!OPERATORS.some((o) => o.id === operator)) {
    return NextResponse.json({ error: "Wybierz swojego operatora z listy." }, { status: 400 });
  }
  const digits = String(body.telefon ?? "").replace(/\D/g, "").replace(/^48(?=\d{9}$)/, "");
  if (!/^\d{9}$/.test(digits)) {
    return NextResponse.json({ error: "Podaj poprawny numer telefonu (9 cyfr)." }, { status: 400 });
  }
  const telefon = `+48${digits}`;
  if (body.regulamin !== true) {
    return NextResponse.json({ error: "Musisz zaakceptować regulamin." }, { status: 400 });
  }

  let entries;
  try {
    entries = await readEntries();
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd połączenia z bazą danych." },
      { status: 502 },
    );
  }

  if (entries.some((e) => e.nick.toLowerCase() === nick.toLowerCase())) {
    return NextResponse.json({ error: "Ten nick jest już zapisany do konkursu." }, { status: 409 });
  }
  if (entries.some((e) => e.telefon === telefon)) {
    return NextResponse.json({ error: "Ten numer telefonu jest już użyty w innym zgłoszeniu." }, { status: 409 });
  }

  const token = randomUUID();
  const newEntry = {
    nick,
    discord,
    operator,
    telefon,
    odpowiedz,
    data: new Date().toISOString(),
    token,
    status: "pending" as const,
    step: "pending" as const,
  };

  try {
    await saveEntry(newEntry);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd zapisu do bazy danych." },
      { status: 502 },
    );
  }

  // token wraca tylko do tego gracza – jego ekran oczekiwania odpytuje nim /api/zgloszenia/status
  return NextResponse.json({ ok: true, nick, token, liczba: entries.length + 1 });
}
