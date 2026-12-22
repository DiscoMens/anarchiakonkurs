const express = require("express");

function sanitizeEntryForUser(entry) {
  return {
    id: entry.id,
    participantName: entry.participantName,
    status: entry.status,
    createdAt: entry.createdAt,
    approvedAt: entry.approvedAt,
    codeExpiresAt: entry.codeExpiresAt,
    codeVerified: entry.codeVerified,
    verifiedAt: entry.verifiedAt,
  };
}

module.exports = function createEntriesRouter(store, io) {
  const router = express.Router();

  // Inicjalizuje sesję i zwraca aktualne zgłoszenie przypisane do sesji użytkownika
  router.get("/me", (req, res, next) => {
    req.session.initialized = true;
    req.session.save((err) => {
      if (err) return next(err);
      const entry = store.getLatestEntryBySession(req.session.id);
      return res.json({
        entry: entry ? sanitizeEntryForUser(entry) : null,
      });
    });
  });

  // Tworzy zgłoszenie udziału ze statusem "oczekujące"
  router.post("/", (req, res, next) => {
    const rawName = req.body?.participantName ?? "Uczestnik";
    const participantName = String(rawName).trim();

    if (participantName.length < 2 || participantName.length > 50) {
      return res.status(400).json({
        error: "Nazwa uczestnika musi mieć od 2 do 50 znaków.",
      });
    }

    req.session.initialized = true;
    req.session.save((err) => {
      if (err) return next(err);

      const { entry, created } = store.createEntry({
        sessionId: req.session.id,
        participantName,
      });

      if (created) {
        io.to("admin").emit("admin:new-entry", sanitizeEntryForUser(entry));
      }

      return res.status(created ? 201 : 200).json({
        ok: true,
        created,
        entry: sanitizeEntryForUser(entry),
      });
    });
  });

  // Weryfikuje jednorazowy, przypisany do sesji i ograniczony czasowo kod 6-cyfrowy
  router.post("/:id/verify-code", (req, res) => {
    const result = store.verifyAndConsumeCode({
      entryId: req.params.id,
      sessionId: req.session.id,
      code: req.body?.code,
    });

    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    io.to("admin").emit("admin:entry-updated", {
      id: result.entry.id,
      codeVerified: true,
      verifiedAt: result.verifiedAt,
    });

    return res.json({
      ok: true,
      message: "Kod zweryfikowany pomyślnie. Uczestnictwo zostało potwierdzone.",
      entry: sanitizeEntryForUser(result.entry),
    });
  });

  return router;
};
