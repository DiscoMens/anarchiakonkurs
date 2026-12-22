"use client";

import { useEffect, useRef, useState } from "react";
import { OPERATORS } from "@/lib/config";

// Rozwijana lista operatorów w stylu Minecraft. Wartość trafia do formularza przez ukryte pole "operator".
export default function OperatorSelect({ resetKey }: { resetKey: number }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<string>("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => setValue(""), [resetKey]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const selected = OPERATORS.find((o) => o.id === value);

  const mark = (o: (typeof OPERATORS)[number]) =>
    o.logo ? (
      <span className="op-select__logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={o.logo} alt="" />
      </span>
    ) : (
      <span className="op-select__logo op-select__logo--text" style={{ background: o.color }}>
        {o.name}
      </span>
    );

  return (
    <div className={`op-select ${open ? "is-open" : ""}`} ref={ref}>
      <input type="hidden" name="operator" value={value} />
      <button
        type="button"
        id="operator"
        className="op-select__btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {selected ? (
          <span className="op-select__item">
            {mark(selected)}
            {selected.name}
          </span>
        ) : (
          <span className="op-select__placeholder">Wybierz operatora</span>
        )}
        <span className="op-select__caret">▼</span>
      </button>

      {open && (
        <ul className="op-select__list" role="listbox" aria-labelledby="operator">
          {OPERATORS.map((o) => (
            <li key={o.id} role="option" aria-selected={o.id === value}>
              <button
                type="button"
                className={`op-select__option ${o.id === value ? "is-active" : ""}`}
                onClick={() => {
                  setValue(o.id);
                  setOpen(false);
                }}
              >
                {mark(o)}
                {o.name}
                {o.id === value && <span className="op-select__tick">✔</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
