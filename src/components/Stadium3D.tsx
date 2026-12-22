import { useEffect, useRef } from "react";
import * as THREE from "three";

/* ─────────────────────────────────────────────────────────────────────────────
   Stadium3D — ultra-lightweight procedural 3D football arena & matchball.

   ZERO external .glb / .fbx / texture downloads (0 KB network cost, <50ms boot).
   Driven directly by scroll progress (0 → 1) and pointer parallax:
   - Glowing 3D football pitch (touchlines, halfway line, center circle, boxes).
   - Faceted geodesic 3D Matchball with gold wireframe seams + orbital rings
     flying across 3D depth zones as you scroll through each section.
   - Drifting 3D floodlight dust motes.
   - Switches palette live on Dark ↔ Light ("airyanfc:theme").
   - Pauses when tab is hidden; respects prefers-reduced-motion.
   ──────────────────────────────────────────────────────────────────────────── */

function buildPitchGeometry(): THREE.BufferGeometry {
  const pts: number[] = [];
  const line = (x1: number, z1: number, x2: number, z2: number) => {
    pts.push(x1, 0, z1, x2, 0, z2);
  };
  const rect = (x: number, z: number, w: number, h: number) => {
    line(x - w / 2, z - h / 2, x + w / 2, z - h / 2);
    line(x + w / 2, z - h / 2, x + w / 2, z + h / 2);
    line(x + w / 2, z + h / 2, x - w / 2, z + h / 2);
    line(x - w / 2, z + h / 2, x - w / 2, z - h / 2);
  };
  const circle = (cx: number, cz: number, r: number, segs = 48) => {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      line(
        cx + Math.cos(a0) * r,
        cz + Math.sin(a0) * r,
        cx + Math.cos(a1) * r,
        cz + Math.sin(a1) * r
      );
    }
  };

  // Full pitch markings (width 22, length 34)
  rect(0, 0, 22, 34);
  line(-11, 0, 11, 0); // halfway line
  circle(0, 0, 3.2, 56); // center circle
  circle(0, 0, 0.2, 12); // center spot

  // Penalty boxes & 6-yard boxes
  rect(0, -14.0, 12.6, 6.0);
  rect(0, -15.9, 6.0, 2.2);
  rect(0, 14.0, 12.6, 6.0);
  rect(0, 15.9, 6.0, 2.2);

  // Subtle mowed-pitch architectural grid lines
  for (let z = -14; z <= 14; z += 3.5) {
    if (Math.abs(z) < 0.1) continue;
    line(-11, z, 11, z);
  }
  for (let x = -8.25; x <= 8.25; x += 5.5) {
    line(x, -17, x, 17);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}

export default function Stadium3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return; // WebGL unavailable — CSS stadium backdrop carries the page cleanly.
    }

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1 : 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      80
    );
    camera.position.set(0, 4.6, 13.5);

    // ── Theme palettes ──────────────────────────────────────────────────────
    const isLight = () =>
      document.documentElement.getAttribute("data-theme") === "light";

    // 1. Glowing 3D football pitch grid
    const pitchGeo = buildPitchGeometry();
    const pitchMat = new THREE.LineBasicMaterial({
      color: isLight() ? 0x149a4a : 0x1fb257,
      transparent: true,
      opacity: isLight() ? 0.24 : 0.28,
    });
    const pitch = new THREE.LineSegments(pitchGeo, pitchMat);
    pitch.position.y = -3.8;
    scene.add(pitch);

    // Outer subtle gold tactical ring framing the center circle
    const ringGeo = new THREE.RingGeometry(4.4, 4.48, 72);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isLight() ? 0xb07f1e : 0xe9c46a,
      transparent: true,
      opacity: isLight() ? 0.22 : 0.26,
      side: THREE.DoubleSide,
    });
    const pitchRing = new THREE.Mesh(ringGeo, ringMat);
    pitchRing.position.y = -3.78;
    scene.add(pitchRing);

    // 2. Heroic 3D Geodesic Matchball (core + gold wireframe seams + orbital halos)
    const ballGroup = new THREE.Group();
    const coreGeo = new THREE.IcosahedronGeometry(1.55, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: isLight() ? 0xf3f6ef : 0x0b1510,
      transparent: true,
      opacity: isLight() ? 0.72 : 0.78,
    });
    const ballCore = new THREE.Mesh(coreGeo, coreMat);
    ballGroup.add(ballCore);

    const wireGeo = new THREE.EdgesGeometry(coreGeo);
    const wireMat = new THREE.LineBasicMaterial({
      color: isLight() ? 0xb07f1e : 0xe9c46a,
      transparent: true,
      opacity: isLight() ? 0.62 : 0.72,
    });
    const ballWire = new THREE.LineSegments(wireGeo, wireMat);
    ballWire.scale.setScalar(1.012);
    ballGroup.add(ballWire);

    // Secondary emerald inner lattice for unmistakable depth
    const innerWireGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.92, 0));
    const innerWireMat = new THREE.LineBasicMaterial({
      color: isLight() ? 0x149a4a : 0x1fb257,
      transparent: true,
      opacity: 0.45,
    });
    const innerLattice = new THREE.LineSegments(innerWireGeo, innerWireMat);
    ballGroup.add(innerLattice);

    // Orbital stadium halo rings around the matchball
    const orbitGeo = new THREE.TorusGeometry(2.35, 0.018, 6, 80);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: isLight() ? 0x149a4a : 0x1fb257,
      transparent: true,
      opacity: isLight() ? 0.34 : 0.38,
    });
    const orbitA = new THREE.Mesh(orbitGeo, orbitMat);
    orbitA.rotation.x = Math.PI * 0.42;
    ballGroup.add(orbitA);

    const orbitBGeo = new THREE.TorusGeometry(2.85, 0.014, 6, 80);
    const orbitBMat = new THREE.MeshBasicMaterial({
      color: isLight() ? 0xb07f1e : 0xe9c46a,
      transparent: true,
      opacity: isLight() ? 0.28 : 0.3,
    });
    const orbitB = new THREE.Mesh(orbitBGeo, orbitBMat);
    orbitB.rotation.set(Math.PI * 0.62, Math.PI * 0.28, 0);
    ballGroup.add(orbitB);

    ballGroup.position.set(4.8, 1.4, -2.5);
    scene.add(ballGroup);

    // 3. Drifting 3D floodlight dust motes
    const moteCount = coarse ? 90 : 180;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 32;
      motePos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 26 - 4;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: isLight() ? 0xb07f1e : 0xe9c46a,
      size: coarse ? 0.08 : 0.095,
      transparent: true,
      opacity: isLight() ? 0.45 : 0.58,
      depthWrite: false,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    const applyTheme = () => {
      const light = isLight();
      pitchMat.color.setHex(light ? 0x149a4a : 0x1fb257);
      pitchMat.opacity = light ? 0.24 : 0.28;
      ringMat.color.setHex(light ? 0xb07f1e : 0xe9c46a);
      ringMat.opacity = light ? 0.22 : 0.26;
      coreMat.color.setHex(light ? 0xf3f6ef : 0x0b1510);
      coreMat.opacity = light ? 0.72 : 0.78;
      wireMat.color.setHex(light ? 0xb07f1e : 0xe9c46a);
      wireMat.opacity = light ? 0.62 : 0.72;
      innerWireMat.color.setHex(light ? 0x149a4a : 0x1fb257);
      orbitMat.color.setHex(light ? 0x149a4a : 0x1fb257);
      orbitBMat.color.setHex(light ? 0xb07f1e : 0xe9c46a);
      moteMat.color.setHex(light ? 0xb07f1e : 0xe9c46a);
      moteMat.opacity = light ? 0.45 : 0.58;
    };

    // Scroll & pointer targets (smoothed every frame with lerp)
    let scrollTarget = 0;
    let scrollCur = 0;
    let ptrX = 0;
    let ptrY = 0;
    let curX = 0;
    let curY = 0;

    const readScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
      document.documentElement.style.setProperty("--scroll-p", scrollTarget.toFixed(4));
    };
    const onMove = (e: PointerEvent) => {
      ptrX = (e.clientX / window.innerWidth - 0.5) * 2;
      ptrY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      readScroll();
    };

    let raf = 0;
    let running = true;
    const clock = new THREE.Clock();

    const animate = () => {
      if (!running) return;
      const t = clock.getElapsedTime();

      scrollCur += (scrollTarget - scrollCur) * 0.06;
      curX += (ptrX - curX) * 0.05;
      curY += (ptrY - curY) * 0.05;

      // Camera flies dynamically over the 3D pitch as you scroll
      const angle = scrollCur * Math.PI * 1.15;
      camera.position.x = Math.sin(angle) * 4.4 + curX * 1.15;
      camera.position.y = THREE.MathUtils.lerp(4.4, 2.2, Math.sin(scrollCur * Math.PI)) - curY * 0.65;
      camera.position.z = THREE.MathUtils.lerp(13.8, 7.6, scrollCur) + Math.sin(scrollCur * Math.PI * 2) * 1.4;
      camera.lookAt(0, -0.6 + scrollCur * 0.4, -1.5);

      // Matchball sweeps gracefully through 3D depth across sections
      const bx = Math.cos(scrollCur * Math.PI * 2.2) * 5.2;
      const by = 1.1 + Math.sin(t * 0.9) * 0.38 - scrollCur * 0.6;
      const bz = -3.2 + Math.sin(scrollCur * Math.PI * 1.8) * 3.6;
      ballGroup.position.set(bx, by, bz);

      const scale = 0.88 + Math.sin(scrollCur * Math.PI) * 0.38;
      ballGroup.scale.setScalar(scale);

      ballGroup.rotation.y = t * 0.28 + scrollCur * Math.PI * 3;
      ballGroup.rotation.x = t * 0.14 + scrollCur * Math.PI * 1.4;
      innerLattice.rotation.y = -t * 0.55;
      innerLattice.rotation.z = t * 0.32;
      orbitA.rotation.z = t * 0.36;
      orbitB.rotation.x = Math.PI * 0.62 + t * 0.22;

      // Pitch subtle sway + drifting floodlight motes
      pitch.rotation.y = Math.sin(t * 0.08) * 0.03 + curX * 0.03;
      pitchRing.rotation.z = t * 0.12;
      motes.rotation.y = t * 0.025 + scrollCur * 0.45;
      motes.position.y = Math.sin(t * 0.18) * 0.4;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };

    const onVis = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        clock.getDelta();
        raf = requestAnimationFrame(animate);
      }
    };

    readScroll();
    window.addEventListener("scroll", readScroll, { passive: true });
    if (!coarse) window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("airyanfc:theme", applyTheme);
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(animate);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", readScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("airyanfc:theme", applyTheme);
      document.removeEventListener("visibilitychange", onVis);
      pitchGeo.dispose();
      pitchMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      innerWireGeo.dispose();
      innerWireMat.dispose();
      orbitGeo.dispose();
      orbitMat.dispose();
      orbitBGeo.dispose();
      orbitBMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="stadium3d" aria-hidden="true" />;
}
