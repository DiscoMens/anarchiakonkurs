import Logo from "./Logo";
import { LINKS } from "@/lib/config";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__logo-row">
          <span className="footer__line" />
          <Logo width={160} hat={false} />
          <span className="footer__line" />
        </div>

        <div className="footer__cols">
          <div className="footer__col">
            <h4 className="footer__title">Przydatne linki</h4>
            <a href={LINKS.dokumenty}>Dokumenty</a>
            <a href={LINKS.bezpieczenstwo}>Bezpieczeństwo</a>
            <a href={LINKS.dlaRodzicow}>Dla rodziców</a>
            <a href={LINKS.rodo}>RODO</a>
          </div>

          <div className="footer__col footer__col--center">
            <a className="discord-btn" href={LINKS.discord} target="_blank" rel="noreferrer">
              <span>Nasz Discord</span>
            </a>
          </div>

          <div className="footer__col">
            <h4 className="footer__title">Social media</h4>
            <a href={LINKS.youtube} target="_blank" rel="noreferrer">YouTube</a>
            <a href={LINKS.discord} target="_blank" rel="noreferrer">Discord</a>
            <a href={LINKS.tiktok} target="_blank" rel="noreferrer">TikTok</a>
          </div>
        </div>

        <p className="footer__company">
          SpaceHouse Mateusz Jakubiec | NIP: 5472236238 | REGON: 524494960 | ul. Mariacka 37, 40-014 Katowice
        </p>

        <hr className="footer__hr" />

        <p className="footer__copy">
          Copyright 2026 anarchia.gg. Wszelkie prawa zastrzeżone
          <br />
          <strong>Wykonanie SpaceHouse</strong>
        </p>
        <p className="footer__note">Serwer anarchia.gg nie jest w żaden sposób powiązany z firmą Mojang lub Microsoft.</p>
      </div>
    </footer>
  );
}
