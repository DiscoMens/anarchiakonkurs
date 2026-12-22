const crypto = require("crypto");
const { ADMIN_TOKEN } = require("../config");

function isValidAdminToken(candidate) {
  if (typeof candidate !== "string" || !candidate) {
    return false;
  }
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(ADMIN_TOKEN, "utf8");
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

function requireAdmin(req, res, next) {
  const headerToken = req.get("x-admin-token");
  const authHeader = req.get("authorization");
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

  const token = headerToken || bearerToken;
  if (!isValidAdminToken(token)) {
    return res.status(401).json({
      error: "Brak uprawnień administratora. Podaj poprawny nagłówek x-admin-token.",
    });
  }

  return next();
}

module.exports = {
  isValidAdminToken,
  requireAdmin,
};
