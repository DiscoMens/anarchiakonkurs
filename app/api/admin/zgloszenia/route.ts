import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import {
  deleteEntry,
  findEntryByNick,
  readEntries,
  resolveEntryStep,
  saveEntry,
} from "@/lib/entries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unauthorized = () => NextResponse.json({ error: "Brak dostępu." }, { status: 401 });

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  try {
    return NextResponse.json({ entries: await readEntries() });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd połączenia z bazą danych." },
      { status: 502 },
    );
  }
}

type AdminAction =
  | "request_code_1"
  | "confirm_code_1"
  | "reject_code_1"
  | "request_code_2"
  | "confirm_code_2"
  | "reject_code_2";

// Zarządzanie dwuetapowym procesem kodów dla zgłoszenia:
// PATCH /api/admin/zgloszenia  body: { nick, action, hint?, reason?, kod? }
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return unauthorized();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe dane." }, { status: 400 });
  }

  const nick = String(body.nick ?? "").trim().toLowerCase();
  const action = body.action ? (String(body.action).trim() as AdminAction) : null;
  const hint = String(body.hint ?? "").trim().slice(0, 200);
  const reason = String(body.reason ?? "").trim().slice(0, 200);

  let entry;
  try {
    entry = await findEntryByNick(nick);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd połączenia z bazą danych." },
      { status: 502 },
    );
  }
  if (!entry) {
    return NextResponse.json({ error: "Nie ma takiego zgłoszenia." }, { status: 404 });
  }

  const currentStep = resolveEntryStep(entry);

  if (!action) {
    const kod = String(body.kod ?? "").trim();
    if (!kod) {
      return NextResponse.json({ error: "Podaj akcję lub kod." }, { status: 400 });
    }
    entry.status = "accepted";
    entry.step = "accepted";
    entry.kod = kod;
    try {
      await saveEntry(entry);
      const entries = await readEntries();
      return NextResponse.json({ ok: true, entries });
    } catch (err) {
      return NextResponse.json(
        { error: (err as Error).message || "Błąd zapisu do bazy danych." },
        { status: 502 },
      );
    }
  }

  switch (action) {
    case "request_code_1": {
      entry.status = "pending";
      entry.step = "awaiting_code_1";
      entry.kod1Hint = hint || undefined;
      entry.kod1Error = undefined;
      entry.kod1User = undefined;
      break;
    }
    case "confirm_code_1": {
      if (currentStep !== "code_1_submitted" || !entry.kod1User) {
        return NextResponse.json(
          { error: "Gracz nie wysłał jeszcze Kodu 1 do potwierdzenia." },
          { status: 409 },
        );
      }
      entry.step = "code_1_confirmed";
      entry.kod1Error = undefined;
      break;
    }
    case "reject_code_1": {
      entry.step = "awaiting_code_1";
      entry.kod1User = undefined;
      entry.kod1Error =
        reason || "Kod 1 został odrzucony przez administratora. Sprawdź go i wpisz ponownie.";
      break;
    }
    case "request_code_2": {
      if (
        currentStep !== "code_1_confirmed" &&
        currentStep !== "awaiting_code_2" &&
        currentStep !== "code_2_submitted"
      ) {
        return NextResponse.json(
          { error: "Najpierw potwierdź Kod 1, zanim wyślesz prośbę o Kod 2." },
          { status: 409 },
        );
      }
      entry.status = "pending";
      entry.step = "awaiting_code_2";
      entry.kod2Hint = hint || undefined;
      entry.kod2Error = undefined;
      entry.kod2User = undefined;
      break;
    }
    case "confirm_code_2": {
      if (currentStep !== "code_2_submitted" || !entry.kod2User) {
        return NextResponse.json(
          { error: "Gracz nie wysłał jeszcze Kodu 2 do potwierdzenia." },
          { status: 409 },
        );
      }
      entry.step = "accepted";
      entry.status = "accepted";
      entry.kod2Error = undefined;
      break;
    }
    case "reject_code_2": {
      entry.step = "awaiting_code_2";
      entry.kod2User = undefined;
      entry.kod2Error =
        reason || "Kod 2 został odrzucony przez administratora. Sprawdź go i wpisz ponownie.";
      break;
    }
    default:
      return NextResponse.json({ error: "Nieznana akcja." }, { status: 400 });
  }

  try {
    await saveEntry(entry);
    const entries = await readEntries();
    return NextResponse.json({ ok: true, entries });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd zapisu do bazy danych." },
      { status: 502 },
    );
  }
}

// Usuwa zgłoszenie po nicku: DELETE /api/admin/zgloszenia?nick=Steve
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const nick = new URL(req.url).searchParams.get("nick")?.toLowerCase() ?? "";
  try {
    const deleted = await deleteEntry(nick);
    if (!deleted) {
      return NextResponse.json({ error: "Nie ma takiego zgłoszenia." }, { status: 404 });
    }
    const entries = await readEntries();
    return NextResponse.json({ ok: true, entries });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Błąd usuwania z bazy danych." },
      { status: 502 },
    );
  }
}
