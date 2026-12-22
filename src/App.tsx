import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ShieldShowcase from "./components/ShieldShowcase";
import Profile from "./components/Profile";
import Career from "./components/Career";
import Highlights from "./components/Highlights";
import Honours from "./components/Honours";
import Attributes from "./components/Attributes";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import StadiumBackground from "./components/StadiumBackground";
import PitchTicker from "./components/PitchTicker";
import CustomCursor from "./components/CustomCursor";
import PitchRipple from "./components/PitchRipple";
import ScrollProgress from "./components/ScrollProgress";
import KickableBall from "./components/KickableBall";
import KonamiEgg from "./components/KonamiEgg";
import CommandPalette from "./components/CommandPalette";

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <StadiumBackground />
      <div className="grain" aria-hidden="true" />
      <PitchRipple />
      <CustomCursor />
      <CommandPalette />
      <ScrollProgress />
      <KickableBall />
      <KonamiEgg />

      <Navbar />

      <main id="main">
        <Hero />
        <ShieldShowcase />
        <PitchTicker />
        <Profile />
        <Career />
        <Highlights />
        <Honours />
        <Attributes />
        <Contact />
      </main>

      <Footer />
    </>
  );
}
