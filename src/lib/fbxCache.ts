import * as THREE from "three";
import { FBXLoader } from "three-stdlib";

/* Shared single-flight cache for FBX character models.
   Both WalkoutScene and HeroCharacter import from here so the 3D asset is
   downloaded and parsed AT MOST ONCE per session (never twice). */

const cache = new Map<string, Promise<THREE.Object3D | null>>();
const resolved = new Map<string, THREE.Object3D>();

export function getCachedFbx(url: string): THREE.Object3D | null {
  return resolved.get(url) ?? null;
}

export function loadFbxOnce(url: string): Promise<THREE.Object3D | null> {
  const existing = cache.get(url);
  if (existing) return existing;

  const p = new FBXLoader()
    .loadAsync(url)
    .then((obj) => {
      // Optimize embedded textures once so GPU uploads stay lightweight.
      obj.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat) continue;
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map) {
            std.map.anisotropy = 2;
            std.map.generateMipmaps = true;
          }
        }
      });
      resolved.set(url, obj);
      return obj;
    })
    .catch(() => null);

  cache.set(url, p);
  return p;
}
