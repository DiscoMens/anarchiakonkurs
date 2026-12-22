import Link from "next/link";
import Logo from "@/components/Logo";
import PixelArt from "@/components/PixelArt";
import CopyIp from "@/components/CopyIp";
import Countdown from "@/components/Countdown";
import PrizeCard from "@/components/PrizeCard";
import { CONTEST_END_LABEL, LINKS, PRIZES } from "@/lib/config";

const FEATURES = [
  { icon: "sword" as const, title: "Anarchia SMP", text: "Survival bez zasad. Buduj, walcz, rajduj – przetrwają najsilniejsi." },
  { icon: "tree" as const, title: "Święta na serwerze", text: "Świąteczny spawn, eventowe skrzynie i Złote Worki Mikołaja." },
  { icon: "heart" as const, title: "Społeczność", text: "Tysiące graczy, aktywny Discord i administracja, która odpisuje." },
  { icon: "star" as const, title: "Uczciwe losowanie", text: "Zwycięzców losujemy na żywo na Discordzie – każdy widzi wynik." },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div>
            <span className="hero__badge">★ MIKOŁAJKI 2026 ★</span>
            <h1 className="hero__title">
              Świąteczny <span>konkurs</span> na anarchia smp
            </h1>
            <p className="hero__text">
              Mikołaj w tym roku przyszedł na anarchię! Weź udział w konkursie i wygraj rangę <b>GVIP</b> na 30 dni
              oraz <b>Pakiety Mikołaja</b> pełne Złotych Worków. Do wygrania nagrody o łącznej wartości ponad 1200 zł!
            </p>
            <div className="hero__actions">
              <Link href="/konkurs" className="btn btn--red">Weź udział</Link>
              <CopyIp />
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__gifts">
              <PixelArt name="gift" size={56} className="g1" />
              <PixelArt name="sack" size={60} className="g2" />
              <PixelArt name="tree" size={58} className="g3" />
              <PixelArt name="crown" size={54} className="g4" />
            </div>
            <Logo width={400} />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container tiles">
          <div className="tile tile--orange">
            <h2 className="tile__title">Do końca konkursu</h2>
            <p className="tile__text">Zgłoszenia przyjmujemy do {CONTEST_END_LABEL}. Nie przegap!</p>
            <div style={{ marginBottom: 26 }}>
              <Countdown variant="dark" />
            </div>
            <Link href="/konkurs" className="btn">Zobacz konkurs</Link>
          </div>

          <div className="tiles__col">
            <div className="tile tile--green">
              <p className="tile__big">10</p>
              <h2 className="tile__title">Zwycięzców</h2>
              <p className="tile__text">Ranga GVIP, Ranga Santa i aż 55 Złotych Worków Mikołaja.</p>
              <Link href="/konkurs#nagrody" className="btn">Zobacz nagrody</Link>
              <PixelArt name="sack" size={96} className="tile__art" />
            </div>
            <div className="tile tile--blue">
              <h2 className="tile__title">Dołącz na Discord</h2>
              <p className="tile__text">Losowanie odbędzie się na żywo na naszym Discordzie.</p>
              <a href={LINKS.discord} className="btn" target="_blank" rel="noreferrer">Nasz Discord</a>
              <PixelArt name="star" size={88} className="tile__art" />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">Nagrody</h2>
          <div className="cards">
            {PRIZES.map((p) => (
              <PrizeCard key={p.place} prize={p} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">Dlaczego anarchia.gg</h2>
          <div className="features">
            {FEATURES.map((f) => (
              <div className="feature" key={f.title}>
                <PixelArt name={f.icon} size={48} />
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign: "center", marginTop: 44 }}>
            <Link href="/konkurs" className="btn btn--red">Zapisz się do konkursu</Link>
          </div>
        </div>
      </section>
    </>
  );
}
