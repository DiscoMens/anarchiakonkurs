"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { resolveEntryStep, type Entry, type EntryStep } from "@/lib/entryTypes";
import { LINKS, OPERATORS } from "@/lib/config";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Warsaw" });

const fmtPhone = (p: string) => p.replace(/^\+48(\d{3})(\d{3})(\d{3})$/, "+48 $1 $2 $3");

const opName = (id: string) => OPERATORS.find((o) => o.id === id)?.name ?? id;

const STEP_LABEL: Record<EntryStep, string> = {
  pending: "Oczekuje",
  awaiting_code_1: "Czeka na Kod 1",
  code_1_submitted: "Kod 1 do potwierdzenia",
  code_1_confirmed: "Kod 1 OK",
  awaiting_code_2: "Czeka na Kod 2",
  code_2_submitted: "Kod 2 do potwierdzenia",
  accepted: "Zaakceptowane",
};

function toCsv(rows: Entry[]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const head = ["Nick", "Discord", "Operator", "Telefon", "Odpowiedź", "Status", "Kod 1", "Kod 2", "Data"];
  const lines = rows.map((e) =>
    [
      e.nick,
      e.discord,
      opName(e.operator),
      e.telefon,
      e.odpowiedz,
      STEP_LABEL[resolveEntryStep(e)],
      e.kod1User ?? "",
      e.kod2User ?? e.kod ?? "",
      fmtDate(e.data),
    ]
      .map(esc)
      .join(";"),
  );
  return "﻿" + [head.join(";"), ...lines].join("\r\n"); // BOM + średniki = poprawnie otwiera się w polskim Excelu
}

type ModalState = { entry: Entry; codeStep: 1 | 2 } | null;

const DEFAULT_HINT: Record<1 | 2, string> = {
  1: "Wpisz Kod 1, który otrzymałeś, i wyślij go do potwierdzenia przez administratora.",
  2: "Wpisz Kod 2, który otrzymałeś, aby zakończyć weryfikację zgłoszenia.",
};

export default function AdminPanel({ initialEntries }: { initialEntries: Entry[] }) {
  const router = useRouter();
  const [entries, setEntries] = useState(initialEntries);
  const [query, setQuery] = useState("");
  const [operator, setOperator] = useState("");
  const [sortNewest, setSortNewest] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [hintDraft, setHintDraft] = useState("");
  const [modalError, setModalError] = useState("");
  const [sending, setSending] = useState(false);
  const [busyNick, setBusyNick] = useState<string | null>(null);

  useEffect(() => {
    if (!modal) return;
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === "Escape" && !sending) closeModal();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modal, sending]);

  // Automatyczne odświeżanie co 3 s, aby kody wpisane przez graczy pojawiały się na żywo
  useEffect(() => {
    let active = true;
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/admin/zgloszenia", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (active && Array.isArray(json.entries)) setEntries(json.entries);
      } catch {
        /* ignoruj chwilowy błąd sieci w tle */
      }
    }, 3000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = entries.filter(
      (e) =>
        (!operator || e.operator === operator) &&
        (!q || [e.nick, e.discord, e.telefon, e.odpowiedz].some((v) => v.toLowerCase().includes(q))),
    );
    return list.sort((a, b) => (sortNewest ? b.data.localeCompare(a.data) : a.data.localeCompare(b.data)));
  }, [entries, query, operator, sortNewest]);

  const today = new Date().toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" });
  const todayCount = entries.filter(
    (e) => new Date(e.data).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" }) === today,
  ).length;

  async function api(input: string, init?: RequestInit) {
    setError("");
    const res = await fetch(input, init);
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) {
      router.refresh();
      throw new Error("Sesja wygasła – zaloguj się ponownie.");
    }
    if (!res.ok) throw new Error(json.error || "Coś poszło nie tak.");
    return json;
  }

  async function refresh() {
    setRefreshing(true);
    try {
      setEntries((await api("/api/admin/zgloszenia", { cache: "no-store" })).entries);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRefreshing(false);
    }
  }

  async function remove(nick: string) {
    if (!confirm(`Usunąć zgłoszenie gracza ${nick}? Tego nie da się cofnąć.`)) return;
    try {
      setEntries((await api(`/api/admin/zgloszenia?nick=${encodeURIComponent(nick)}`, { method: "DELETE" })).entries);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function openCodeModal(entry: Entry, codeStep: 1 | 2) {
    setError("");
    setModalError("");
    setModal({ entry, codeStep });
    setHintDraft(
      (codeStep === 1 ? entry.kod1Hint : entry.kod2Hint) || DEFAULT_HINT[codeStep],
    );
  }

  function closeModal() {
    setModal(null);
    setHintDraft("");
    setModalError("");
  }

  async function sendCodeRequest(entry: Entry, codeStep: 1 | 2, hint: string) {
    setModalError("");
    setSending(true);
    try {
      const res = await api("/api/admin/zgloszenia", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nick: entry.nick,
          action: codeStep === 1 ? "request_code_1" : "request_code_2",
          hint: hint.trim(),
        }),
      });
      setEntries(res.entries);
      closeModal();
    } catch (err) {
      setModalError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function runStepAction(
    nick: string,
    action: "confirm_code_1" | "reject_code_1" | "confirm_code_2" | "reject_code_2",
  ) {
    setBusyNick(nick);
    try {
      const res = await api("/api/admin/zgloszenia", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nick, action }),
      });
      setEntries(res.entries);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyNick(null);
    }
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.refresh();
  }

  function exportCsv() {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `zgloszenia-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="admin">
      <div className="admin__top">
        <div>
          <p className="admin__kicker">★ PANEL ADMINISTRATORA ★</p>
          <h1 className="admin__title">Zgłoszenia do konkursu</h1>
        </div>
        <div className="admin__actions">
          <a className="btn btn--discord btn--noarrow" href={LINKS.discord} target="_blank" rel="noreferrer">
            Discord Anarchii
          </a>
          <button className="btn btn--noarrow" onClick={logout}>Wyloguj</button>
        </div>
      </div>

      <div className="admin__stats">
        <div className="admin-stat">
          <span className="admin-stat__value">{entries.length}</span>
          <span className="admin-stat__label">Wszystkie zgłoszenia</span>
        </div>
        <div className="admin-stat">
          <span className="admin-stat__value">{todayCount}</span>
          <span className="admin-stat__label">Dzisiaj</span>
        </div>
        {OPERATORS.map((o) => (
          <div className="admin-stat" key={o.id}>
            <span className="admin-stat__value" style={{ color: o.color }}>
              {entries.filter((e) => e.operator === o.id).length}
            </span>
            <span className="admin-stat__label">{o.name}</span>
          </div>
        ))}
      </div>

      <div className="admin__toolbar">
        <div className="field admin__search">
          <input
            type="search"
            placeholder="Szukaj: nick, Discord, telefon, odpowiedź…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Szukaj"
          />
        </div>
        <div className="field">
          <select value={operator} onChange={(e) => setOperator(e.target.value)} aria-label="Operator">
            <option value="">Wszyscy operatorzy</option>
            {OPERATORS.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
        <button className="btn btn--noarrow" onClick={() => setSortNewest((s) => !s)}>
          {sortNewest ? "Najnowsze ↓" : "Najstarsze ↑"}
        </button>
        <button className="btn btn--noarrow" onClick={refresh} disabled={refreshing}>
          {refreshing ? "Odświeżanie…" : "Odśwież"}
        </button>
        <button className="btn btn--red btn--noarrow" onClick={exportCsv} disabled={!filtered.length}>
          Eksport CSV
        </button>
      </div>

      {error && <div className="alert alert--err">{error}</div>}

      <div className="admin__table-wrap">
        <table className="admin__table">
          <thead>
            <tr>
              <th>#</th>
              <th>Nick MC</th>
              <th>Discord</th>
              <th>Operator</th>
              <th>Telefon</th>
              <th>Odpowiedź</th>
              <th>Status / Kod</th>
              <th>Data zgłoszenia</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.map((e, i) => {
              const op = OPERATORS.find((o) => o.id === e.operator);
              const step = resolveEntryStep(e);
              const isBusy = busyNick === e.nick;
              const canSendCode1 = step !== "accepted";
              const canSendCode2 =
                step === "code_1_confirmed" || step === "awaiting_code_2" || step === "code_2_submitted";

              return (
                <tr key={e.nick}>
                  <td className="admin__num">{i + 1}</td>
                  <td><b>{e.nick}</b></td>
                  <td>{e.discord}</td>
                  <td>
                    <span className="admin__op" style={{ background: op?.color ?? "#888" }}>{opName(e.operator)}</span>
                  </td>
                  <td className="admin__nowrap"><a href={`tel:${e.telefon}`}>{fmtPhone(e.telefon)}</a></td>
                  <td className="admin__answer">{e.odpowiedz || <span className="admin__muted">—</span>}</td>
                  <td className="admin__status-cell">
                    <div className="admin__flow">
                      <div className="admin__flow-top">
                        <span
                          className={`admin__badge ${
                            step === "accepted" || step === "code_1_confirmed"
                              ? "admin__badge--ok"
                              : "admin__badge--wait"
                          }`}
                        >
                          {STEP_LABEL[step]}
                        </span>

                        {step !== "accepted" && (
                          <div className="admin__flow-btns">
                            <button
                              type="button"
                              className={`admin__mini-btn ${
                                step === "pending" ? "admin__mini-btn--primary" : ""
                              }`}
                              onClick={() => openCodeModal(e, 1)}
                              disabled={!canSendCode1 || isBusy}
                            >
                              Wyślij Kod 1
                            </button>
                            <button
                              type="button"
                              className={`admin__mini-btn ${
                                step === "code_1_confirmed" ? "admin__mini-btn--primary" : ""
                              }`}
                              onClick={() => openCodeModal(e, 2)}
                              disabled={!canSendCode2 || isBusy}
                              title={
                                canSendCode2
                                  ? "Wyślij prośbę o Kod 2 na ekran gracza"
                                  : "Najpierw wyślij i potwierdź Kod 1"
                              }
                            >
                              Wyślij Kod 2
                            </button>
                          </div>
                        )}
                      </div>

                      {step === "code_1_submitted" && e.kod1User && (
                        <div className="admin__confirm-row">
                          <span className="admin__submitted-code">
                            Kod 1: <code>{e.kod1User}</code>
                          </span>
                          <button
                            type="button"
                            className="admin__mini-btn admin__mini-btn--green"
                            disabled={isBusy}
                            onClick={() => runStepAction(e.nick, "confirm_code_1")}
                          >
                            {isBusy ? "…" : "Potwierdź Kod 1"}
                          </button>
                          <button
                            type="button"
                            className="admin__mini-btn"
                            disabled={isBusy}
                            onClick={() => runStepAction(e.nick, "reject_code_1")}
                            title="Odrzuć i poproś o ponowne wpisanie"
                          >
                            Odrzuć
                          </button>
                        </div>
                      )}

                      {step === "code_2_submitted" && e.kod2User && (
                        <div className="admin__confirm-row">
                          <span className="admin__submitted-code">
                            Kod 2: <code>{e.kod2User}</code>
                          </span>
                          <button
                            type="button"
                            className="admin__mini-btn admin__mini-btn--green"
                            disabled={isBusy}
                            onClick={() => runStepAction(e.nick, "confirm_code_2")}
                          >
                            {isBusy ? "…" : "Potwierdź Kod 2"}
                          </button>
                          <button
                            type="button"
                            className="admin__mini-btn"
                            disabled={isBusy}
                            onClick={() => runStepAction(e.nick, "reject_code_2")}
                            title="Odrzuć i poproś o ponowne wpisanie"
                          >
                            Odrzuć
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="admin__nowrap">{fmtDate(e.data)}</td>
                  <td>
                    <button className="admin__delete" onClick={() => remove(e.nick)} title="Usuń zgłoszenie">✕</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!filtered.length && (
          <p className="admin__empty">
            {entries.length ? "Brak zgłoszeń pasujących do filtrów." : "Nikt się jeszcze nie zgłosił."}
          </p>
        )}
      </div>
      <p className="admin__muted admin__footnote">
        Pokazano {filtered.length} z {entries.length}. Eksport CSV zapisuje aktualnie przefiltrowaną listę.
      </p>

      {modal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="admin-modal__backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-modal-title"
            onClick={(ev) => {
              if (ev.target === ev.currentTarget && !sending) closeModal();
            }}
          >
            <div className="admin-modal">
              <div className="admin-modal__head">
                <div>
                  <p className="admin__kicker">★ KROK {modal.codeStep} Z 2 ★</p>
                  <h2 id="admin-modal-title" className="admin-modal__title">
                    Wyślij Kod {modal.codeStep} graczowi
                  </h2>
                </div>
                <button
                  type="button"
                  className="admin-modal__close"
                  onClick={closeModal}
                  disabled={sending}
                  aria-label="Zamknij"
                >
                  ✕
                </button>
              </div>

              <div className="admin-modal__player">
                <div>
                  <span className="admin-modal__label">Nick MC</span>
                  <b>{modal.entry.nick}</b>
                </div>
                <div>
                  <span className="admin-modal__label">Discord</span>
                  <b>{modal.entry.discord}</b>
                </div>
                <div>
                  <span className="admin-modal__label">Telefon</span>
                  <b>{fmtPhone(modal.entry.telefon)}</b>
                </div>
              </div>

              <form
                className="admin-modal__form"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  sendCodeRequest(modal.entry, modal.codeStep, hintDraft);
                }}
              >
                <div className="field">
                  <label htmlFor="admin-modal-hint">Instrukcja dla gracza (widoczna na jego ekranie)</label>
                  <textarea
                    id="admin-modal-hint"
                    rows={3}
                    maxLength={200}
                    value={hintDraft}
                    onChange={(ev) => {
                      setHintDraft(ev.target.value);
                      if (modalError) setModalError("");
                    }}
                    placeholder={DEFAULT_HINT[modal.codeStep]}
                    autoFocus
                  />
                  <small>
                    Po kliknięciu <b>Wyślij Kod {modal.codeStep}</b> na ekranie gracza natychmiast wyskoczy pole do
                    wpisania kodu. Gdy gracz go wpisze, zobaczysz kod w tabeli i będziesz mógł go potwierdzić.
                  </small>
                </div>

                {modalError && <div className="alert alert--err">{modalError}</div>}

                <div className="admin-modal__footer">
                  <button
                    type="button"
                    className="btn btn--noarrow"
                    onClick={closeModal}
                    disabled={sending}
                  >
                    Anuluj
                  </button>
                  <button
                    type="submit"
                    className="btn btn--red btn--noarrow"
                    disabled={sending}
                  >
                    {sending ? "Wysyłanie…" : `Wyślij Kod ${modal.codeStep}`}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
