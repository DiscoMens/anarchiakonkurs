export type EntryStatus = "pending" | "accepted";

export type EntryStep =
  | "pending"
  | "awaiting_code_1"
  | "code_1_submitted"
  | "code_1_confirmed"
  | "awaiting_code_2"
  | "code_2_submitted"
  | "accepted";

export type Entry = {
  nick: string;
  discord: string;
  operator: string;
  telefon: string;
  odpowiedz: string;
  data: string;
  // Przepływ dwuetapowej weryfikacji (Kod 1 i Kod 2)
  token?: string;
  status?: EntryStatus;
  step?: EntryStep;
  kod1Hint?: string;
  kod1User?: string;
  kod1Error?: string;
  kod2Hint?: string;
  kod2User?: string;
  kod2Error?: string;
  kod?: string;
};

export function resolveEntryStep(entry: Entry): EntryStep {
  if (entry.step) return entry.step;
  if (entry.status === "accepted") return "accepted";
  return "pending";
}
