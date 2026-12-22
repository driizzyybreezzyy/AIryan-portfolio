import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, useAnimations, useGLTF } from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";
import * as THREE from "three";
import { site } from "../data/site";
import { getCachedFbx, loadFbxOnce } from "../lib/fbxCache";
import CanvasBoundary from "./CanvasBoundary";

/* ─────────────────────────────────────────────────────────────────────────────
   AIryan FC — the live player, kept on the landing hero.

   Supports fast Draco/WebP .glb (via useGLTF, shared cache with WalkoutScene)
   and legacy .fbx (via shared fbxCache). Bakes ContactShadows once (frames={1}),
   caps dpr, and pauses when scrolled out of view.
   ──────────────────────────────────────────────────────────────────────────── */

function normalizeCharacter(source: THREE.Object3D, targetHeight = 2.1) {
  const clone = SkeletonUtils.clone(source) as THREE.Object3D;
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  box.getSize(size);
  const s = size.y > 0 ? targetHeight / size.y : 1;
  clone.scale.setScalar(s);
  const box2 = new THREE.Box3().setFromObject(clone);
  const center = new THREE.Vector3();
  box2.getCenter(center);
  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= box2.min.y;
  clone.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.frustumCulled = false;
    m.visible = true;
    const ensureOpaque = (mat: THREE.Material) => {
      mat.opacity = 1;
      mat.transparent = false;
      mat.needsUpdate = true;
    };
    if (Array.isArray(m.material)) {
      m.material = m.material.map((mm) => {
        const c = mm.clone();
        ensureOpaque(c);
        return c;
      });
    } else if (m.material) {
      const c = (m.material as THREE.Material).clone();
      ensureOpaque(c);
      m.material = c;
    }
  });
  return clone;
}

function CharacterRig({
  source,
  animations,
  onReady,
}: {
  source: THREE.Object3D;
  animations: THREE.AnimationClip[];
  onReady?: () => void;
}) {
  const group = useRef<THREE.Group>(null);
  const model = useMemo(() => normalizeCharacter(source, 2.1), [source]);

  const { actions, names } = useAnimations(animations, group);
  useEffect(() => {
    const n = names[0];
    const a = n ? actions[n] : null;
    a?.reset().fadeIn(0.25).play();
    // Wait one animation frame after mount so the first rendered frame has the character drawn
    // before gliding the hero card aside.
    const raf = requestAnimationFrame(() => onReady?.());
    return () => {
      cancelAnimationFrame(raf);
      a?.fadeOut(0.15);
    };
  }, [actions, names, onReady]);

  // Gentle turntable sway so it feels alive even between animation beats.
  useFrame((state) => {
    if (group.current) group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.12;
  });

  // Offset the player left of centre so the card (lower-right) sits beside him.
  return (
    <group ref={group} position={[-0.75, 0, 0]}>
      <primitive object={model} />
    </group>
  );
}

function GlbModel({ url, onReady }: { url: string; onReady?: () => void }) {
  const gltf = useGLTF(url);
  return <CharacterRig source={gltf.scene} animations={gltf.animations} onReady={onReady} />;
}

function FbxModel({ url, onReady }: { url: string; onReady?: () => void }) {
  const [fbx, setFbx] = useState<THREE.Object3D | null>(() => getCachedFbx(url));
  useEffect(() => {
    if (fbx) return;
    let active = true;
    loadFbxOnce(url).then((obj) => {
      if (active && obj) setFbx(obj);
    });
    return () => {
      active = false;
    };
  }, [url, fbx]);
  if (!fbx) return null;
  return <CharacterRig source={fbx} animations={fbx.animations} onReady={onReady} />;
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

export default function HeroCharacter({
  ready = false,
  onReady,
}: {
  ready?: boolean;
  onReady?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const modelUrl = site.card.model?.url;
  const [inView, setInView] = useState(true);
  const [enabled] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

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
  const isFbx = /\.fbx(\?|$)/i.test(modelUrl);

  return (
    <div
      className={ready ? "hero-character hero-character--ready" : "hero-character"}
      ref={wrapRef}
      aria-hidden="true"
    >
      <CanvasBoundary fallback={null}>
        <Canvas
          camera={{ position: [0, 1.0, 5.0], fov: 40 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          frameloop={inView ? "always" : "demand"}
        >
          <FrameCamera />
          <ambientLight intensity={0.9} color="#cdd8e6" />
          <spotLight position={[3, 6, 5]} angle={0.6} penumbra={0.8} intensity={160} color="#fff3d6" />
          <pointLight position={[2, 2.5, -3]} intensity={35} color="#e9c46a" distance={14} />
          <Suspense fallback={null}>
            {isFbx ? (
              <FbxModel url={modelUrl} onReady={onReady} />
            ) : (
              <GlbModel url={modelUrl} onReady={onReady} />
            )}
          </Suspense>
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
    </div>
  );
}
