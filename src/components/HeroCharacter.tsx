import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, useAnimations } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import { site } from "../data/site";
import { getCachedFbx, loadFbxOnce } from "../lib/fbxCache";
import CanvasBoundary from "./CanvasBoundary";

/* ─────────────────────────────────────────────────────────────────────────────
   AIryan FC — the live player, kept on the landing hero.

   Reuses the EXACT SAME single-flight cached FBX as the walkout (zero duplicate
   download or parse), bakes ContactShadows once (frames={1}), caps dpr, and
   pauses when scrolled out of view.
   ──────────────────────────────────────────────────────────────────────────── */

function Model({ fbx }: { fbx: THREE.Object3D }) {
  const group = useRef<THREE.Group>(null);

  const model = useMemo(() => {
    const clone = SkeletonUtils.clone(fbx) as THREE.Object3D;
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = size.y > 0 ? 2.1 / size.y : 1;
    clone.scale.setScalar(s);
    const box2 = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    box2.getCenter(center);
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= box2.min.y;
    clone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.frustumCulled = false;
    });
    return clone;
  }, [fbx]);

  const { actions, names } = useAnimations(fbx.animations, group);
  useEffect(() => {
    const n = names[0];
    const a = n ? actions[n] : null;
    a?.reset().fadeIn(0.3).play();
    return () => {
      a?.fadeOut(0.2);
    };
  }, [actions, names]);

  // Gentle turntable sway so it feels alive even between animation beats.
  useFrame((state) => {
    if (group.current) group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.12;
  });

  // Offset the player left of centre so the card (lower-right) sits beside him
  // rather than slicing through his body.
  return (
    <group ref={group} position={[-0.75, 0, 0]}>
      <primitive object={model} />
    </group>
  );
}

/* Frame the full body once the camera is ready (no head cropping). */
function FrameCamera() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(0, 1.0, 5.0);
    camera.lookAt(0, 1.0, 0);
  }, [camera]);
  return null;
}

export default function HeroCharacter() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const modelUrl = site.card.model?.url;
  const [fbx, setFbx] = useState<THREE.Object3D | null>(() =>
    modelUrl ? getCachedFbx(modelUrl) : null
  );
  const [inView, setInView] = useState(true);
  const [enabled] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  // Pull from shared single-flight cache (never triggers a second download).
  useEffect(() => {
    if (!enabled || !modelUrl || fbx) return;
    let active = true;
    loadFbxOnce(modelUrl).then((obj) => {
      if (active && obj) setFbx(obj);
    });
    return () => {
      active = false;
    };
  }, [enabled, modelUrl, fbx]);

  // Pause the render loop when the hero scrolls out of view (perf).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([e]) => setInView(e.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (!enabled || !modelUrl) return null;

  return (
    <div
      className="hero-character"
      ref={wrapRef}
      aria-hidden="true"
      style={{
        opacity: fbx ? 1 : 0,
        transition: "opacity 0.45s ease",
      }}
    >
      {fbx && (
        <CanvasBoundary fallback={null}>
          <Canvas
            camera={{ position: [0, 1.0, 5.0], fov: 40 }}
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
            frameloop={inView ? "always" : "demand"}
          >
            <FrameCamera />
            <ambientLight intensity={0.85} color="#cdd8e6" />
            <spotLight position={[3, 6, 5]} angle={0.6} penumbra={0.8} intensity={160} color="#fff3d6" />
            <pointLight position={[2, 2.5, -3]} intensity={35} color="#e9c46a" distance={14} />
            <Model fbx={fbx} />
            {/* frames={1} bakes the soft shadow once instead of 60x per second! */}
            <ContactShadows
              position={[0, 0, 0]}
              opacity={0.55}
              scale={7}
              blur={2.4}
              far={4.5}
              resolution={256}
              frames={1}
              color="#000000"
            />
          </Canvas>
        </CanvasBoundary>
      )}
    </div>
  );
}
