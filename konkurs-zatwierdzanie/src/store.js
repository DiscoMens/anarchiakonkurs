const crypto = require("crypto");
const { CODE_TTL_MS } = require("./config");

const STATUS = {
  PENDING: "oczekujące",
  ACCEPTED: "zaakceptowane",
};

/**
 * Magazyn zgłoszeń i jednorazowych kodów w pamięci procesu.
 * W środowisku produkcyjnym należy zastąpić go bazą danych / Redisem.
 */
class ContestStore {
  constructor() {
    /** @type {Map<string, object>} entryId -> Entry */
    this.entries = new Map();
    /** @type {Map<string, object>} entryId -> OneTimeCodeRecord */
    this.codes = new Map();

    // Okresowe czyszczenie wygasłych kodów (co 60 s)
    this._cleanupTimer = setInterval(() => this.purgeExpiredCodes(), 60_000);
    this._cleanupTimer.unref();
  }

  _hashCode(code, salt) {
    return crypto.createHmac("sha256", salt).update(String(code)).digest();
  }

  /**
   * Tworzy nowe zgłoszenie ze statusem "oczekujące" powiązane z sesją użytkownika.
   */
  createEntry({ sessionId, participantName }) {
    const existing = this.getLatestEntryBySession(sessionId);
    if (existing && existing.status === STATUS.PENDING) {
      return { entry: existing, created: false };
    }

    const entry = {
      id: crypto.randomUUID(),
      sessionId,
      participantName: participantName.trim(),
      status: STATUS.PENDING,
      createdAt: new Date().toISOString(),
      approvedAt: null,
      codeExpiresAt: null,
      codeVerified: false,
      verifiedAt: null,
    };

    this.entries.set(entry.id, entry);
    return { entry, created: true };
  }

  getEntry(entryId) {
    return this.entries.get(entryId) || null;
  }

  getLatestEntryBySession(sessionId) {
    let latest = null;
    for (const entry of this.entries.values()) {
      if (entry.sessionId === sessionId) {
        latest = entry;
      }
    }
    return latest;
  }

  listEntries() {
    return Array.from(this.entries.values())
      .map((entry) => {
        const codeRecord = this.codes.get(entry.id);
        return {
          ...entry,
          hasActiveCode:
            Boolean(codeRecord) &&
            !codeRecord.used &&
            Date.now() <= codeRecord.expiresAt,
          codeUsed: Boolean(codeRecord?.used),
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  /**
   * Generuje jednorazowy, 6-cyfrowy kod kryptograficznie losowy,
   * wiąże go z sesją użytkownika oraz czasem wygaśnięcia i zatwierdza zgłoszenie.
   */
  approveEntryWithCode(entryId, ttlMs = CODE_TTL_MS) {
    const entry = this.entries.get(entryId);
    if (!entry) {
      return { ok: false, status: 404, error: "Nie znaleziono zgłoszenia." };
    }
    if (entry.codeVerified) {
      return {
        ok: false,
        status: 409,
        error: "Zgłoszenie zostało już w pełni zweryfikowane jednorazowym kodem.",
      };
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString("hex");
    const codeHash = this._hashCode(code, salt);
    const expiresAt = Date.now() + ttlMs;

    this.codes.set(entry.id, {
      entryId: entry.id,
      sessionId: entry.sessionId,
      salt,
      codeHash,
      expiresAt,
      used: false,
      usedAt: null,
    });

    entry.status = STATUS.ACCEPTED;
    entry.approvedAt = entry.approvedAt || new Date().toISOString();
    entry.codeExpiresAt = new Date(expiresAt).toISOString();

    return {
      ok: true,
      entry,
      code,
      expiresAt,
    };
  }

  /**
   * Weryfikuje 6-cyfrowy kod i oznacza go jako zużyty (jednorazowość + sesja + TTL).
   */
  verifyAndConsumeCode({ entryId, sessionId, code }) {
    const entry = this.entries.get(entryId);
    if (!entry) {
      return { ok: false, status: 404, error: "Nie znaleziono zgłoszenia." };
    }
    if (entry.sessionId !== sessionId) {
      return {
        ok: false,
        status: 403,
        error: "Brak dostępu: zgłoszenie nie należy do Twojej sesji.",
      };
    }

    const normalizedCode = String(code || "").trim();
    if (!/^\d{6}$/.test(normalizedCode)) {
      return {
        ok: false,
        status: 400,
        error: "Kod musi składać się dokładnie z 6 cyfr.",
      };
    }

    const record = this.codes.get(entry.id);
    if (!record) {
      return {
        ok: false,
        status: 404,
        error: "Dla tego zgłoszenia nie wygenerowano jeszcze kodu.",
      };
    }
    if (record.sessionId !== sessionId) {
      return {
        ok: false,
        status: 403,
        error: "Kod nie jest powiązany z bieżącą sesją użytkownika.",
      };
    }
    if (record.used) {
      return {
        ok: false,
        status: 410,
        error: "Ten kod został już wykorzystany (kod jest jednorazowy).",
      };
    }
    if (Date.now() > record.expiresAt) {
      return {
        ok: false,
        status: 410,
        error: "Kod wygasł. Poproś administratora o wygenerowanie nowego kodu.",
      };
    }

    const candidateHash = this._hashCode(normalizedCode, record.salt);
    const isMatch =
      candidateHash.length === record.codeHash.length &&
      crypto.timingSafeEqual(candidateHash, record.codeHash);

    if (!isMatch) {
      return { ok: false, status: 401, error: "Nieprawidłowy 6-cyfrowy kod." };
    }

    // Natychmiastowe unieważnienie kodu po pierwszym poprawnym użyciu
    record.used = true;
    record.usedAt = new Date().toISOString();
    entry.codeVerified = true;
    entry.verifiedAt = record.usedAt;

    return {
      ok: true,
      entry,
      verifiedAt: record.usedAt,
    };
  }

  purgeExpiredCodes() {
    const now = Date.now();
    for (const [entryId, record] of this.codes.entries()) {
      if (record.used || now > record.expiresAt) {
        // Zachowujemy oznaczenie wykorzystanego kodu dla powiązanego zgłoszenia,
        // usuwamy jedynie wygasłe nieużyte rekordy po czasie retencji
        if (!record.used && now > record.expiresAt + 60_000) {
          this.codes.delete(entryId);
        }
      }
    }
  }
}

module.exports = {
  ContestStore,
  STATUS,
};
