const express = require("express");
const { requireAdmin } = require("../middleware/adminAuth");

module.exports = function createAdminRouter(store, io) {
  const router = express.Router();

  router.use(requireAdmin);

  // Lista wszystkich zgłoszeń dla panelu administratora
  router.get("/entries", (req, res) => {
    const entries = store.listEntries().map((entry) => ({
      id: entry.id,
      participantName: entry.participantName,
      sessionPreview: `${entry.sessionId.slice(0, 8)}...`,
      status: entry.status,
      createdAt: entry.createdAt,
      approvedAt: entry.approvedAt,
      codeExpiresAt: entry.codeExpiresAt,
      hasActiveCode: entry.hasActiveCode,
      codeUsed: entry.codeUsed,
      codeVerified: entry.codeVerified,
      verifiedAt: entry.verifiedAt,
    }));

    res.json({ entries });
  });

  // Generuje jednorazowy 6-cyfrowy kod, przypisuje go do zgłoszenia i zatwierdza je
  router.post("/entries/:id/approve", (req, res) => {
    const result = store.approveEntryWithCode(req.params.id);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }

    const { entry, code, expiresAt } = result;

    // Natychmiastowe powiadomienie wyłącznie sesji powiązanej ze zgłoszeniem
    io.to(`session:${entry.sessionId}`).emit("entry:accepted", {
      entryId: entry.id,
      status: entry.status,
      message: "Zgłoszenie zaakceptowane",
      code,
      expiresAt: new Date(expiresAt).toISOString(),
      approvedAt: entry.approvedAt,
    });

    io.to("admin").emit("admin:entry-updated", {
      id: entry.id,
      status: entry.status,
      approvedAt: entry.approvedAt,
      codeExpiresAt: entry.codeExpiresAt,
    });

    return res.json({
      ok: true,
      entry: {
        id: entry.id,
        participantName: entry.participantName,
        status: entry.status,
        approvedAt: entry.approvedAt,
        codeExpiresAt: entry.codeExpiresAt,
      },
      code,
      expiresAt: new Date(expiresAt).toISOString(),
    });
  });

  return router;
};
