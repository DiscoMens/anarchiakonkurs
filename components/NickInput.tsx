"use client";

import { useEffect, useState } from "react";

const VALID = /^[A-Za-z0-9_]{3,16}$/;

// Pole nicku z podglądem główki skina (mc-heads.net – dla nieznanych nicków pokazuje Steve'a)
export default function NickInput({ resetKey }: { resetKey: number }) {
  const [nick, setNick] = useState("");
  const [shown, setShown] = useState(""); // nick, dla którego pokazujemy główkę (z opóźnieniem)
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setNick("");
    setShown("");
  }, [resetKey]);

  useEffect(() => {
    const t = setTimeout(() => setShown(VALID.test(nick) ? nick : ""), 400);
    return () => clearTimeout(t);
  }, [nick]);

  useEffect(() => setLoaded(false), [shown]);

  return (
    <div className="nick-input">
      <div className={`nick-input__head ${shown && loaded ? "is-loaded" : ""}`} aria-hidden="true">
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={shown}
            src={`https://mc-heads.net/avatar/${encodeURIComponent(shown)}/64`}
            alt=""
            width={40}
            height={40}
            onLoad={() => setLoaded(true)}
            onError={() => setShown("")}
          />
        )}
        <span className="nick-input__placeholder">?</span>
      </div>
      <input
        id="nick"
        name="nick"
        required
        minLength={3}
        maxLength={16}
        pattern="[A-Za-z0-9_]{3,16}"
        placeholder="np. Steve_PL"
        autoComplete="off"
        spellCheck={false}
        value={nick}
        onChange={(e) => setNick(e.target.value)}
      />
    </div>
  );
}
