const viewJoin = document.getElementById("view-join");
const viewWaiting = document.getElementById("view-waiting");
const viewAccepted = document.getElementById("view-accepted");

const nameInput = document.getElementById("participant-name");
const joinBtn = document.getElementById("btn-join");
const joinError = document.getElementById("join-error");
const waitingMeta = document.getElementById("waiting-meta");

const receivedCodeEl = document.getElementById("received-code");
const codeTtlEl = document.getElementById("code-ttl");
const verifyCodeInput = document.getElementById("verify-code-input");
const verifyBtn = document.getElementById("btn-verify");
const verifyFeedback = document.getElementById("verify-feedback");

let currentEntry = null;
let ttlInterval = null;

function showView(section) {
  viewJoin.classList.add("hidden");
  viewWaiting.classList.add("hidden");
  viewAccepted.classList.add("hidden");
  section.classList.remove("hidden");
}

function startTtlCountdown(expiresAtIso) {
  if (ttlInterval) clearInterval(ttlInterval);
  if (!expiresAtIso) return;

  const expiresMs = new Date(expiresAtIso).getTime();
  const render = () => {
    const remainingSec = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
    if (remainingSec <= 0) {
      codeTtlEl.textContent = "Kod wygasł. Poproś administratora o nowy kod.";
      clearInterval(ttlInterval);
      return;
    }
    const min = Math.floor(remainingSec / 60);
    const sec = String(remainingSec % 60).padStart(2, "0");
    codeTtlEl.textContent = `Kod ważny jeszcze przez: ${min}:${sec}`;
  };

  render();
  ttlInterval = setInterval(render, 1000);
}

function renderAcceptedState({ entryId, code, expiresAt, codeVerified }) {
  if (currentEntry) {
    currentEntry.id = entryId || currentEntry.id;
    currentEntry.status = "zaakceptowane";
  } else {
    currentEntry = { id: entryId, status: "zaakceptowane" };
  }

  if (code) {
    receivedCodeEl.textContent = code;
    verifyCodeInput.value = code;
  } else {
    receivedCodeEl.textContent = "******";
  }

  if (codeVerified) {
    codeTtlEl.textContent = "Kod został już wykorzystany i potwierdzony.";
    verifyBtn.disabled = true;
    verifyCodeInput.disabled = true;
    verifyFeedback.textContent = "Udział w konkursie został pomyślnie potwierdzony.";
    verifyFeedback.className = "success-text";
    verifyFeedback.classList.remove("hidden");
  } else if (expiresAt) {
    startTtlCountdown(expiresAt);
  }

  showView(viewAccepted);
}

function renderWaitingState(entry) {
  currentEntry = entry;
  waitingMeta.textContent = `Zgłoszenie #${entry.id.slice(0, 8)} (${entry.participantName})`;
  showView(viewWaiting);
}

async function init() {
  // 1. Najpierw pobieramy/inicjalizujemy sesję HTTP, aby ciasteczko sesji istniało przed połączeniem Socket.io
  const res = await fetch("/api/entries/me", { credentials: "same-origin" });
  const data = await res.json();

  if (data.entry) {
    if (data.entry.status === "oczekujące") {
      renderWaitingState(data.entry);
    } else if (data.entry.status === "zaakceptowane") {
      renderAcceptedState({
        entryId: data.entry.id,
        expiresAt: data.entry.codeExpiresAt,
        codeVerified: data.entry.codeVerified,
      });
    }
  }

  // 2. Połączenie Socket.io współdzielące tę samą sesję użytkownika
  const socket = io();

  socket.on("entry:accepted", (payload) => {
    renderAcceptedState({
      entryId: payload.entryId,
      code: payload.code,
      expiresAt: payload.expiresAt,
      codeVerified: false,
    });
  });
}

joinBtn.addEventListener("click", async () => {
  joinError.classList.add("hidden");
  joinBtn.disabled = true;

  try {
    const participantName = nameInput.value.trim() || "Uczestnik";
    const res = await fetch("/api/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ participantName }),
    });
    const data = await res.json();

    if (!res.ok) {
      joinError.textContent = data.error || "Nie udało się wysłać zgłoszenia.";
      joinError.classList.remove("hidden");
      return;
    }

    if (data.entry.status === "zaakceptowane") {
      renderAcceptedState({
        entryId: data.entry.id,
        expiresAt: data.entry.codeExpiresAt,
        codeVerified: data.entry.codeVerified,
      });
    } else {
      renderWaitingState(data.entry);
    }
  } catch {
    joinError.textContent = "Błąd połączenia z serwerem.";
    joinError.classList.remove("hidden");
  } finally {
    joinBtn.disabled = false;
  }
});

verifyBtn.addEventListener("click", async () => {
  if (!currentEntry?.id) return;
  verifyFeedback.classList.add("hidden");
  verifyBtn.disabled = true;

  try {
    const res = await fetch(`/api/entries/${currentEntry.id}/verify-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ code: verifyCodeInput.value.trim() }),
    });
    const data = await res.json();

    if (!res.ok) {
      verifyFeedback.textContent = data.error || "Weryfikacja nie powiodła się.";
      verifyFeedback.className = "error-text";
      verifyFeedback.classList.remove("hidden");
      verifyBtn.disabled = false;
      return;
    }

    if (ttlInterval) clearInterval(ttlInterval);
    codeTtlEl.textContent = "Kod został użyty (jednorazowy).";
    verifyCodeInput.disabled = true;
    verifyFeedback.textContent = data.message;
    verifyFeedback.className = "success-text";
    verifyFeedback.classList.remove("hidden");
  } catch {
    verifyFeedback.textContent = "Błąd sieci podczas weryfikacji kodu.";
    verifyFeedback.className = "error-text";
    verifyFeedback.classList.remove("hidden");
    verifyBtn.disabled = false;
  }
});

init();
