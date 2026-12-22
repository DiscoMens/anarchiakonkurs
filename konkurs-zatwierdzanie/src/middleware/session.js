const session = require("express-session");
const { SESSION_SECRET, IS_PROD } = require("./config");

const sessionMiddleware = session({
  name: "konkurs.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    maxAge: 24 * 60 * 60 * 1000, // 24h
  },
});

module.exports = sessionMiddleware;
