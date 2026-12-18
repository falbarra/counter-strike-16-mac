import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { weaponTextureSets } from './WeaponTextures.js';
import { applyCloth } from './Cloth.js';

const loader = new GLTFLoader();
const weaponCache = new Map();
const botCache = new Map();
let worldRifleTemplate = null;

export const BOT_VARIANTS = ['mask', 'wrap', 'mask_cap', 'wrap_goggles'];

// Exact camera-space viewmodel poses for the Blender-authored GLB weapons
export const WEAPON_VIEW_POSES = {
  ak47: { pos: [0.27, -0.15, -0.36], rot: [0.02, 0.02, 0.03], scale: 1.0, muzzle: [0.22, -0.10, -1.02] },
  awp: { pos: [0.25, -0.165, -0.42], rot: [0.03, 0.10, 0.03], scale: 1.0, muzzle: [0.17, -0.10, -1.25] },
  knife: { pos: [0.20, -0.14, -0.35], rot: [1.112, 0.582, 0.999], scale: 1.0, muzzle: [0.18, -0.14, -0.60] },
  c4: { pos: [0.14, -0.18, -0.38], rot: [0.25, -0.25, 0.0], scale: 0.95, muzzle: [0.14, -0.18, -0.45] }
};

function dressWeaponMaterials(root) {
  const tex = weaponTextureSets();
  const done = new Map();

  root.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material;
    if (!done.has(src)) {
      const m = src.clone();
      const n = (m.name || '').toLowerCase();
      m.vertexColors = false; // COLOR_0 is an edge-wear mask, not a color tint!
      if (/wood/.test(n)) {
        m.map = tex.wood.map;
        m.normalMap = tex.wood.normalMap;
        m.color.setRGB(1, 1, 1);
        m.roughness = 0.52;
        m.metalness = 0.0;
      } else if (/bakelite/.test(n)) {
        m.map = tex.bakelite.map;
        m.color.setRGB(1, 1, 1);
        m.roughness = 0.36;
        m.metalness = 0.0;
      } else if (/awp_green|green/.test(n)) {
        m.map = tex.speckle.map;
        m.color.setRGB(0.18, 0.28, 0.14);
        m.roughness = 0.55;
        m.metalness = 0.05;
      } else if (/scope_glass|lens/.test(n)) {
        m.color.setRGB(0.08, 0.25, 0.42);
        m.roughness = 0.06;
        m.metalness = 0.55;
      } else if (/knife_edge|blade/.test(n)) {
        m.map = tex.steel.map;
        m.color.setRGB(0.75, 0.78, 0.82);
        m.roughness = 0.18;
        m.metalness = 0.95;
      } else if (/glove_palm/.test(n)) {
        m.map = tex.leather?.map || tex.speckle.map;
        m.color.setRGB(0.16, 0.14, 0.12);
        m.roughness = 0.65;
        m.metalness = 0.02;
      } else if (/glove/.test(n)) {
        m.map = tex.glove?.map || tex.speckle.map;
        m.color.setRGB(0.12, 0.13, 0.12);
        m.roughness = 0.75;
        m.metalness = 0.02;
      } else if (/sleeve/.test(n)) {
        m.map = tex.sleeve?.map || tex.speckle.map;
        m.color.setRGB(0.22, 0.25, 0.20);
        m.roughness = 0.88;
        m.metalness = 0.0;
      } else if (/skin/.test(n)) {
        m.color.setRGB(0.68, 0.48, 0.36);
        m.roughness = 0.62;
        m.metalness = 0.0;
      } else if (/steel_light/.test(n)) {
        m.map = tex.steel.map;
        m.color.setRGB(0.24, 0.25, 0.27);
        m.roughness = 0.38;
        m.metalness = 0.88;
      } else if (/steel/.test(n)) {
        m.map = tex.steel.map;
        m.color.setRGB(0.12, 0.13, 0.15);
        m.roughness = 0.36;
        m.metalness = 0.88;
      } else if (/black|rubber|polymer/.test(n)) {
        m.map = tex.speckle.map;
        m.color.setRGB(0.08, 0.085, 0.09);
        m.roughness = 0.58;
        m.metalness = 0.25;
      }
      m.envMapIntensity = 0.9;
      m.needsUpdate = true;
      done.set(src, m);
    }
    o.material = done.get(src);
  });
}

export async function preloadBlenderModels() {
  const weaponKeys = ['ak47', 'awp', 'knife', 'c4'];
  const jobs = [];

  for (const key of weaponKeys) {
    jobs.push(
      loader.loadAsync(`./models/${key}.glb`).then((gltf) => {
        dressWeaponMaterials(gltf.scene);
        weaponCache.set(key, gltf.scene);
        if (key === 'ak47') {
          const worldAk = gltf.scene.clone(true);
          for (const n of ['HandR', 'ArmR', 'HandL', 'ArmL']) {
            worldAk.getObjectByName(n)?.removeFromParent();
          }
          worldRifleTemplate = worldAk;
        }
      }).catch(() => {})
    );
  }

  for (const v of BOT_VARIANTS) {
    jobs.push(
      loader.loadAsync(`./models/bot_${v}.glb`).then((gltf) => {
        gltf.scene.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
            o.frustumCulled = false;
          }
        });
        botCache.set(v, { scene: gltf.scene, clips: gltf.animations || [] });
      }).catch(() => {})
    );
  }

  await Promise.allSettled(jobs);
  return weaponCache.size + botCache.size;
}

export function cloneBlenderModel(key) {
  const src = weaponCache.get(key);
  if (!src) return null;
  const clone = src.clone(true);
  const pose = WEAPON_VIEW_POSES[key];
  if (pose) {
    clone.position.set(...pose.pos);
    clone.rotation.set(...pose.rot);
    clone.scale.setScalar(pose.scale);
  }
  return clone;
}

export function cloneWorldRifle() {
  if (!worldRifleTemplate) return null;
  return worldRifleTemplate.clone(true);
}

export function cloneSkinnedBot(variant, isCT) {
  const entry = botCache.get(variant) || botCache.values().next().value;
  if (!entry) return null;

  const model = SkeletonUtils.clone(entry.scene);
  // Apply CT navy-blue / T desert Cloth shader
  const matMap = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    if (!matMap.has(o.material)) {
      const m = o.material.clone();
      m.userData = {};
      m.envMapIntensity = 0.45;
      applyCloth(m, { weave: 0.0, dust: 0.25, ct: isCT ? 1 : 0 });
      matMap.set(o.material, m);
    }
    o.material = matMap.get(o.material);
  });

  // Normalize height to ~1.78m standing soldier
  const box = new THREE.Box3().setFromObject(model);
  const h = box.max.y - box.min.y;
  if (h > 0.2) {
    const s = 1.78 / h;
    model.scale.setScalar(s);
  }

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of entry.clips) {
    actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
  }

  return { model, mixer, actions };
}
