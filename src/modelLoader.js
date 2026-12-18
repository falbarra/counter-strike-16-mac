import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { weaponTextureSets } from './WeaponTextures.js';
import { applyCloth } from './Cloth.js';

const loader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();
const weaponCache = new Map();
const botCache = new Map();
let worldRifleTemplate = null;
let skinTexCache = null;
let faceMatCache = null;

export const BOT_VARIANTS = ['mask', 'wrap', 'mask_cap', 'wrap_goggles'];

export const WEAPON_VIEW_POSES = {
  ak47: { pos: [0.27, -0.15, -0.36], rot: [0.02, 0.02, 0.03], scale: 1.0, muzzle: [0.22, -0.10, -1.02] },
  awp: { pos: [0.25, -0.165, -0.42], rot: [0.03, 0.10, 0.03], scale: 1.0, muzzle: [0.17, -0.10, -1.25] },
  knife: { pos: [0.20, -0.14, -0.35], rot: [1.112, 0.582, 0.999], scale: 1.0, muzzle: [0.18, -0.14, -0.60] },
  c4: { pos: [0.14, -0.18, -0.38], rot: [0.25, -0.25, 0.0], scale: 0.95, muzzle: [0.14, -0.18, -0.45] }
};

export function getSkinTexture() {
  if (!skinTexCache) {
    skinTexCache = texLoader.load('./textures/skin.jpg');
    skinTexCache.wrapS = THREE.RepeatWrapping;
    skinTexCache.wrapT = THREE.RepeatWrapping;
    skinTexCache.repeat.set(2, 2);
    skinTexCache.colorSpace = THREE.SRGBColorSpace;
    skinTexCache.anisotropy = 8;
  }
  return skinTexCache;
}

export function getFaceMaterial() {
  if (!faceMatCache) {
    const faceTex = texLoader.load('./textures/face.jpg');
    faceTex.colorSpace = THREE.SRGBColorSpace;
    faceTex.anisotropy = 8;
    faceMatCache = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.62,
      metalness: 0.02,
      envMapIntensity: 0.5
    });
  }
  return faceMatCache;
}

function applySet(m, set, { color, roughness = 1, metalness, normalScale } = {}) {
  if (!set) return;
  if (set.map) m.map = set.map;
  if (set.normalMap) {
    m.normalMap = set.normalMap;
    const ns = normalScale ?? set.normalScale ?? 0.6;
    m.normalScale.set(ns, ns);
  }
  if (set.roughnessMap) m.roughnessMap = set.roughnessMap;
  if (set.emissiveMap) {
    m.emissiveMap = set.emissiveMap;
    m.emissive = new THREE.Color(0xffffff);
    m.emissiveIntensity = 0.7;
  }
  if (color) m.color.setRGB(...color);
  m.roughness = roughness;
  if (metalness !== undefined) m.metalness = metalness;
  m.needsUpdate = true;
}

function dressWeaponMaterials(root) {
  const tex = weaponTextureSets();
  const skinMap = getSkinTexture();
  const done = new Map();

  root.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material;
    if (!done.has(src)) {
      const m = src.clone();
      const n = (m.name || '').toLowerCase();
      m.vertexColors = false; // COLOR_0 is an edge-wear mask, not a color tint!
      if (/wood/.test(n)) {
        applySet(m, tex.wood, { color: [1, 1, 1], roughness: 0.62, metalness: 0.0, normalScale: 0.85 });
      } else if (/bakelite/.test(n)) {
        applySet(m, tex.bakelite, { color: [1, 1, 1], roughness: 0.36, metalness: 0.0 });
      } else if (/awp_green|green/.test(n)) {
        applySet(m, tex.polymer, { color: [0.22, 0.34, 0.17], roughness: 0.72, metalness: 0.05, normalScale: 0.55 });
      } else if (/scope_glass|lens/.test(n)) {
        applySet(m, tex.lens, { color: [1, 1, 1], roughness: 0.06, metalness: 0.55 });
      } else if (/knife_edge|blade/.test(n)) {
        applySet(m, tex.steel, { color: [0.82, 0.85, 0.90], roughness: 0.20, metalness: 0.96, normalScale: 0.4 });
      } else if (/glove_palm/.test(n)) {
        applySet(m, tex.leather, { color: [0.26, 0.22, 0.19], roughness: 0.74, metalness: 0.02, normalScale: 0.8 });
      } else if (/glove/.test(n)) {
        applySet(m, tex.fabric, { color: [0.22, 0.24, 0.22], roughness: 0.85, metalness: 0.02, normalScale: 0.75 });
      } else if (/sleeve/.test(n)) {
        applySet(m, tex.ripstop, { color: [0.28, 0.32, 0.25], roughness: 0.90, metalness: 0.0, normalScale: 0.8 });
      } else if (/skin/.test(n)) {
        m.map = skinMap;
        m.normalMap = tex.speckle.normalMap;
        m.normalScale.set(0.18, 0.18);
        m.color.setRGB(1.0, 0.95, 0.92);
        m.roughness = 0.58;
        m.metalness = 0.0;
      } else if (/steel_light/.test(n)) {
        applySet(m, tex.steel, { color: [0.32, 0.34, 0.37], roughness: 0.42, metalness: 0.90, normalScale: 0.55 });
      } else if (/steel/.test(n)) {
        applySet(m, tex.steel, { color: [0.16, 0.18, 0.21], roughness: 0.38, metalness: 0.90, normalScale: 0.55 });
      } else if (/black|rubber|polymer/.test(n)) {
        applySet(m, tex.polymer, { color: [0.11, 0.12, 0.13], roughness: 0.65, metalness: 0.25, normalScale: 0.55 });
      }
      m.envMapIntensity = 1.05;
      m.needsUpdate = true;
      done.set(src, m);
    }
    o.material = done.get(src);
  });
}

export function getRichWeaponMaterials() {
  const tex = weaponTextureSets();
  const skinMap = getSkinTexture();
  const make = (set, opts) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2, envMapIntensity: 1.0 });
    applySet(m, set, opts);
    return m;
  };
  const skinMat = new THREE.MeshStandardMaterial({
    map: skinMap,
    normalMap: tex.speckle.normalMap,
    normalScale: new THREE.Vector2(0.18, 0.18),
    color: 0xfff2ea,
    roughness: 0.58,
    metalness: 0.0
  });
  return {
    darkSteel: make(tex.steel, { color: [0.16, 0.18, 0.21], roughness: 0.36, metalness: 0.92, normalScale: 0.55 }),
    gunMetal: make(tex.steel, { color: [0.30, 0.33, 0.37], roughness: 0.40, metalness: 0.88, normalScale: 0.55 }),
    chrome: make(tex.steel, { color: [0.85, 0.88, 0.92], roughness: 0.16, metalness: 0.97, normalScale: 0.3 }),
    wood: make(tex.wood, { color: [1, 1, 1], roughness: 0.58, metalness: 0.0, normalScale: 0.85 }),
    woodDark: make(tex.bakelite, { color: [0.9, 0.85, 0.8], roughness: 0.4, metalness: 0.0 }),
    polymer: make(tex.polymer, { color: [0.12, 0.13, 0.14], roughness: 0.65, metalness: 0.15, normalScale: 0.55 }),
    olive: make(tex.polymer, { color: [0.22, 0.34, 0.17], roughness: 0.70, metalness: 0.05, normalScale: 0.55 }),
    tan: make(tex.polymer, { color: [0.55, 0.48, 0.36], roughness: 0.65, metalness: 0.05, normalScale: 0.5 }),
    lens: make(tex.lens, { color: [1, 1, 1], roughness: 0.06, metalness: 0.55 }),
    sightDot: new THREE.MeshBasicMaterial({ color: 0x8cff9a }),
    sleeve: make(tex.ripstop, { color: [0.28, 0.32, 0.25], roughness: 0.90, metalness: 0.0, normalScale: 0.8 }),
    glove: make(tex.fabric, { color: [0.22, 0.24, 0.22], roughness: 0.82, metalness: 0.04, normalScale: 0.75 }),
    skin: skinMat,
    wireRed: new THREE.MeshStandardMaterial({ color: 0xb8221e, roughness: 0.5 }),
    wireYellow: new THREE.MeshStandardMaterial({ color: 0xd9b326, roughness: 0.5 })
  };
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
  const matMap = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    if (!matMap.has(o.material)) {
      const m = o.material.clone();
      m.userData = {};
      m.envMapIntensity = 0.6;
      applyCloth(m, { weave: 0.0, dust: 0.22, ct: isCT ? 1 : 0 });
      matMap.set(o.material, m);
    }
    o.material = matMap.get(o.material);
  });

  const box = new THREE.Box3().setFromObject(model);
  const h = box.max.y - box.min.y;
  if (h > 0.2) {
    model.scale.setScalar(1.78 / h);
  }

  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of entry.clips) {
    actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
  }

  return { model, mixer, actions };
}
