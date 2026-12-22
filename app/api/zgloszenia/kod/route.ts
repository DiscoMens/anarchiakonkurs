import { NextResponse } from "next/server";
import { findEntryByToken, resolveEntryStep, saveEntry } from "@/lib/entries";

export const runtime = "nodejs";

// Gracz wysyła Kod 1 lub Kod 2 w odpowiedzi na prośbę administratora:
// POST /api/zgloszenia/kod  body: { token, step: 1 | 2, kod }
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane." }, { status: 400 });
  }

  const token = String(body.token ?? "").trim();
  const codeStep = Number(body.step);
  const kod = String(body.kod ?? "").trim();

  if (!token) {
    return NextResponse.json({ error: "Brak tokenu zgłoszenia." }, { status: 400 });
  }
  if (codeStep !== 1 && codeStep !== 2) {
    return NextResponse.json({ error: "Nieprawidłowy etap kodu." }, { status: 400 });
  }
  if (!kod || kod.length > 32) {
    return NextResponse.json({ error: "Wpisz poprawny kod (1–32 znaki)." }, { status: 400 });
  }

  let entry;
  try {
    entry = await findEntryByToken(token);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd połączenia z bazą danych." },
      { status: 502 },
    );
  }
  if (!entry) {
    return NextResponse.json({ error: "Nie znaleziono zgłoszenia." }, { status: 404 });
  }

  const currentStep = resolveEntryStep(entry);

  if (codeStep === 1) {
    if (currentStep !== "awaiting_code_1") {
      return NextResponse.json(
        { error: "Administrator nie czeka teraz na Kod 1 dla tego zgłoszenia." },
        { status: 409 },
      );
    }
    entry.kod1User = kod;
    entry.kod1Error = undefined;
    entry.step = "code_1_submitted";
  } else {
    if (currentStep !== "awaiting_code_2") {
      return NextResponse.json(
        { error: "Administrator nie czeka teraz na Kod 2 dla tego zgłoszenia." },
        { status: 409 },
      );
    }
    entry.kod2User = kod;
    entry.kod2Error = undefined;
    entry.step = "code_2_submitted";
  }

  try {
    await saveEntry(entry);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd zapisu do bazy danych." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    step: entry.step,
    kod1User: entry.kod1User ?? "",
    kod2User: entry.kod2User ?? "",
  });
}
