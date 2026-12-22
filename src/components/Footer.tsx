import { site } from "../data/site";
import LiveClock from "./LiveClock";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <span className="footer__wordmark">
            <span className="crest__ai">AI</span>ryan FC
          </span>
          <span className="footer__tagline">{site.identity.tagline}</span>
          <div className="footer__meta">
            <span className="footer__copy">© 2026 {site.identity.name}</span>
            <LiveClock />
          </div>
        </div>
        <nav className="footer__nav" aria-label="Footer">
          {site.nav.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
