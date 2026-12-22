import { NextResponse } from "next/server";
import { findEntryByToken, resolveEntryStep } from "@/lib/entries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Ekran oczekiwania gracza odpytuje ten adres swoim tokenem.
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  if (!token) {
    return NextResponse.json({ error: "Brak tokenu." }, { status: 400 });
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

  const step = resolveEntryStep(entry);
  return NextResponse.json({
    nick: entry.nick,
    status: entry.status ?? "pending",
    step,
    kod1Hint: entry.kod1Hint ?? "",
    kod1User: entry.kod1User ?? "",
    kod1Error: entry.kod1Error ?? "",
    kod2Hint: entry.kod2Hint ?? "",
    kod2User: entry.kod2User ?? "",
    kod2Error: entry.kod2Error ?? "",
    kod: step === "accepted" ? (entry.kod ?? "") : "",
  });
}
