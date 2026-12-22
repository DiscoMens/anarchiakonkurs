const crypto = require("crypto");

module.exports = {
  PORT: Number(process.env.PORT) || 3001,
  SESSION_SECRET:
    process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
  ADMIN_TOKEN: process.env.ADMIN_TOKEN || "admin-tajny-klucz-123",
  // Czas ważności 6-cyfrowego kodu (domyślnie 5 minut)
  CODE_TTL_MS: Number(process.env.CODE_TTL_MS) || 5 * 60 * 1000,
  IS_PROD: process.env.NODE_ENV === "production",
};
