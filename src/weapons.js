import * as THREE from 'three';
import { cloneBlenderModel, WEAPON_VIEW_POSES, getRichWeaponMaterials } from './modelLoader.js';

export const WEAPONS = {
  knife: {
    id: 'knife',
    name: 'Combat Knife',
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
    silenced: false
  };
}

// Shared PBR materials for crisp, unmistakable weapons & hands
function getWeaponMaterials() {
  return {
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.28, metalness: 0.92 }),
    gunMetal: new THREE.MeshStandardMaterial({ color: 0x383f47, roughness: 0.34, metalness: 0.88 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd6dde3, roughness: 0.14, metalness: 0.97 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x854016, roughness: 0.36, metalness: 0.04 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x5d2b0e, roughness: 0.44, metalness: 0.04 }),
    polymer: new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.62, metalness: 0.08 }),
    olive: new THREE.MeshStandardMaterial({ color: 0x2f4924, roughness: 0.52, metalness: 0.06 }),
    tan: new THREE.MeshStandardMaterial({ color: 0x8c7a5c, roughness: 0.6, metalness: 0.05 }),
    lens: new THREE.MeshStandardMaterial({ color: 0x1b6ca8, roughness: 0.06, metalness: 0.55 }),
    sightDot: new THREE.MeshBasicMaterial({ color: 0x8cff9a }),
    sleeve: new THREE.MeshStandardMaterial({ color: 0x2c342b, roughness: 0.86, metalness: 0.0 }),
    glove: new THREE.MeshStandardMaterial({ color: 0x171917, roughness: 0.68, metalness: 0.06 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xd29c7a, roughness: 0.6, metalness: 0.0 }),
    wireRed: new THREE.MeshStandardMaterial({ color: 0xb8221e, roughness: 0.5 }),
    wireYellow: new THREE.MeshStandardMaterial({ color: 0xd9b326, roughness: 0.5 })
  };
}

function addArticulatedHand(parent, m, side, handPos, armPos, armRot) {
  const handGroup = new THREE.Group();
  handGroup.name = side === 'R' ? 'right_hand_group' : 'left_hand_group';

  // Forearm with tactical cuff
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.36, 14), m.sleeve);
  arm.position.set(...armPos);
  arm.rotation.set(...armRot);
  handGroup.add(arm);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.045, 14), m.glove);
  cuff.position.set(handPos[0] + (side === 'R' ? 0.015 : -0.02), handPos[1] - 0.025, handPos[2] + 0.065);
  cuff.rotation.set(1.45, 0, side === 'R' ? -0.15 : 0.45);
  handGroup.add(cuff);

  // Palm + knuckles + individual fingers (fingerless CS 1.6 tactical gloves!)
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.046, 6, 12), m.glove);
  palm.position.set(...handPos);
  palm.rotation.x = Math.PI / 2;
  handGroup.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.036, 5, 8), m.skin);
  thumb.position.set(
    handPos[0] + (side === 'R' ? -0.032 : 0.032),
    handPos[1] + 0.018,
    handPos[2] - 0.025
  );
  thumb.rotation.set(0.9, 0, side === 'R' ? 0.55 : -0.55);
  handGroup.add(thumb);

  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.032, 4, 8), m.skin);
    f.position.set(
      handPos[0] + (side === 'R' ? -0.016 : 0.016),
      handPos[1] - 0.014 + i * 0.004,
      handPos[2] - 0.036 - i * 0.013
    );
    f.rotation.z = side === 'R' ? 1.15 : -1.15;
    handGroup.add(f);
  }

  parent.add(handGroup);
  return handGroup;
}

// Build unmistakable, high-detail first-person weapon viewmodel with articulated hands, moving slide/bolt, and reloadable mag
export function buildViewmodel(weaponId, silenced = false) {
  const root = new THREE.Group();
  const m = getRichWeaponMaterials();
  let muzzleZ = -0.7;
  let muzzleY = -0.14;

  const glb = cloneBlenderModel(weaponId);
  if (glb) {
    root.add(glb);
    const pose = WEAPON_VIEW_POSES[weaponId];
    const [mx, my, mz] = pose ? pose.muzzle : [0.2, muzzleY, -1.0];
    const flash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.95 })
    );
    flash.position.set(mx, my, mz);
    flash.visible = false;
    flash.name = 'muzzle_flash';
    root.add(flash);
    return root;
  }

  // Right shooting hand (always present)
  const isTwoHand = ['ak47', 'm4a1', 'awp', 'mp5'].includes(weaponId);
  addArticulatedHand(root, m, 'R', [0.205, -0.22, -0.35], [0.245, -0.275, -0.16], [1.4, 0, -0.18]);
  if (isTwoHand) {
    addArticulatedHand(root, m, 'L', [0.182, -0.205, -0.70], [0.02, -0.29, -0.46], [1.24, 0, 0.62]);
  } else if (weaponId === 'deagle' || weaponId === 'usp' || weaponId === 'glock') {
    // Support left hand cupping pistol grip
    addArticulatedHand(root, m, 'L', [0.175, -0.235, -0.37], [0.02, -0.32, -0.19], [1.35, 0, 0.55]);
  }

  const gunGroup = new THREE.Group();
  gunGroup.name = 'gun_body';
  root.add(gunGroup);

  if (weaponId === 'ak47') {
    // Iconic AK-47: warm lacquered wood stock & dual handguard, curved banana magazine, gas tube, front sight post
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.34), m.darkSteel);
    receiver.position.set(0.20, -0.165, -0.47);
    gunGroup.add(receiver);

    const dustCover = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 12), m.gunMetal);
    dustCover.rotation.x = Math.PI / 2;
    dustCover.position.set(0.20, -0.128, -0.46);
    gunGroup.add(dustCover);

    // Animated charging handle / bolt
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.045), m.chrome);
    bolt.position.set(0.232, -0.145, -0.50);
    bolt.name = 'moving_bolt';
    gunGroup.add(bolt);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.082, 0.22), m.wood);
    stock.position.set(0.20, -0.19, -0.23);
    stock.rotation.x = 0.12;
    gunGroup.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.052), m.woodDark);
    grip.position.set(0.20, -0.235, -0.38);
    grip.rotation.x = -0.32;
    gunGroup.add(grip);

    const hgLow = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.048, 0.23), m.wood);
    hgLow.position.set(0.20, -0.172, -0.74);
    gunGroup.add(hgLow);

    const hgTop = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.20, 12), m.wood);
    hgTop.rotation.x = Math.PI / 2;
    hgTop.position.set(0.20, -0.136, -0.74);
    gunGroup.add(hgTop);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.36, 12), m.darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.20, -0.155, -0.98);
    gunGroup.add(barrel);

    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.19, 10), m.gunMetal);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0.20, -0.130, -0.89);
    gunGroup.add(gasTube);

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.058, 0.026), m.darkSteel);
    frontSight.position.set(0.20, -0.124, -1.09);
    gunGroup.add(frontSight);

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.045, 10), m.gunMetal);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0.20, -0.155, -1.16);
    gunGroup.add(muzzle);

    // Unmistakable curved banana magazine
    const magGroup = new THREE.Group();
    magGroup.name = 'magazine';
    const mag1 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.064), m.woodDark);
    mag1.position.set(0.20, -0.245, -0.57);
    mag1.rotation.x = -0.24;
    magGroup.add(mag1);
    const mag2 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.11, 0.062), m.woodDark);
    mag2.position.set(0.20, -0.335, -0.61);
    mag2.rotation.x = -0.48;
    magGroup.add(mag2);
    gunGroup.add(magGroup);

    muzzleZ = -1.20;
    muzzleY = -0.155;
  } else if (weaponId === 'm4a1') {
    // Iconic M4A1 Carbine: matte black receiver, unmistakable carry handle, ribbed round handguard, triangular front sight, silencer
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.072, 0.32), m.darkSteel);
    receiver.position.set(0.20, -0.165, -0.47);
    gunGroup.add(receiver);

    // Iconic M4A1 Carry Handle (top bar + front & rear uprights)
    const chTop = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.19), m.gunMetal);
    chTop.position.set(0.20, -0.095, -0.46);
    gunGroup.add(chTop);
    for (const cz of [-0.38, -0.54]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.036, 0.024), m.gunMetal);
      post.position.set(0.20, -0.116, cz);
      gunGroup.add(post);
    }

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.105, 0.05), m.polymer);
    grip.position.set(0.20, -0.235, -0.38);
    grip.rotation.x = -0.28;
    gunGroup.add(grip);

    // Cylindrical ribbed polymer handguard
    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.032, 0.25, 14), m.polymer);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0.20, -0.158, -0.73);
    gunGroup.add(handguard);
    for (let r = 0; r < 6; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.003, 6, 14), m.gunMetal);
      ring.position.set(0.20, -0.158, -0.63 - r * 0.038);
      gunGroup.add(ring);
    }

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.26, 12), m.darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.20, -0.158, -0.95);
    gunGroup.add(barrel);

    // Triangular front sight post
    const fSight = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.064, 4), m.darkSteel);
    fSight.position.set(0.20, -0.122, -0.90);
    gunGroup.add(fSight);

    if (silenced) {
      const sil = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.24, 14), m.gunMetal);
      sil.rotation.x = Math.PI / 2;
      sil.position.set(0.20, -0.158, -1.16);
      gunGroup.add(sil);
      muzzleZ = -1.30;
    } else {
      muzzleZ = -1.10;
    }

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.16, 0.058), m.gunMetal);
    mag.position.set(0.20, -0.265, -0.56);
    mag.rotation.x = -0.14;
    mag.name = 'magazine';
    gunGroup.add(mag);
    muzzleY = -0.158;
  } else if (weaponId === 'awp') {
    // Iconic AWP: British olive-green chassis, heavy sniper barrel, muzzle brake, tall optical scope with blue glass, chrome bolt
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.082, 0.56), m.olive);
    chassis.position.set(0.20, -0.175, -0.52);
    gunGroup.add(chassis);

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.046, 0.28), m.darkSteel);
    receiver.position.set(0.20, -0.132, -0.54);
    gunGroup.add(receiver);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.56, 14), m.darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.20, -0.145, -0.98);
    gunGroup.add(barrel);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.030, 0.068), m.gunMetal);
    brake.position.set(0.20, -0.145, -1.27);
    gunGroup.add(brake);

    // Tall optical scope + mounts + reflective blue lens
    for (const sz of [-0.45, -0.58]) {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.036, 0.022), m.darkSteel);
      mount.position.set(0.20, -0.10, sz);
      gunGroup.add(mount);
    }
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.30, 14), m.darkSteel);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0.20, -0.072, -0.52);
    gunGroup.add(scopeTube);
    const scopeBell = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.021, 0.08, 14), m.gunMetal);
    scopeBell.rotation.x = Math.PI / 2;
    scopeBell.position.set(0.20, -0.072, -0.68);
    gunGroup.add(scopeBell);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.024, 14), m.lens);
    lens.position.set(0.20, -0.072, -0.369);
    gunGroup.add(lens);

    // Chrome bolt handle
    const bolt = new THREE.Group();
    bolt.name = 'moving_bolt';
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.055, 8), m.chrome);
    stem.rotation.z = Math.PI / 2;
    stem.position.set(0.242, -0.135, -0.44);
    bolt.add(stem);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), m.chrome);
    knob.position.set(0.272, -0.135, -0.44);
    bolt.add(knob);
    gunGroup.add(bolt);

    muzzleZ = -1.32;
    muzzleY = -0.145;
  } else if (weaponId === 'deagle') {
    // Iconic Desert Eagle .50: gleaming brushed chrome heavy slide, ventilated rib, black grip
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.052, 0.27), m.chrome);
    slide.position.set(0.20, -0.152, -0.49);
    slide.name = 'moving_bolt';
    gunGroup.add(slide);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, 0.24), m.gunMetal);
    frame.position.set(0.20, -0.184, -0.48);
    gunGroup.add(frame);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.115, 0.062), m.polymer);
    grip.position.set(0.20, -0.228, -0.39);
    grip.rotation.x = -0.24;
    gunGroup.add(grip);

    // Glowing tritium 3-dot rear sights
    for (const sx of [0.188, 0.212]) {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.005, 0.005), m.sightDot);
      dot.position.set(sx, -0.123, -0.36);
      gunGroup.add(dot);
    }
    muzzleZ = -0.64;
    muzzleY = -0.152;
  } else if (weaponId === 'usp' || weaponId === 'glock') {
    const isUsp = weaponId === 'usp';
    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.042, 0.22),
      isUsp ? m.darkSteel : m.gunMetal
    );
    slide.position.set(0.20, -0.156, -0.46);
    slide.name = 'moving_bolt';
    gunGroup.add(slide);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.033, 0.024, 0.20),
      isUsp ? m.polymer : m.tan
    );
    frame.position.set(0.20, -0.182, -0.45);
    gunGroup.add(frame);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.033, 0.105, 0.054), isUsp ? m.polymer : m.tan);
    grip.position.set(0.20, -0.222, -0.38);
    grip.rotation.x = -0.22;
    gunGroup.add(grip);

    for (const sx of [0.19, 0.21]) {
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), m.sightDot);
      dot.position.set(sx, -0.133, -0.355);
      gunGroup.add(dot);
    }

    if (isUsp && silenced) {
      const sil = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.19, 12), m.darkSteel);
      sil.rotation.x = Math.PI / 2;
      sil.position.set(0.20, -0.154, -0.66);
      gunGroup.add(sil);
      muzzleZ = -0.78;
    } else {
      muzzleZ = -0.59;
    }
    muzzleY = -0.156;
  } else if (weaponId === 'mp5') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.068, 0.34), m.darkSteel);
    body.position.set(0.20, -0.165, -0.48);
    gunGroup.add(body);
    const hg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.19, 12), m.polymer);
    hg.rotation.x = Math.PI / 2;
    hg.position.set(0.20, -0.166, -0.68);
    gunGroup.add(hg);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 10), m.gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0.20, -0.160, -0.79);
    gunGroup.add(barrel);
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 12), m.darkSteel);
    hood.position.set(0.20, -0.136, -0.78);
    gunGroup.add(hood);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.17, 0.038), m.darkSteel);
    mag.position.set(0.20, -0.265, -0.56);
    mag.rotation.x = -0.28;
    mag.name = 'magazine';
    gunGroup.add(mag);
    muzzleZ = -0.87;
    muzzleY = -0.160;
  } else if (weaponId === 'knife') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.12, 12), m.polymer);
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0.20, -0.195, -0.38);
    gunGroup.add(handle);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.044), m.darkSteel);
    guard.position.set(0.20, -0.195, -0.44);
    gunGroup.add(guard);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.038, 0.24), m.chrome);
    blade.position.set(0.19, -0.182, -0.56);
    blade.rotation.y = 0.16;
    gunGroup.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.06, 4), m.chrome);
    tip.rotation.x = -Math.PI / 2;
    tip.position.set(0.172, -0.182, -0.70);
    gunGroup.add(tip);
    muzzleZ = -0.6;
  } else if (weaponId === 'c4') {
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.12), m.olive);
    brick.position.set(0.14, -0.20, -0.45);
    gunGroup.add(brick);
    const keypad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.07), m.gunMetal);
    keypad.position.set(0.14, -0.15, -0.45);
    gunGroup.add(keypad);
    const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 6, 14), m.wireRed);
    w1.position.set(0.10, -0.19, -0.45);
    w1.rotation.y = Math.PI / 2;
    gunGroup.add(w1);
    const w2 = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.005, 6, 14), m.wireYellow);
    w2.position.set(0.18, -0.19, -0.45);
    w2.rotation.y = Math.PI / 2;
    gunGroup.add(w2);
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.01, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2222 })
    );
    led.position.set(0.17, -0.14, -0.48);
    led.name = 'c4_led';
    gunGroup.add(led);
  }

  // Muzzle flash star
  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.95 })
  );
  flash.position.set(0.2, muzzleY, muzzleZ);
  flash.visible = false;
  flash.name = 'muzzle_flash';
  root.add(flash);

  return root;
}
