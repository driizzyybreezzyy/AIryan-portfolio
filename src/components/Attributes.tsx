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

  // Staggered 3D skill-group card unfold as the full squad scrolls into view.
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".attr",
        {
          y: 36,
          rotateX: 16,
          scale: 0.94,
          opacity: 0,
          transformPerspective: 1000,
        },
        {
          y: 0,
          rotateX: 0,
          scale: 1,
          opacity: 1,
          duration: 0.65,
          ease: "power3.out",
          stagger: 0.06,
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 84%",
            once: true,
          },
        }
      );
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
          Full squad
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
  return (
    <div className="attr">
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
