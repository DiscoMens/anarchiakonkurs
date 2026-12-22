import type { Entry } from "./entryTypes";

export { resolveEntryStep } from "./entryTypes";
export type { Entry, EntryStatus, EntryStep } from "./entryTypes";

// Baza danych Sev7n (database.sev7nsolutions.eu) — zgłoszenia konkursowe.
// Łączymy się przez proste HTTPS API komend pod /v1 (Bearer token).
//   SEV7N_DB_URL   — adres API, np. https://database.sev7nsolutions.eu/v1
//   SEV7N_DB_TOKEN — token z panelu bazy (zaczyna się od s7p_)
const DEFAULT_BASE_URL = "https://database.sev7nsolutions.eu/v1";

// Klucze w bazie (baza jest tylko tego konkursu, więc bez dodatkowych prefiksów konta)
const ENTRY_PREFIX = "zgloszenie:";
const TOKEN_PREFIX = "token:";

function getDbConfig() {
  const baseUrl = (process.env.SEV7N_DB_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const token = process.env.SEV7N_DB_TOKEN?.trim();
  if (!token) {
    throw new Error(
      "Brak konfiguracji bazy danych — ustaw SEV7N_DB_TOKEN w pliku .env.local.",
    );
  }
  return { baseUrl, token };
}

function nickId(nick: string): string {
  return nick.trim().toLowerCase();
}

function entryKey(nick: string): string {
  return `${ENTRY_PREFIX}${nickId(nick)}`;
}

function tokenKey(token: string): string {
  return `${TOKEN_PREFIX}${token.trim()}`;
}

type CmdResponse = { result?: unknown; error?: string };

/** Wysyła jedną komendę do bazy, np. ["GET","klucz"], i zwraca jej wynik. */
async function cmd<T = unknown>(command: unknown[]): Promise<T> {
  const { baseUrl, token } = getDbConfig();
  const res = await fetch(baseUrl, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });

  const json = (await res.json().catch(() => ({}))) as CmdResponse;
  if (!res.ok || json.error) {
    throw new Error(json.error || `Błąd bazy danych (${res.status})`);
  }
  return json.result as T;
}

/** Wysyła kilka komend jednym żądaniem (pipeline). Zwraca wyniki po kolei. */
async function pipeline(commands: unknown[][]): Promise<unknown[]> {
  if (commands.length === 0) return [];
  const { baseUrl, token } = getDbConfig();
  const res = await fetch(`${baseUrl}/pipeline`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
  });

  const json = (await res.json().catch(() => [])) as CmdResponse[];
  if (!res.ok || !Array.isArray(json)) {
    const err = (json as unknown as CmdResponse)?.error;
    throw new Error(err || `Błąd bazy danych (${res.status})`);
  }
  const failed = json.find((r) => r && r.error);
  if (failed?.error) throw new Error(failed.error);
  return json.map((r) => r?.result);
}

function parseEntry(raw: unknown): Entry | null {
  if (typeof raw !== "string" || raw.length === 0) return null;
  try {
    return JSON.parse(raw) as Entry;
  } catch {
    return null;
  }
}

/** Pobiera wszystkie zgłoszenia z bazy. */
export async function readEntries(): Promise<Entry[]> {
  const keys = await cmd<string[]>(["KEYS", `${ENTRY_PREFIX}*`]);
  if (!Array.isArray(keys) || keys.length === 0) return [];

  const values = await cmd<unknown[]>(["MGET", ...keys]);
  const list = Array.isArray(values) ? values : [];
  const entries: Entry[] = [];
  for (const value of list) {
    const entry = parseEntry(value);
    if (entry) entries.push(entry);
  }
  return entries;
}

/** Wyszukuje pojedyncze zgłoszenie po nicku (bez rozróżniania wielkości liter). */
export async function findEntryByNick(nick: string): Promise<Entry | null> {
  const id = nickId(nick);
  if (!id) return null;
  const value = await cmd<unknown>(["GET", `${ENTRY_PREFIX}${id}`]);
  return parseEntry(value);
}

/** Wyszukuje pojedyncze zgłoszenie po tokenie gracza (przez indeks token: → nick). */
export async function findEntryByToken(token: string): Promise<Entry | null> {
  const cleanToken = token.trim();
  if (!cleanToken) return null;

  const nick = await cmd<unknown>(["GET", tokenKey(cleanToken)]);
  if (typeof nick === "string" && nick) {
    const entry = await findEntryByNick(nick);
    if (entry && entry.token === cleanToken) return entry;
  }

  // Zapas: starsze wpisy bez indeksu tokenu — przeszukaj wszystkie.
  const entries = await readEntries();
  return entries.find((e) => e.token === cleanToken) ?? null;
}

/** Zapisuje lub nadpisuje pojedyncze zgłoszenie (plus indeks tokenu). */
export async function saveEntry(entry: Entry): Promise<void> {
  const commands: unknown[][] = [["SET", entryKey(entry.nick), JSON.stringify(entry)]];
  if (entry.token) {
    commands.push(["SET", tokenKey(entry.token), nickId(entry.nick)]);
  }
  await pipeline(commands);
}

/** Usuwa zgłoszenie po nicku. Zwraca `false`, jeśli wpis nie istniał. */
export async function deleteEntry(nick: string): Promise<boolean> {
  const existing = await findEntryByNick(nick);
  if (!existing) return false;

  const commands: unknown[][] = [["DEL", entryKey(nick)]];
  if (existing.token) {
    commands.push(["DEL", tokenKey(existing.token)]);
  }
  await pipeline(commands);
  return true;
}
