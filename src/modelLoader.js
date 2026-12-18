import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Loads Blender-generated PBR .glb models from ./models/ when available (built on Mac via install-mac.sh)
// Falls back cleanly to high-detail procedural PBR models when .glb files are not present.
const loader = new GLTFLoader();
const cache = new Map();

const ASSET_KEYS = [
  'ak47', 'm4a1', 'awp', 'deagle', 'usp', 'glock', 'mp5', 'knife', 'c4',
  'ct_soldier', 't_soldier'
];

export async function preloadBlenderModels() {
  await Promise.allSettled(
    ASSET_KEYS.map(
      (key) =>
        new Promise((resolve) => {
          loader.load(
            `./models/${key}.glb`,
            (gltf) => {
              gltf.scene.traverse((obj) => {
                if (obj.isMesh) {
                  obj.castShadow = true;
                  obj.receiveShadow = true;
                }
              });
              cache.set(key, gltf.scene);
              resolve(true);
            },
            undefined,
            () => resolve(false)
          );
        })
    )
  );
  return cache.size;
}

export function cloneBlenderModel(key) {
  const src = cache.get(key);
  if (!src) return null;
  const clone = src.clone(true);
  return clone;
}
