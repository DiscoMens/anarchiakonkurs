const tokenInput = document.getElementById("admin-token");
const loadBtn = document.getElementById("btn-load");
const errorEl = document.getElementById("admin-error");
const infoEl = document.getElementById("admin-info");
const listEl = document.getElementById("entries-list");

let adminSocket = null;

function getToken() {
  return tokenInput.value.trim();
}

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.classList.remove("hidden");
}

function clearMessages() {
  errorEl.classList.add("hidden");
  infoEl.classList.add("hidden");
}

async function fetchEntries() {
  clearMessages();
  const res = await fetch("/api/admin/entries", {
    headers: { "x-admin-token": getToken() },
  });
  const data = await res.json();

  if (!res.ok) {
    showError(data.error || "Błąd autoryzacji administratora.");
    listEl.innerHTML = "";
    return;
  }

  renderEntries(data.entries);
}

function renderEntries(entries) {
  if (!entries.length) {
    listEl.innerHTML = '<p class="muted">Brak zgłoszeń.</p>';
    return;
  }

  listEl.innerHTML = "";
  for (const entry of entries) {
    const item = document.createElement("div");
    item.className = "entry-item";

    const info = document.createElement("div");
    const badgeClass =
      entry.status === "zaakceptowane" ? "badge--accepted" : "badge--pending";

    info.innerHTML = `
      <div>
        <strong>${escapeHtml(entry.participantName)}</strong>
        <span class="badge ${badgeClass}">${escapeHtml(entry.status)}</span>
      </div>
      <div class="muted" style="margin-top:4px;">
        ID: ${escapeHtml(entry.id.slice(0, 8))} | Sesja: ${escapeHtml(entry.sessionPreview)}
        ${entry.codeVerified ? " | Kod zużyty" : ""}
      </div>
    `;

    const actions = document.createElement("div");
    if (!entry.codeVerified) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent =
        entry.status === "oczekujące"
          ? "Generuj kod i zatwierdź"
          : "Wygeneruj nowy kod";
      btn.addEventListener("click", () => approveEntry(entry.id, btn));
      actions.appendChild(btn);
    }

    item.appendChild(info);
    item.appendChild(actions);
    listEl.appendChild(item);
  }
}

async function approveEntry(entryId, button) {
  clearMessages();
  button.disabled = true;

  try {
    const res = await fetch(`/api/admin/entries/${entryId}/approve`, {
      method: "POST",
      headers: { "x-admin-token": getToken() },
    });
    const data = await res.json();

    if (!res.ok) {
      showError(data.error || "Nie udało się zatwierdzić zgłoszenia.");
      return;
    }

    infoEl.textContent = `Zatwierdzono zgłoszenie ${entryId.slice(0, 8)}. Wygenerowany kod: ${data.code} (wysłano przez Socket.io).`;
    infoEl.classList.remove("hidden");
    await fetchEntries();
  } catch {
    showError("Błąd połączenia z serwerem.");
  } finally {
    button.disabled = false;
  }
}

function connectAdminSocket() {
  if (adminSocket) {
    adminSocket.disconnect();
  }
  adminSocket = io({
    auth: { adminToken: getToken() },
  });

  adminSocket.on("admin:new-entry", () => fetchEntries());
  adminSocket.on("admin:entry-updated", () => fetchEntries());
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

loadBtn.addEventListener("click", async () => {
  await fetchEntries();
  connectAdminSocket();
});

fetchEntries();
connectAdminSocket();
