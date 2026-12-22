import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Profile from "./components/Profile";
import Career from "./components/Career";
import Highlights from "./components/Highlights";
import Honours from "./components/Honours";
import Attributes from "./components/Attributes";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import StadiumBackground from "./components/StadiumBackground";
import InteractiveBackground from "./components/InteractiveBackground";
import CustomCursor from "./components/CustomCursor";
import PitchRipple from "./components/PitchRipple";
import ScrollProgress from "./components/ScrollProgress";
import KickableBall from "./components/KickableBall";
import KonamiEgg from "./components/KonamiEgg";
import SocialRail from "./components/SocialRail";
import CommandPalette from "./components/CommandPalette";

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <StadiumBackground />
      <InteractiveBackground />
      <div className="grain" aria-hidden="true" />
      <PitchRipple />
      <CustomCursor />
      <SocialRail />
      <CommandPalette />
      <ScrollProgress />
      <KickableBall />
      <KonamiEgg />

      <Navbar />

      <main id="main">
        <Hero />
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
