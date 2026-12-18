import * as THREE from 'three';
import { cloneBlenderModel } from './modelLoader.js';

export const WEAPONS = {
  knife: {
    id: 'knife',
    name: 'Knife',
    slot: 3,
    price: 0,
    team: 'ALL',
    damage: 45,
    altDamage: 85,
    headMult: 1.8,
    armorPen: 0.85,
    rpm: 130,
    auto: true,
    clipSize: 0,
    maxReserve: 0,
    reloadTime: 0,
    moveSpeed: 6.9,
    baseSpread: 0,
    moveSpread: 0,
    recoilPitch: 0,
    recoilYaw: 0,
    range: 2.6,
    killReward: 1500
  },
  usp: {
    id: 'usp',
    name: 'USP .45 Tactical',
    slot: 2,
    price: 500,
    team: 'ALL',
    damage: 34,
    headMult: 3.8,
    armorPen: 0.55,
    rpm: 340,
    auto: false,
    clipSize: 12,
    maxReserve: 100,
    reloadTime: 1.9,
    moveSpeed: 6.6,
    baseSpread: 0.008,
    moveSpread: 0.028,
    recoilPitch: 0.018,
    recoilYaw: 0.006,
    hasSilencer: true,
    range: 95,
    killReward: 300
  },
  glock: {
    id: 'glock',
    name: 'Glock-18',
    slot: 2,
    price: 400,
    team: 'ALL',
    damage: 25,
    headMult: 3.6,
    armorPen: 0.48,
    rpm: 400,
    auto: false,
    clipSize: 20,
    maxReserve: 120,
    reloadTime: 1.8,
    moveSpeed: 6.6,
    baseSpread: 0.01,
    moveSpread: 0.024,
    recoilPitch: 0.014,
    recoilYaw: 0.007,
    range: 90,
    killReward: 300
  },
  deagle: {
    id: 'deagle',
    name: 'Desert Eagle .50',
    slot: 2,
    price: 650,
    team: 'ALL',
    damage: 54,
    headMult: 4.0,
    armorPen: 0.9,
    rpm: 230,
    auto: false,
    clipSize: 7,
    maxReserve: 35,
    reloadTime: 2.1,
    moveSpeed: 6.5,
    baseSpread: 0.006,
    moveSpread: 0.052,
    recoilPitch: 0.042,
    recoilYaw: 0.012,
    range: 110,
    killReward: 300
  },
  mp5: {
    id: 'mp5',
    name: 'MP5 Navy',
    slot: 1,
    price: 1500,
    team: 'ALL',
    damage: 26,
    headMult: 3.2,
    armorPen: 0.58,
    rpm: 750,
    auto: true,
    clipSize: 30,
    maxReserve: 120,
    reloadTime: 2.2,
    moveSpeed: 6.5,
    baseSpread: 0.014,
    moveSpread: 0.025,
    recoilPitch: 0.014,
    recoilYaw: 0.011,
    range: 80,
    killReward: 600
  },
  ak47: {
    id: 'ak47',
    name: 'CV-47 (AK-47)',
    slot: 1,
    price: 2500,
    team: 'ALL',
    damage: 36,
    headMult: 4.0,
    armorPen: 0.78,
    rpm: 600,
    auto: true,
    clipSize: 30,
    maxReserve: 90,
    reloadTime: 2.4,
    moveSpeed: 5.95,
    baseSpread: 0.005,
    moveSpread: 0.068,
    recoilPitch: 0.028,
    recoilYaw: 0.018,
    sprayPattern: [0, 0, 0.2, 0.5, 0.9, 1.1, 0.8, -0.4, -1.0, -1.2, -0.7, 0.3, 0.9, 1.1, -0.5],
    range: 130,
    killReward: 300
  },
  m4a1: {
    id: 'm4a1',
    name: 'Maverick M4A1',
    slot: 1,
    price: 3100,
    team: 'ALL',
    damage: 33,
    headMult: 3.8,
    armorPen: 0.72,
    rpm: 666,
    auto: true,
    clipSize: 30,
    maxReserve: 90,
    reloadTime: 2.3,
    moveSpeed: 6.1,
    baseSpread: 0.004,
    moveSpread: 0.056,
    recoilPitch: 0.022,
    recoilYaw: 0.013,
    hasSilencer: true,
    sprayPattern: [0, 0, 0.1, 0.35, 0.7, 0.8, 0.4, -0.5, -0.8, -0.7, 0.2, 0.7, 0.6, -0.4, -0.6],
    range: 130,
    killReward: 300
  },
  awp: {
    id: 'awp',
    name: 'Magnum Sniper (AWP)',
    slot: 1,
    price: 4750,
    team: 'ALL',
    damage: 115,
    headMult: 4.0,
    armorPen: 0.98,
    rpm: 42,
    auto: false,
    clipSize: 10,
    maxReserve: 30,
    reloadTime: 3.2,
    moveSpeed: 5.3,
    baseSpread: 0.001,
    unscopedSpread: 0.075,
    moveSpread: 0.09,
    recoilPitch: 0.075,
    recoilYaw: 0.015,
    hasScope: true,
    range: 180,
    killReward: 300
  },
  c4: {
    id: 'c4',
    name: 'C4 Explosive',
    slot: 5,
    price: 0,
    team: 'T',
    damage: 0,
    headMult: 1,
    armorPen: 0,
    rpm: 60,
    auto: false,
    clipSize: 0,
    maxReserve: 0,
    reloadTime: 0,
    moveSpeed: 6.7,
    baseSpread: 0,
    moveSpread: 0,
    recoilPitch: 0,
    recoilYaw: 0,
    range: 0,
    killReward: 0
  }
};

export function createWeaponInstance(weaponId) {
  const def = WEAPONS[weaponId];
  return {
    id: def.id,
    ammo: def.clipSize,
    reserve: def.maxReserve,
    silenced: def.id === 'm4a1' || def.id === 'usp' ? false : false
  };
}

// Build realistic PBR CS 1.6 first-person viewmodel (prefers Blender .glb when present)
export function buildViewmodel(weaponId, silenced = false) {
  const root = new THREE.Group();
  let muzzleZ = -0.68;
  let muzzleY = -0.14;

  const glb = cloneBlenderModel(weaponId);
  if (glb) {
    root.add(glb);
    if (silenced && (weaponId === 'm4a1' || weaponId === 'usp')) {
      const silMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.35, metalness: 0.85 });
      const sil = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.2, 12), silMat);
      sil.rotation.x = Math.PI / 2;
      sil.position.set(0.2, -0.155, weaponId === 'm4a1' ? -1.12 : -0.68);
      root.add(sil);
      muzzleZ = weaponId === 'm4a1' ? -1.24 : -0.8;
    } else {
      muzzleZ = weaponId === 'awp' ? -1.22 : (weaponId === 'ak47' || weaponId === 'm4a1' ? -1.08 : -0.64);
    }
    const flash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.95 })
    );
    flash.position.set(0.2, muzzleY, muzzleZ);
    flash.visible = false;
    flash.name = 'muzzle_flash';
    root.add(flash);
    return root;
  }

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x202328, roughness: 0.34, metalness: 0.88 });
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x3f454d, roughness: 0.38, metalness: 0.84 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x76411b, roughness: 0.46, metalness: 0.04 });
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x33472b, roughness: 0.54, metalness: 0.08 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1d201c, roughness: 0.72, metalness: 0.05 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x353c31, roughness: 0.86, metalness: 0.0 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd4, roughness: 0.18, metalness: 0.95 });

  // Sculpted cylindrical forearm + gloved hand (no blocky cubes!)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.36, 14), sleeveMat);
  arm.position.set(0.24, -0.26, -0.17);
  arm.rotation.set(1.42, 0.0, -0.16);
  root.add(arm);

  const hand = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.048, 6, 12), gloveMat);
  hand.position.set(0.205, -0.215, -0.35);
  hand.rotation.x = Math.PI / 2;
  root.add(hand);

  if (weaponId === 'ak47' || weaponId === 'm4a1' || weaponId === 'awp' || weaponId === 'mp5') {
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.044, 0.34, 14), sleeveMat);
    leftArm.position.set(0.04, -0.28, -0.48);
    leftArm.rotation.set(1.26, 0.0, 0.56);
    root.add(leftArm);
    const leftHand = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.05, 6, 12), gloveMat);
    leftHand.position.set(0.185, -0.205, -0.70);
    leftHand.rotation.x = Math.PI / 2;
    root.add(leftHand);
  }

  muzzleZ = -0.68;
  muzzleY = -0.14;

  if (weaponId === 'knife') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.12), darkMetal);
    handle.position.set(0.2, -0.2, -0.36);
    root.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.24), bladeMat);
    blade.position.set(0.18, -0.17, -0.52);
    blade.rotation.y = 0.2;
    root.add(blade);
    muzzleZ = -0.6;
  } else if (weaponId === 'c4') {
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), oliveMat);
    brick.position.set(0.14, -0.2, -0.44);
    root.add(brick);
    const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.07), gunMetal);
    keypad.position.set(0.14, -0.145, -0.44);
    root.add(keypad);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.02, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xff2222 })
    );
    led.position.set(0.17, -0.14, -0.47);
    led.name = 'c4_led';
    root.add(led);
  } else if (weaponId === 'usp' || weaponId === 'glock' || weaponId === 'deagle') {
    const isDeagle = weaponId === 'deagle';
    const slideMat = isDeagle ? bladeMat : darkMetal;
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.058, isDeagle ? 0.28 : 0.22), slideMat);
    slide.position.set(0.2, -0.16, -0.44);
    root.add(slide);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.065), darkMetal);
    grip.position.set(0.2, -0.22, -0.36);
    grip.rotation.x = 0.25;
    root.add(grip);
    if (silenced && weaponId === 'usp') {
      const sil = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), darkMetal);
      sil.rotation.x = Math.PI / 2;
      sil.position.set(0.2, -0.155, -0.63);
      root.add(sil);
      muzzleZ = -0.74;
    } else {
      muzzleZ = -0.58;
    }
  } else if (weaponId === 'ak47') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.36), darkMetal);
    body.position.set(0.2, -0.17, -0.46);
    root.add(body);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.072, 0.22), woodMat);
    handguard.position.set(0.2, -0.17, -0.71);
    root.add(handguard);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.28, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.2, -0.155, -0.92);
    root.add(barrel);
    // Iconic curved AK magazine
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.065), woodMat);
    mag.position.set(0.2, -0.26, -0.56);
    mag.rotation.x = 0.32;
    root.add(mag);
    muzzleZ = -1.08;
  } else if (weaponId === 'm4a1') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.085, 0.36), darkMetal);
    body.position.set(0.2, -0.17, -0.46);
    root.add(body);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), gunMetal);
    handle.position.set(0.2, -0.11, -0.44);
    root.add(handle);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.068, 0.22), gunMetal);
    rail.position.set(0.2, -0.168, -0.71);
    root.add(rail);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, silenced ? 0.38 : 0.24, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.2, -0.16, silenced ? -0.98 : -0.9);
    root.add(barrel);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.06), gunMetal);
    mag.position.set(0.2, -0.25, -0.55);
    mag.rotation.x = 0.15;
    root.add(mag);
    muzzleZ = silenced ? -1.18 : -1.04;
  } else if (weaponId === 'mp5') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.32), darkMetal);
    body.position.set(0.2, -0.17, -0.44);
    root.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.2, -0.165, -0.66);
    root.add(barrel);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.042), darkMetal);
    mag.position.set(0.2, -0.25, -0.52);
    mag.rotation.x = 0.25;
    root.add(mag);
    muzzleZ = -0.76;
  } else if (weaponId === 'awp') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.09, 0.44), oliveMat);
    stock.position.set(0.2, -0.18, -0.48);
    root.add(stock);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.48, 8), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.2, -0.155, -0.92);
    root.add(barrel);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.24, 8), darkMetal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0.2, -0.105, -0.48);
    root.add(scope);
    muzzleZ = -1.18;
  }

  // Muzzle flash star
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd25a,
    transparent: true,
    opacity: 0.95
  });
  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), flashMat);
  flash.position.set(0.2, muzzleY, muzzleZ);
  flash.visible = false;
  flash.name = 'muzzle_flash';
  root.add(flash);

  return root;
}
