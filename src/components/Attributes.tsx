import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { site } from "../data/site";
import { accentStyle } from "../data/grounds";
import { useReveal } from "../hooks/useReveal";
import Formation from "./Formation";
import Academy from "./Academy";

gsap.registerPlugin(ScrollTrigger);

export default function Attributes() {
  const head = useReveal<HTMLDivElement>();
  const squad = useReveal<HTMLParagraphElement>();
  const gridRef = useRef<HTMLDivElement>(null);

  // Continuous scroll-scrubbed alternating column parallax + 3D card lift
  // so the skill tree visibly breathes and shifts on every scroll!
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".attr", gridRef.current);
      cards.forEach((card, i) => {
        const dir = i % 2 === 0 ? -16 : 16;
        gsap.fromTo(
          card,
          {
            y: dir + 20,
            rotateX: 12,
            scale: 0.96,
            opacity: 0.45,
            transformPerspective: 1000,
          },
          {
            y: -dir * 0.4,
            rotateX: 0,
            scale: 1,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: gridRef.current,
              start: "top 92%",
              end: "bottom 20%",
              scrub: 0.55,
            },
          }
        );
      });
    }, gridRef);
    return () => ctx.revert();
  }, []);

  return (
    <section className="section" id="attributes" style={accentStyle("attributes")}>
      <div className="container">
        <div className="reveal" ref={head}>
          <p className="eyebrow">Attributes</p>
          <h2 className="section__title">The full skill tree</h2>
          <p className="section__lead">
            What I bring on the pitch — across the whole stack.
          </p>
        </div>

        <Formation />

        <p className="squad-label label reveal" ref={squad}>
          Full squad · hover to illuminate
        </p>
        <div className="attrs__grid" ref={gridRef}>
          {site.skills.map((group) => (
            <AttrCard key={group.group} group={group} />
          ))}
        </div>

        <Academy />
      </div>
    </section>
  );
}

function AttrCard({ group }: { group: (typeof site.skills)[number] }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--sy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <div className="attr attr--spot" ref={ref} onPointerMove={onMove}>
      <span className="card-spot" aria-hidden="true" />
      <h3 className="attr__group">{group.group}</h3>
      <div className="attr__items">
        {group.items.map((item) => (
          <span className="attr__pill" key={item}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
