"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Logo from "./Logo";
import CopyIp from "./CopyIp";
import { LINKS } from "@/lib/config";

const NAV = [
  { href: "/", label: "Strona główna" },
  { href: "/konkurs", label: "Konkurs" },
];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="header">
      <div className="container header__inner">
        <Link href="/" className="header__brand" aria-label="Anarchia.gg – strona główna">
          <Logo width={120} />
        </Link>

        <button className="header__burger" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
          <span /><span /><span />
        </button>

        <div className={`header__right ${open ? "is-open" : ""}`}>
          <nav className="nav">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`nav__link ${pathname === n.href ? "is-active" : ""}`}
                onClick={() => setOpen(false)}
              >
                {n.label}
              </Link>
            ))}
            <a className="nav__link" href={LINKS.discord} target="_blank" rel="noreferrer">
              Discord
            </a>
          </nav>
          <CopyIp compact />
        </div>
      </div>
    </header>
  );
}
