"use client";

import { useEffect, useState } from "react";
import { SERVER_IP } from "@/lib/config";

function usePlayerCount(enabled: boolean) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    async function load() {
      try {
        const res = await fetch("/api/players", { cache: "no-store" });
        const data = await res.json();
        if (alive) setCount(typeof data.players === "number" ? data.players : null);
      } catch {
        /* brak danych */
      }
    }
    load();
    const id = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [enabled]);

  return count;
}

export default function CopyIp({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const players = usePlayerCount(compact);

  async function copy() {
    try {
      await navigator.clipboard.writeText(SERVER_IP);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* brak dostępu do schowka */
    }
  }

  return (
    <button type="button" className={`copy-ip ${compact ? "copy-ip--compact" : ""}`} onClick={copy}>
      {compact ? (
        <span className="copy-ip__players" title="Graczy online">
          {players === null ? "…" : players.toLocaleString("pl-PL")} ONLINE
        </span>
      ) : (
        <span className="copy-ip__dot" />
      )}
      <span className="copy-ip__label">{compact ? "IP:" : "IP SERWERA:"}</span>
      <span className="copy-ip__ip">{SERVER_IP}</span>
      <span className="copy-ip__hint">{copied ? "SKOPIOWANO!" : "KOPIUJ"}</span>
    </button>
  );
}
