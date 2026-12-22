const test = require("node:test");
const assert = require("node:assert/strict");
const { io: ioClient } = require("socket.io-client");
const { createApp } = require("../server");

function extractSessionCookie(res) {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

test("Pełny przepływ: zgłoszenie, powiadomienie Socket.io, jednorazowość, sesja i TTL", async () => {
  const { server } = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const adminToken = "admin-tajny-klucz-123";

  let socket1;
  try {
    // 1. Inicjalizacja sesji użytkownika 1
    const initRes = await fetch(`${baseUrl}/api/entries/me`);
    assert.equal(initRes.status, 200);
    const user1Cookie = extractSessionCookie(initRes);
    assert.ok(user1Cookie.startsWith("konkurs.sid="));

    // 2. Połączenie Socket.io z ciasteczkiem sesji użytkownika 1
    socket1 = ioClient(baseUrl, {
      extraHeaders: { Cookie: user1Cookie },
      transports: ["websocket"],
    });
    await new Promise((resolve, reject) => {
      socket1.on("connect", resolve);
      socket1.on("connect_error", reject);
    });

    const acceptedPromise = new Promise((resolve) => {
      socket1.once("entry:accepted", resolve);
    });

    // 3. Zgłoszenie udziału -> status "oczekujące"
    const joinRes = await fetch(`${baseUrl}/api/entries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: user1Cookie,
      },
      body: JSON.stringify({ participantName: "Tester1" }),
    });
    assert.equal(joinRes.status, 201);
    const joinData = await joinRes.json();
    assert.equal(joinData.entry.status, "oczekujące");
    const entryId = joinData.entry.id;

    // 4. Próba akceptacji bez uprawnień administratora -> 401
    const unauthRes = await fetch(
      `${baseUrl}/api/admin/entries/${entryId}/approve`,
      { method: "POST" }
    );
    assert.equal(unauthRes.status, 401);

    // 5. Akceptacja przez administratora -> 6-cyfrowy kod + push Socket.io
    const approveRes = await fetch(
      `${baseUrl}/api/admin/entries/${entryId}/approve`,
      {
        method: "POST",
        headers: { "x-admin-token": adminToken },
      }
    );
    assert.equal(approveRes.status, 200);
    const approveData = await approveRes.json();
    assert.match(approveData.code, /^\d{6}$/);
    assert.equal(approveData.entry.status, "zaakceptowane");

    // 6. Użytkownik 1 natychmiast dostaje zdarzenie Socket.io
    const socketPayload = await acceptedPromise;
    assert.equal(socketPayload.entryId, entryId);
    assert.equal(socketPayload.status, "zaakceptowane");
    assert.equal(socketPayload.code, approveData.code);

    // 7. Inna sesja (użytkownik 2) nie może użyć kodu użytkownika 1 -> 403
    const init2Res = await fetch(`${baseUrl}/api/entries/me`);
    const user2Cookie = extractSessionCookie(init2Res);
    const hijackRes = await fetch(
      `${baseUrl}/api/entries/${entryId}/verify-code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: user2Cookie,
        },
        body: JSON.stringify({ code: approveData.code }),
      }
    );
    assert.equal(hijackRes.status, 403);

    // 8. Prawowity użytkownik weryfikuje kod -> 200
    const verifyRes = await fetch(
      `${baseUrl}/api/entries/${entryId}/verify-code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: user1Cookie,
        },
        body: JSON.stringify({ code: approveData.code }),
      }
    );
    assert.equal(verifyRes.status, 200);
    const verifyData = await verifyRes.json();
    assert.equal(verifyData.ok, true);
    assert.equal(verifyData.entry.codeVerified, true);

    // 9. Ponowne użycie tego samego kodu (jednorazowość) -> 410
    const reuseRes = await fetch(
      `${baseUrl}/api/entries/${entryId}/verify-code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: user1Cookie,
        },
        body: JSON.stringify({ code: approveData.code }),
      }
    );
    assert.equal(reuseRes.status, 410);
  } finally {
    if (socket1) socket1.disconnect();
    await new Promise((resolve) => server.close(resolve));
  }
});

test("Kod 6-cyfrowy wygasa po upływie określonego czasu (TTL)", async () => {
  const { server, store } = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const initRes = await fetch(`${baseUrl}/api/entries/me`);
    const userCookie = extractSessionCookie(initRes);

    const joinRes = await fetch(`${baseUrl}/api/entries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: userCookie,
      },
      body: JSON.stringify({ participantName: "TesterTTL" }),
    });
    const { entry } = await joinRes.json();

    // Zatwierdzenie z krótkim TTL = 40 ms
    const approved = store.approveEntryWithCode(entry.id, 40);
    assert.equal(approved.ok, true);

    await new Promise((resolve) => setTimeout(resolve, 70));

    const expiredRes = await fetch(
      `${baseUrl}/api/entries/${entry.id}/verify-code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: userCookie,
        },
        body: JSON.stringify({ code: approved.code }),
      }
    );
    assert.equal(expiredRes.status, 410);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
