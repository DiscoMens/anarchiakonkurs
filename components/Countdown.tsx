"use client";

import { useEffect, useState } from "react";
import { CONTEST_END } from "@/lib/config";

function diff(target: number) {
  const ms = Math.max(0, target - Date.now());
  return {
    done: ms === 0,
    d: Math.floor(ms / 86_400_000),
    h: Math.floor(ms / 3_600_000) % 24,
    m: Math.floor(ms / 60_000) % 60,
    s: Math.floor(ms / 1000) % 60,
  };
}

export default function Countdown({ variant = "light" }: { variant?: "light" | "dark" }) {
  const target = new Date(CONTEST_END).getTime();
  const [t, setT] = useState<ReturnType<typeof diff> | null>(null);

  useEffect(() => {
    setT(diff(target));
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (t?.done) {
    return <div className={`countdown countdown--${variant} countdown--done`}>Zgłoszenia zamknięte!</div>;
  }

  const parts: [string, number | undefined][] = [
    ["dni", t?.d],
    ["godz", t?.h],
    ["min", t?.m],
    ["sek", t?.s],
  ];

  return (
    <div className={`countdown countdown--${variant}`} role="timer" aria-label="Czas do końca konkursu">
      {parts.map(([label, v]) => (
        <div className="countdown__box" key={label}>
          <span className="countdown__num">{v === undefined ? "--" : String(v).padStart(2, "0")}</span>
          <span className="countdown__label">{label}</span>
        </div>
      ))}
    </div>
  );
}
