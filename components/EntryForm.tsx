"use client";

import { useCallback, useEffect, useState } from "react";
import OperatorSelect from "./OperatorSelect";
import NickInput from "./NickInput";
import { LINKS } from "@/lib/config";
import type { EntryStep } from "@/lib/entryTypes";

type Status = { type: "ok" | "err"; msg: string } | null;
type Ticket = { token: string; nick: string };
type LiveState = {
  step: EntryStep;
  kod1Hint: string;
  kod1User: string;
  kod1Error: string;
  kod2Hint: string;
  kod2User: string;
  kod2Error: string;
};

const STORAGE_KEY = "anarchia_konkurs_ticket";

const INITIAL_LIVE: LiveState = {
  step: "pending",
  kod1Hint: "",
  kod1User: "",
  kod1Error: "",
  kod2Hint: "",
  kod2User: "",
  kod2Error: "",
};

export default function EntryForm() {
  const [status, setStatus] = useState<Status>(null);
  const [loading, setLoading] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [live, setLive] = useState<LiveState>(INITIAL_LIVE);
  const [codeInput, setCodeInput] = useState("");
  const [sendingCode, setSendingCode] = useState(false);
  const [codeErr, setCodeErr] = useState("");

  // Przywróć aktywne zgłoszenie po odświeżeniu strony
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Ticket;
        if (parsed?.token && parsed?.nick) setTicket(parsed);
      }
    } catch {
      /* ignoruj uszkodzony zapis */
    }
  }, []);

  const fetchStatus = useCallback(async (token: string) => {
    const res = await fetch(`/api/zgloszenia/status?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    if (res.status === 404) {
      localStorage.removeItem(STORAGE_KEY);
      setTicket(null);
      setLive(INITIAL_LIVE);
      return;
    }
    const json = await res.json();
    if (res.ok) {
      setLive((prev) => {
        if (prev.step !== json.step) {
          setCodeInput("");
          setCodeErr("");
        }
        return {
          step: json.step ?? (json.status === "accepted" ? "accepted" : "pending"),
          kod1Hint: json.kod1Hint ?? "",
          kod1User: json.kod1User ?? "",
          kod1Error: json.kod1Error ?? "",
          kod2Hint: json.kod2Hint ?? "",
          kod2User: json.kod2User ?? "",
          kod2Error: json.kod2Error ?? "",
        };
      });
    }
  }, []);

  // Odpytujemy status co 2 s, aby natychmiast pokazać pole na Kod 1 / Kod 2 i potwierdzenia
  useEffect(() => {
    if (!ticket || live.step === "accepted") return;
    let active = true;

    async function check() {
      try {
        if (active && ticket) await fetchStatus(ticket.token);
      } catch {
        /* chwilowy błąd sieci – spróbujemy ponownie przy kolejnym odpytaniu */
      }
    }

    check();
    const id = setInterval(check, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [ticket, live.step, fetchStatus]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/zgloszenia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, regulamin: data.regulamin === "on" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Coś poszło nie tak.");
      form.reset();
      setResetKey((k) => k + 1);
      const nextTicket = { token: json.token, nick: json.nick };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTicket));
      setLive(INITIAL_LIVE);
      setTicket(nextTicket);
    } catch (err) {
      setStatus({ type: "err", msg: err instanceof Error ? err.message : "Coś poszło nie tak." });
    } finally {
      setLoading(false);
    }
  }

  async function submitCode(stepNumber: 1 | 2, e: React.FormEvent) {
    e.preventDefault();
    if (!ticket) return;
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setCodeErr(`Wpisz Kod ${stepNumber} przed wysłaniem.`);
      return;
    }

    setSendingCode(true);
    setCodeErr("");
    try {
      const res = await fetch("/api/zgloszenia/kod", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: ticket.token, step: stepNumber, kod: trimmed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Nie udało się wysłać kodu.");
      setCodeInput("");
      await fetchStatus(ticket.token);
    } catch (err) {
      setCodeErr(err instanceof Error ? err.message : "Błąd wysyłania kodu.");
    } finally {
      setSendingCode(false);
    }
  }

  // Ekran weryfikacji dwuetapowej (Kod 1 i Kod 2)
  if (ticket) {
    const step = live.step;
    const stageIndex =
      step === "pending"
        ? 0
        : step === "awaiting_code_1" || step === "code_1_submitted"
          ? 1
          : step === "code_1_confirmed" || step === "awaiting_code_2" || step === "code_2_submitted"
            ? 2
            : 3;

    const progressLabels = ["Zgłoszenie", "Kod 1", "Kod 2", "Gotowe"];

    return (
      <div className="entry__form wait" aria-live="polite">
        <div className="wait__steps" aria-label="Postęp weryfikacji">
          {progressLabels.map((label, idx) => {
            const stateClass =
              idx < stageIndex || step === "accepted"
                ? "is-done"
                : idx === stageIndex
                  ? "is-active"
                  : "";
            return (
              <div key={label} className={`wait__step ${stateClass}`}>
                <span className="wait__step-num">{idx < stageIndex || step === "accepted" ? "✓" : idx + 1}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        <p className="wait__nick">
          Gracz: <b>{ticket.nick}</b>
        </p>

        {step === "pending" && (
          <div className="wait__box">
            <div className="wait__head">
              <span className="pix-loader" aria-hidden="true">
                {Array.from({ length: 8 }, (_, n) => (
                  <i key={n} />
                ))}
              </span>
              <div>
                <h3 className="wait__title">Zgłoszenie przyjęte!</h3>
                <p className="wait__sub">Czekamy na administratora</p>
              </div>
            </div>
            <div className="wait__todo">
              <b>Co musisz teraz zrobić?</b>
              <p>
                Poczekaj chwilę na tej stronie. Gdy administrator kliknie <b>Wyślij Kod 1</b>, od razu pojawi się
                tutaj pole do wpisania pierwszego kodu. Nie zamykaj tej karty.
              </p>
            </div>
            <p className="wait__hint wait__hint--live">
              <span className="wait__live" aria-hidden="true" />
              Strona sama się odświeży, gdy kod będzie gotowy
              <span className="wait__dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>
            </p>
          </div>
        )}

        {step === "awaiting_code_1" && (
          <div className="wait__box wait__box--action">
            <span className="wait__pill">Krok 1 z 2</span>
            <h3 className="wait__title">Wpisz Kod 1</h3>
            <div className="wait__todo">
              <b>Co musisz teraz zrobić?</b>
              <p>
                {live.kod1Hint ||
                  "Wpisz pierwszy kod (Kod 1) w polu poniżej i kliknij Wyślij Kod 1, aby administrator mógł go potwierdzić."}
              </p>
            </div>
            {live.kod1Error && <div className="alert alert--err">{live.kod1Error}</div>}
            <form className="wait__code-form" onSubmit={(e) => submitCode(1, e)}>
              <input
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value);
                  if (codeErr) setCodeErr("");
                }}
                placeholder="Wpisz Kod 1"
                maxLength={32}
                className="wait__code-input"
                autoComplete="off"
                autoFocus
              />
              {codeErr && <div className="alert alert--err">{codeErr}</div>}
              <button type="submit" className="btn btn--red" disabled={sendingCode}>
                {sendingCode ? "Wysyłanie..." : "Wyślij Kod 1"}
              </button>
            </form>
          </div>
        )}

        {step === "code_1_submitted" && (
          <div className="wait__box">
            <span className="wait__spinner" aria-hidden="true" />
            <h3 className="wait__title">Kod 1 wysłany!</h3>
            <div className="wait__sent">
              Wysłany Kod 1: <code>{live.kod1User}</code>
            </div>
            <div className="wait__todo">
              <b>Co musisz teraz zrobić?</b>
              <p>
                Nic nie klikaj – poczekaj na tej stronie. Administrator sprawdza właśnie Twój Kod 1 i zaraz go
                potwierdzi.
              </p>
            </div>
            <p className="wait__hint">Oczekiwanie na potwierdzenie Kodu 1 przez administratora…</p>
          </div>
        )}

        {step === "code_1_confirmed" && (
          <div className="wait__box">
            <span className="wait__pill wait__pill--ok">✓ Kod 1 potwierdzony</span>
            <span className="wait__spinner" aria-hidden="true" />
            <h3 className="wait__title">Kod 1 działa poprawnie!</h3>
            <div className="wait__todo">
              <b>Co musisz teraz zrobić?</b>
              <p>
                Zostań na tej stronie – za chwilę administrator wyśle Ci prośbę o <b>Kod 2</b> i automatycznie pojawi
                się pole do jego wpisania.
              </p>
            </div>
            <p className="wait__hint">Oczekiwanie na wysłanie Kodu 2 przez administratora…</p>
          </div>
        )}

        {step === "awaiting_code_2" && (
          <div className="wait__box wait__box--action">
            <span className="wait__pill">Krok 2 z 2</span>
            <h3 className="wait__title">Wpisz Kod 2</h3>
            <div className="wait__todo">
              <b>Co musisz teraz zrobić?</b>
              <p>
                {live.kod2Hint ||
                  "Wpisz drugi kod (Kod 2) w polu poniżej i kliknij Wyślij Kod 2, aby administrator mógł sfinalizować Twoje zgłoszenie."}
              </p>
            </div>
            {live.kod2Error && <div className="alert alert--err">{live.kod2Error}</div>}
            <form className="wait__code-form" onSubmit={(e) => submitCode(2, e)}>
              <input
                type="text"
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value);
                  if (codeErr) setCodeErr("");
                }}
                placeholder="Wpisz Kod 2"
                maxLength={32}
                className="wait__code-input"
                autoComplete="off"
                autoFocus
              />
              {codeErr && <div className="alert alert--err">{codeErr}</div>}
              <button type="submit" className="btn btn--red" disabled={sendingCode}>
                {sendingCode ? "Wysyłanie..." : "Wyślij Kod 2"}
              </button>
            </form>
          </div>
        )}

        {step === "code_2_submitted" && (
          <div className="wait__box">
            <span className="wait__spinner" aria-hidden="true" />
            <h3 className="wait__title">Kod 2 wysłany!</h3>
            <div className="wait__sent">
              Wysłany Kod 2: <code>{live.kod2User}</code>
            </div>
            <div className="wait__todo">
              <b>Co musisz teraz zrobić?</b>
              <p>
                Poczekaj chwilę – administrator właśnie potwierdza Twój Kod 2. Zaraz zobaczysz końcowe potwierdzenie
                udziału w konkursie.
              </p>
            </div>
            <p className="wait__hint">Oczekiwanie na potwierdzenie Kodu 2 przez administratora…</p>
          </div>
        )}

        {step === "accepted" && (
          <div className="wait__box wait__box--done">
            <div className="wait__head">
              <span className="pix-check" aria-hidden="true">
                <svg viewBox="0 0 7 6" shapeRendering="crispEdges">
                  {[
                    [0, 2], [0, 3], [1, 3], [1, 4], [2, 4], [2, 5],
                    [3, 3], [3, 4], [4, 2], [4, 3], [5, 1], [5, 2], [6, 0], [6, 1],
                  ].map(([x, y]) => (
                    <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
                  ))}
                </svg>
              </span>
              <div>
                <h3 className="wait__title">Zgłoszenie zaakceptowane!</h3>
                <p className="wait__sub wait__sub--ok">Bierzesz udział w konkursie</p>
              </div>
            </div>
            <div className="wait__todo">
              <b>Wszystko gotowe!</b>
              <p>
                Oba kody (Kod 1 i Kod 2) zostały potwierdzone przez administratora. Bierzesz udział w konkursie –
                dołącz na nasz Discord, gdzie odbędzie się losowanie!
              </p>
            </div>
            <a href={LINKS.discord} target="_blank" rel="noreferrer" className="btn btn--discord btn--noarrow">
              Przejdź na Discord
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <form className="entry__form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="nick">Nick w Minecraft *</label>
        <NickInput resetKey={resetKey} />
        <small>3–16 znaków: litery, cyfry i _ (dokładnie jak na serwerze)</small>
      </div>
      <div className="field">
        <label htmlFor="discord">Nick na Discordzie *</label>
        <input id="discord" name="discord" required maxLength={40} placeholder="np. steve.pl" autoComplete="off" />
      </div>
      <div className="field">
        <label htmlFor="operator">Twój operator *</label>
        <OperatorSelect resetKey={resetKey} />
        <small>Konkurs organizujemy we współpracy z sieciami Plus, T-Mobile, Play i Orange.</small>
      </div>
      <div className="field">
        <label htmlFor="telefon">Numer telefonu *</label>
        <div className="phone">
          <span className="phone__prefix">+48</span>
          <input
            id="telefon"
            name="telefon"
            type="tel"
            inputMode="numeric"
            required
            placeholder="123 456 789"
            autoComplete="tel-national"
            maxLength={11}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, "").slice(0, 9);
              e.target.value = d.replace(/(\d{3})(?=\d)/g, "$1 ");
            }}
          />
        </div>
        <small>Polski numer komórkowy (9 cyfr) – zadzwonimy lub napiszemy SMS, jeśli wygrasz.</small>
      </div>
      <div className="field">
        <label htmlFor="odpowiedz">Co chcesz dostać od Mikołaja na anarchii?</label>
        <textarea id="odpowiedz" name="odpowiedz" rows={3} maxLength={300} placeholder="Napisz coś kreatywnego – za najlepsze odpowiedzi dorzucimy bonus!" />
      </div>
      <label className="checkbox">
        <input type="checkbox" name="regulamin" required />
        <span>Akceptuję regulamin konkursu i potwierdzam, że jestem na serwerze anarchia.gg oraz Discordzie. *</span>
      </label>
      {status && <div className={`alert alert--${status.type}`}>{status.msg}</div>}
      <div>
        <button className="btn btn--red" type="submit" disabled={loading}>
          {loading ? "Wysyłanie..." : "Weź udział"}
        </button>
      </div>
    </form>
  );
}
