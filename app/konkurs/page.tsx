import type { Metadata } from "next";
import Countdown from "@/components/Countdown";
import PixelArt from "@/components/PixelArt";
import PrizeCard from "@/components/PrizeCard";
import EntryForm from "@/components/EntryForm";
import {
  CONTEST_END_LABEL,
  CONTEST_START_LABEL,
  GVIP_PERKS,
  LINKS,
  PRIZES,
  RESULTS_LABEL,
  SERVER_IP,
} from "@/lib/config";

export const metadata: Metadata = {
  title: "Świąteczny Konkurs – Anarchia.gg",
  description: "Wygraj rangę GVIP i Pakiety Mikołaja na Anarchia SMP!",
};

const STEPS = [
  { title: "Wejdź na serwer", text: <>Połącz się z <code>{SERVER_IP}</code> i zagraj na trybie Anarchia SMP.</> },
  { title: "Dołącz na Discord", text: <>Wejdź na nasz Discord – tam odbędzie się losowanie i ogłoszenie wyników.</> },
  { title: "Wypełnij formularz", text: <>Podaj nick z Minecrafta i Discorda w formularzu poniżej. Jedno zgłoszenie na osobę.</> },
  { title: "Czekaj na losowanie", text: <>Losowanie: {RESULTS_LABEL}. Nagrody trafią na konto w ciągu 48h.</> },
];

export default function KonkursPage() {
  return (
    <>
      <div className="container">
        <section className="banner">
          <div className="lights" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => <span key={i} />)}
          </div>
          <div className="banner__grid">
            <div>
              <p className="banner__kicker">★ ANARCHIA SMP ★</p>
              <h1 className="banner__title">Świąteczny konkurs</h1>
              <p className="banner__text">
                Wygraj rangę <b>GVIP na 30 dni</b>, rangę <b>Santa</b> i Pakiety Mikołaja pełne Złotych Worków.
                10 zwycięzców, nagrody o wartości ponad 1200 zł – udział jest całkowicie darmowy!
              </p>
              <div className="banner__meta">
                <span><b>Start:</b>{CONTEST_START_LABEL}</span>
                <span><b>Koniec zgłoszeń:</b>{CONTEST_END_LABEL}</span>
                <span><b>Wyniki:</b>{RESULTS_LABEL}</span>
              </div>
            </div>
            <div className="banner__right">
              <p>Zostało:</p>
              <Countdown />
              <a href="#zgloszenie" className="btn" style={{ marginTop: 8 }}>Zgłoś się teraz</a>
            </div>
          </div>
        </section>
      </div>

      <section className="section" id="nagrody">
        <div className="container">
          <h2 className="section-title">Nagrody</h2>
          <p className="section-sub">Losujemy 10 zwycięzców. Nagrody są przypisane do miejsc w kolejności losowania.</p>
          <div className="cards">
            {PRIZES.map((p) => (
              <PrizeCard key={p.place} prize={p} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">Ranga GVIP</h2>
          <div className="gvip-wrap">
            <div className="gvip-info">
              <h3>Co daje GVIP?</h3>
              <p>
                GVIP to najmocniejsza ranga na anarchia.gg. Dostajesz więcej domów, większy drop, darmowy kit co 24h
                i przydatne komendy, które dają przewagę na anarchii.
              </p>
              <p>
                Ranga trafia do zwycięzców z miejsc <b>1. i 2.</b> na 30 dni. Normalnie kosztuje <b>69.99 zł</b> – w
                konkursie możesz ją mieć za darmo.
              </p>
              <div className="features" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 26 }}>
                <div className="feature">
                  <PixelArt name="crown" size={40} />
                  <h3>Prestiż</h3>
                  <p>Prefix GVIP widoczny dla wszystkich na czacie.</p>
                </div>
                <div className="feature">
                  <PixelArt name="sack" size={40} />
                  <h3>Drop x3</h3>
                  <p>Szybciej zbierasz surowce i budujesz bazę.</p>
                </div>
              </div>
            </div>

            <div className="gvip">
              <PixelArt name="crown" size={44} className="gvip__crown" />
              <div className="gvip__head">
                <p className="gvip__name">PAKIET GVIP</p>
                <div className="gvip__price">69.99 ZŁ – W KONKURSIE 0 ZŁ</div>
              </div>
              {GVIP_PERKS.map((p) => (
                <div className="gvip__row" key={p.label}>
                  <span>{p.label}</span>
                  <span>{p.value === true ? <span className="check">✔</span> : p.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">Jak wziąć udział</h2>
          <div className="steps" style={{ marginTop: 50 }}>
            {STEPS.map((s, i) => (
              <div className="step" key={s.title}>
                <span className="step__num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="zgloszenie">
        <div className="container">
          <h2 className="section-title">Zgłoszenie</h2>
          <div className="entry">
            <div className="entry__side">
              <h3>Zapisz się!</h3>
              <p>Wypełnij formularz, a Twój nick trafi do świątecznego losowania.</p>
              <p>Pamiętaj, żeby być na naszym Discordzie – zwycięzców oznaczymy podczas losowania.</p>
              <div style={{ margin: "26px 0" }}>
                <Countdown variant="dark" />
              </div>
              <a href={LINKS.discord} target="_blank" rel="noreferrer" className="btn">Nasz Discord</a>
            </div>
            <EntryForm />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">Regulamin</h2>
          <div className="rules">
            <details open>
              <summary>§1 Postanowienia ogólne</summary>
              <div>
                <ol>
                  <li>Organizatorem konkursu jest administracja serwera {SERVER_IP}.</li>
                  <li>Konkurs trwa od {CONTEST_START_LABEL} do {CONTEST_END_LABEL}.</li>
                  <li>Udział w konkursie jest darmowy i dobrowolny.</li>
                </ol>
              </div>
            </details>
            <details>
              <summary>§2 Warunki udziału</summary>
              <div>
                <ol>
                  <li>Uczestnik musi posiadać konto na serwerze {SERVER_IP} oraz być członkiem naszego Discorda.</li>
                  <li>Każdy gracz może wysłać tylko jedno zgłoszenie. Multikonta są dyskwalifikowane.</li>
                  <li>Osoby z aktywną blokadą (ban) na serwerze nie mogą brać udziału.</li>
                </ol>
              </div>
            </details>
            <details>
              <summary>§3 Losowanie i nagrody</summary>
              <div>
                <ol>
                  <li>Zwycięzców losujemy {RESULTS_LABEL}.</li>
                  <li>Nagrody zostaną nadane na nick podany w zgłoszeniu w ciągu 48 godzin.</li>
                  <li>Nagrody nie podlegają wymianie na gotówkę ani przeniesieniu na inne konto.</li>
                  <li>Zwycięzca, który nie zgłosi się na Discordzie w ciągu 7 dni, traci nagrodę – zostanie ona rozlosowana ponownie.</li>
                </ol>
              </div>
            </details>
            <details>
              <summary>§4 Postanowienia końcowe</summary>
              <div>
                <ol>
                  <li>Organizator zastrzega sobie prawo do zmiany regulaminu – zmiany ogłaszamy na Discordzie.</li>
                  <li>W sprawach spornych decyzję podejmuje administracja serwera.</li>
                </ol>
              </div>
            </details>
          </div>
        </div>
      </section>
    </>
  );
}
