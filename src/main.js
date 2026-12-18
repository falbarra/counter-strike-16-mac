import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createMaterials, createDesertSky } from './textures.js';
import { buildDust2Map } from './mapDust2.js';
import { createPlayerPhysics, stepPlayerPhysics } from './physics.js';
import { WEAPONS, createWeaponInstance, buildViewmodel } from './weapons.js';
import { createBots, resetBotsForRound, updateBots, upgradeBotsToSkinned } from './bots.js';
import { sound } from './audio.js';
import { HudController } from './hud.js';
import { preloadBlenderModels } from './modelLoader.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd2bfa0);
scene.fog = new THREE.FogExp2(0xd6c3a4, 0.0055);
createDesertSky(scene);

// Real PBR IBL environment reflections for steel guns, scopes, visors, and barrels
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 240);
scene.add(camera);

// Dynamic muzzle flash point light + dedicated FP hand/weapon fill light so skin & steel textures pop
const muzzleLight = new THREE.PointLight(0xffb84d, 0, 8, 2);
muzzleLight.position.set(0.25, -0.1, -0.9);
camera.add(muzzleLight);

const fpFillLight = new THREE.PointLight(0xfff4e4, 1.25, 2.4, 1.5);
fpFillLight.position.set(-0.22, 0.25, 0.15);
camera.add(fpFillLight);

// Realistic Dust2 Middle-Eastern daylight + cool sky bounce
const hemi = new THREE.HemisphereLight(0xdbe8ff, 0x8d724c, 0.85);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 1.75);
sun.position.set(42, 64, 28);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.camera.left = -64;
sun.shadow.camera.right = 64;
sun.shadow.camera.top = 64;
sun.shadow.camera.bottom = -64;
scene.add(sun);

const materials = createMaterials();
const map = buildDust2Map(scene, materials);
const hud = new HudController();
const raycaster = new THREE.Raycaster();

// Preload real Blender .glb weapons & skinned animated soldiers
preloadBlenderModels().then((count) => {
  if (count > 0 && started) {
    rebuildViewmodel();
    upgradeBotsToSkinned(scene, bots);
  }
});

// Visual FX pools (tracers, hit decals, ejecting brass shells, dust puffs)
const tracers = [];
const impacts = [];
const shells = [];
const puffs = [];
const impactGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
const impactMat = new THREE.MeshBasicMaterial({ color: 0x1e1913 });
const bloodMat = new THREE.MeshBasicMaterial({ color: 0x990e0e });
const shellGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.032, 6);
const shellMat = new THREE.MeshStandardMaterial({ color: 0xd9a838, roughness: 0.25, metalness: 0.92 });
const puffGeo = new THREE.DodecahedronGeometry(0.11, 0);
const sandPuffMat = new THREE.MeshBasicMaterial({ color: 0xd6c099, transparent: true, opacity: 0.55 });
const bloodPuffMat = new THREE.MeshBasicMaterial({ color: 0xa61515, transparent: true, opacity: 0.65 });

// Planted C4 3D mesh
const c4WorldMesh = new THREE.Group();
const c4Body = new THREE.Mesh(
  new THREE.BoxGeometry(0.28, 0.14, 0.22),
  new THREE.MeshLambertMaterial({ color: 0x3b4d33 })
);
c4WorldMesh.add(c4Body);
const c4Light = new THREE.Mesh(
  new THREE.BoxGeometry(0.05, 0.05, 0.05),
  new THREE.MeshBasicMaterial({ color: 0xff2222 })
);
c4Light.position.set(0.06, 0.09, 0);
c4WorldMesh.add(c4Light);
c4WorldMesh.visible = false;
scene.add(c4WorldMesh);

// Game state
let started = false;
let buyMenuOpen = false;
let mouseLocked = false;
let selectedTeam = 'CT';
let selectedDiff = 'normal';
let mouseSens = 1.0;

let roundNum = 0;
let roundTime = 115;
let roundOver = false;
let roundRestartTimer = 0;
const scores = { CT: 0, T: 0 };

const bombState = {
  planted: false,
  siteName: '',
  x: 0, y: 0, z: 0,
  timer: 35,
  beepTimer: 0,
  defuseProgress: 0
};

let bots = [];

const player = {
  team: 'CT',
  alive: true,
  hp: 100,
  armor: 0,
  hasDefuseKit: false,
  money: 800,
  kills: 0,
  deaths: 0,
  phys: createPlayerPhysics(map.spawns.CT[0]),
  slots: {
    1: null,
    2: createWeaponInstance('usp'),
    3: createWeaponInstance('knife'),
    5: null
  },
  activeSlot: 2,
  fireCooldown: 0,
  reloading: false,
  reloadTimer: 0,
  burstCount: 0,
  recoilRecover: 0,
  zoomLevel: 0, // 0, 1, 2 for AWP
  plantProgress: 0,
  defuseProgress: 0,
  viewmodel: null,
  vmKickZ: 0,
  vmKickPitch: 0,
  vmFlashTimer: 0,
  equipAnim: 0,
  knifeAnim: 0,
  boltKick: 0,
  getActiveWeapon() {
    return this.slots[this.activeSlot] || this.slots[3];
  }
};

function rebuildViewmodel() {
  if (player.viewmodel) camera.remove(player.viewmodel);
  const wInst = player.getActiveWeapon();
  player.viewmodel = buildViewmodel(wInst.id, wInst.silenced);
  player.equipAnim = 1.0;
  camera.add(player.viewmodel);
}

function switchSlot(slot) {
  if (!player.slots[slot]) return;
  if (player.activeSlot === slot) return;
  player.activeSlot = slot;
  player.reloading = false;
  player.reloadTimer = 0;
  player.zoomLevel = 0;
  player.burstCount = 0;
  camera.fov = 75;
  camera.updateProjectionMatrix();
  rebuildViewmodel();
}

function startMatch() {
  // Remove old bots
  for (const b of bots) scene.remove(b.mesh);
  player.team = selectedTeam;
  player.money = 4800;
  player.kills = 0;
  player.deaths = 0;
  player.armor = 0;
  player.hasDefuseKit = false;
  player.slots[1] = null;
  player.slots[2] = createWeaponInstance(player.team === 'CT' ? 'usp' : 'glock');
  player.slots[3] = createWeaponInstance('knife');
  player.slots[5] = null;
  player.activeSlot = 2;

  scores.CT = 0;
  scores.T = 0;
  roundNum = 0;
  bots = createBots(scene, player.team, 5);
  started = true;
  document.getElementById('hud').style.display = 'block';
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('btn-resume').style.display = 'block';
  startRound();
  canvas.requestPointerLock();
}

function startRound() {
  roundNum++;
  roundTime = 115;
  roundOver = false;
  roundRestartTimer = 0;

  bombState.planted = false;
  bombState.timer = 35;
  bombState.defuseProgress = 0;
  c4WorldMesh.visible = false;

  // Clear old decals
  while (impacts.length > 0) scene.remove(impacts.pop());

  // Reset player
  const sp = map.spawns[player.team][0];
  player.phys = createPlayerPhysics(sp);
  player.alive = true;
  player.hp = 100;
  player.reloading = false;
  player.zoomLevel = 0;
  player.plantProgress = 0;
  player.defuseProgress = 0;
  camera.fov = 75;
  camera.updateProjectionMatrix();

  // Refill mags for surviving player weapons
  for (const s of [1, 2]) {
    if (player.slots[s]) {
      const def = WEAPONS[player.slots[s].id];
      player.slots[s].ammo = def.clipSize;
      player.slots[s].reserve = def.maxReserve;
    }
  }

  // Give C4 to player if T, else to a T bot
  resetBotsForRound(bots, map, roundNum);
  if (player.team === 'T') {
    player.slots[5] = createWeaponInstance('c4');
  } else {
    player.slots[5] = null;
    const tBots = bots.filter(b => b.team === 'T');
    if (tBots.length > 0) tBots[0].hasC4 = true;
  }

  player.activeSlot = player.slots[1] ? 1 : 2;
  rebuildViewmodel();
  hud.showBanner(`ROUND ${roundNum} — GO! GO! GO!`, 2.5);
  sound.playRadioBeep(false);
}

function endRound(winnerTeam, reason) {
  if (roundOver) return;
  roundOver = true;
  roundRestartTimer = 4.2;
  scores[winnerTeam]++;

  const playerWon = winnerTeam === player.team;
  player.money = Math.min(16000, player.money + (playerWon ? 3250 : 1900));
  for (const b of bots) {
    b.money = Math.min(16000, b.money + (b.team === winnerTeam ? 3250 : 1900));
  }

  hud.showBanner(`${winnerTeam === 'CT' ? 'COUNTER-TERRORISTS' : 'TERRORISTS'} WIN! — ${reason}`, 4.0);
  sound.playRadioBeep(playerWon);
}

function spawnTracer(from, to, color = 0xffe48a) {
  const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  tracers.push({ line, life: 0.065 });
}

function spawnImpact(point, isBlood = false) {
  const m = new THREE.Mesh(impactGeo, isBlood ? bloodMat : impactMat);
  m.position.copy(point);
  scene.add(m);
  impacts.push(m);
  if (impacts.length > 48) {
    scene.remove(impacts.shift());
  }
  // Rising sand/blood impact dust puff
  const puff = new THREE.Mesh(puffGeo, isBlood ? bloodPuffMat : sandPuffMat);
  puff.position.copy(point);
  puff.scale.setScalar(0.5);
  scene.add(puff);
  puffs.push({ mesh: puff, life: 0.34, vy: 0.8 + Math.random() * 0.5 });
}

function ejectBrassShell() {
  const shell = new THREE.Mesh(shellGeo, shellMat);
  const localPos = new THREE.Vector3(0.24, -0.14, -0.42);
  localPos.applyMatrix4(camera.matrixWorld);
  shell.position.copy(localPos);
  const right = new THREE.Vector3(1, 0.35 + Math.random() * 0.25, 0.1).applyQuaternion(camera.quaternion);
  scene.add(shell);
  shells.push({ mesh: shell, vx: right.x * 2.4, vy: right.y * 2.4 + 0.8, vz: right.z * 2.4, life: 0.75 });
}

function applyDamageToBot(bot, dmg, headshot, killerName, killerTeam, weaponName, weaponId) {
  if (!bot.alive) return;
  const effDmg = bot.armor > 0 ? dmg * 0.72 : dmg;
  bot.hp -= effDmg;
  bot.armor = Math.max(0, bot.armor - dmg * 0.28);

  if (bot.hp <= 0) {
    bot.alive = false;
    bot.deaths++;
    hud.addKillfeed(killerName, killerTeam, bot.name, bot.team, weaponName, headshot);
    if (killerName === 'You') {
      player.kills++;
      player.money = Math.min(16000, player.money + (WEAPONS[weaponId]?.killReward || 300));
    }
  }
}

function applyDamageToPlayer(dmg, headshot, killerBot) {
  if (!player.alive) return;
  const effDmg = player.armor > 0 ? dmg * 0.65 : dmg;
  player.hp -= effDmg;
  player.armor = Math.max(0, player.armor - dmg * 0.35);
  hud.flashDamage();
  if (headshot) sound.playHeadshot(); else sound.playHit();

  if (player.hp <= 0) {
    player.alive = false;
    player.hp = 0;
    player.deaths++;
    player.slots[1] = null;
    player.armor = 0;
    player.hasDefuseKit = false;
    player.zoomLevel = 0;
    camera.fov = 75;
    camera.updateProjectionMatrix();
    if (player.viewmodel) player.viewmodel.visible = false;
    killerBot.kills++;
    hud.addKillfeed(killerBot.name, killerBot.team, 'You', player.team, WEAPONS[killerBot.weaponId].name, headshot);
    hud.showBanner('YOU WERE ELIMINATED', 2.8);
  }
}

function firePlayerWeapon(isAlt = false) {
  if (!player.alive || player.reloading || player.fireCooldown > 0) return;
  const wInst = player.getActiveWeapon();
  const wDef = WEAPONS[wInst.id];

  if (wInst.id === 'c4') return;

  // Secondary action: AWP Scope or Silencer toggle
  if (isAlt) {
    if (wDef.hasScope) {
      player.zoomLevel = (player.zoomLevel + 1) % 3;
      camera.fov = player.zoomLevel === 0 ? 75 : (player.zoomLevel === 1 ? 36 : 16);
      camera.updateProjectionMatrix();
      if (player.viewmodel) player.viewmodel.visible = player.zoomLevel === 0;
      sound.playBuy();
      return;
    }
    if (wDef.hasSilencer) {
      wInst.silenced = !wInst.silenced;
      rebuildViewmodel();
      sound.playReload();
      return;
    }
    if (wInst.id !== 'knife') return;
  }

  if (wDef.clipSize > 0 && wInst.ammo <= 0) {
    startReload();
    return;
  }

  if (wDef.clipSize > 0) wInst.ammo--;
  player.fireCooldown = 60 / wDef.rpm;
  player.burstCount++;
  player.recoilRecover = 0.28;
  player.vmKickZ = wInst.id === 'awp' ? 0.14 : 0.06;
  player.vmKickPitch = wInst.id === 'awp' ? 0.12 : 0.04;

  // Muzzle flash + dynamic light + brass shell ejection + bolt/knife animation
  if (wInst.id === 'knife') {
    player.knifeAnim = 1.0;
  } else {
    player.boltKick = 1.0;
    ejectBrassShell();
    if (!wInst.silenced) {
      muzzleLight.intensity = wInst.id === 'awp' ? 9 : 5.5;
      if (player.viewmodel) {
        const fl = player.viewmodel.getObjectByName('muzzle_flash');
        if (fl) {
          fl.visible = true;
          fl.rotation.z = Math.random() * Math.PI;
          player.vmFlashTimer = 0.045;
        }
      }
    }
  }
  sound.playShot(wInst.id, wInst.silenced, 0);

  // Calculate CS 1.6 dynamic spread
  const horizSpeed = Math.hypot(player.phys.vx, player.phys.vz);
  let spread = wDef.baseSpread;
  if (wDef.hasScope && player.zoomLevel === 0) spread = wDef.unscopedSpread;
  if (!player.phys.onGround) spread += 0.085;
  else if (horizSpeed > 0.6) spread += wDef.moveSpread * Math.min(1, horizSpeed / 6);
  if (player.phys.crouching) spread *= 0.65;
  spread += Math.min(0.05, (player.burstCount - 1) * 0.0045);

  // Shoot ray
  const dir = new THREE.Vector3(0, 0, -1);
  dir.x += (Math.random() - 0.5) * spread * 2;
  dir.y += (Math.random() - 0.5) * spread * 2;
  dir.normalize();
  dir.applyQuaternion(camera.quaternion);

  const origin = camera.position.clone();
  raycaster.set(origin, dir);
  raycaster.far = wDef.range;

  // Check world hit first
  const wallHits = raycaster.intersectObjects(map.rayMeshes, false);
  let maxDist = wallHits.length > 0 ? wallHits[0].distance : wDef.range;

  // Check enemy bots hitboxes
  const enemyMeshes = [];
  for (const b of bots) {
    if (b.alive && b.team !== player.team) {
      enemyMeshes.push(...b.hitMeshes);
    }
  }
  const botHits = raycaster.intersectObjects(enemyMeshes, false);

  if (botHits.length > 0 && botHits[0].distance < maxDist) {
    const hit = botHits[0];
    const bot = hit.object.userData.bot;
    const isHead = hit.object.userData.hitbox === 'head';
    const baseDmg = (isAlt && wDef.altDamage) ? wDef.altDamage : wDef.damage;
    const finalDmg = baseDmg * (isHead ? wDef.headMult : 1.0);
    if (isHead) sound.playHeadshot(); else sound.playHit();
    spawnImpact(hit.point, true);
    if (wInst.id !== 'knife') spawnTracer(origin.clone().addScaledVector(dir, 0.8), hit.point);
    applyDamageToBot(bot, finalDmg, isHead, 'You', player.team, wDef.name, wInst.id);
  } else if (wallHits.length > 0) {
    spawnImpact(wallHits[0].point, false);
    if (wInst.id !== 'knife') spawnTracer(origin.clone().addScaledVector(dir, 0.8), wallHits[0].point);
  }

  // Apply CS 1.6 recoil kick (vertical + horizontal spray pattern)
  if (wDef.recoilPitch > 0) {
    player.phys.pitch = Math.min(Math.PI / 2 - 0.05, player.phys.pitch + wDef.recoilPitch);
    const patternYaw = wDef.sprayPattern
      ? wDef.sprayPattern[Math.min(player.burstCount - 1, wDef.sprayPattern.length - 1)] * wDef.recoilYaw
      : (Math.random() - 0.5) * wDef.recoilYaw;
    player.phys.yaw -= patternYaw;
  }

  // AWP auto-unscope after shot
  if (wDef.hasScope && player.zoomLevel > 0) {
    player.zoomLevel = 0;
    camera.fov = 75;
    camera.updateProjectionMatrix();
    if (player.viewmodel) player.viewmodel.visible = true;
  }
}

function startReload() {
  const wInst = player.getActiveWeapon();
  const wDef = WEAPONS[wInst.id];
  if (player.reloading || wDef.clipSize <= 0 || wInst.ammo >= wDef.clipSize || wInst.reserve <= 0) return;
  player.reloading = true;
  player.reloadTimer = wDef.reloadTime;
  player.zoomLevel = 0;
  camera.fov = 75;
  camera.updateProjectionMatrix();
  if (player.viewmodel) player.viewmodel.visible = true;
  sound.playReload();
}

function handleBuy(itemKey) {
  if (!player.alive) return;
  if (itemKey === 'armor') {
    if (player.money < 1000 || player.armor >= 100) return;
    player.money -= 1000;
    player.armor = 100;
    sound.playBuy();
    return;
  }
  if (itemKey === 'defuse') {
    if (player.team !== 'CT' || player.money < 200 || player.hasDefuseKit) return;
    player.money -= 200;
    player.hasDefuseKit = true;
    sound.playBuy();
    return;
  }
  if (itemKey === 'ammo') {
    if (player.money < 150) return;
    player.money -= 150;
    for (const s of [1, 2]) {
      if (player.slots[s]) {
        const d = WEAPONS[player.slots[s].id];
        player.slots[s].reserve = d.maxReserve;
      }
    }
    sound.playBuy();
    return;
  }
  const def = WEAPONS[itemKey];
  if (!def || player.money < def.price) return;
  player.money -= def.price;
  player.slots[def.slot] = createWeaponInstance(def.id);
  player.activeSlot = def.slot;
  player.reloading = false;
  rebuildViewmodel();
  sound.playBuy();
  toggleBuyMenu(false);
}

function toggleBuyMenu(force) {
  buyMenuOpen = typeof force === 'boolean' ? force : !buyMenuOpen;
  document.getElementById('buy-menu').style.display = buyMenuOpen ? 'flex' : 'none';
  if (buyMenuOpen && document.pointerLockElement) {
    document.exitPointerLock();
  } else if (!buyMenuOpen && started && document.getElementById('main-menu').style.display === 'none') {
    canvas.requestPointerLock();
  }
}

// Input state
const keys = {};
let firing = false;
let tabHeld = false;

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Tab') {
    e.preventDefault();
    tabHeld = true;
  }
  if (!started) return;

  if (e.code === 'KeyB' && document.getElementById('main-menu').style.display === 'none') {
    toggleBuyMenu();
    return;
  }
  if (buyMenuOpen) {
    const mapKey = { Digit1: 'deagle', Digit2: 'mp5', Digit3: 'ak47', Digit4: 'm4a1', Digit5: 'awp', Digit6: 'armor', Digit7: 'defuse', Digit8: 'ammo' };
    if (mapKey[e.code]) handleBuy(mapKey[e.code]);
    if (e.code === 'Escape') toggleBuyMenu(false);
    return;
  }

  if (e.code === 'Digit1') switchSlot(1);
  if (e.code === 'Digit2') switchSlot(2);
  if (e.code === 'Digit3') switchSlot(3);
  if (e.code === 'Digit5') switchSlot(5);
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyF') firePlayerWeapon(true); // Mac trackpad-friendly alt fire!
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'Tab') tabHeld = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (!started || buyMenuOpen) return;
  if (!mouseLocked) {
    canvas.requestPointerLock();
    return;
  }
  if (e.button === 0) {
    firing = true;
    firePlayerWeapon(false);
  } else if (e.button === 2) {
    firePlayerWeapon(true);
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) firing = false;
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

let swayX = 0, swayY = 0;

window.addEventListener('mousemove', (e) => {
  if (!mouseLocked || !player.alive || buyMenuOpen) return;
  const zoomScale = player.zoomLevel === 0 ? 1 : (player.zoomLevel === 1 ? 0.45 : 0.22);
  const sens = 0.0022 * mouseSens * zoomScale;
  const dx = Math.max(-80, Math.min(80, e.movementX));
  const dy = Math.max(-80, Math.min(80, e.movementY));
  player.phys.yaw -= dx * sens;
  player.phys.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, player.phys.pitch - dy * sens));
  swayX = Math.max(-0.035, Math.min(0.035, swayX - dx * 0.00022));
  swayY = Math.max(-0.025, Math.min(0.025, swayY + dy * 0.00018));
});

document.addEventListener('pointerlockchange', () => {
  mouseLocked = document.pointerLockElement === canvas;
  if (!mouseLocked && started && !buyMenuOpen) {
    document.getElementById('main-menu').style.display = 'flex';
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// UI bindings
document.querySelectorAll('#team-select .seg').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#team-select .seg').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedTeam = btn.dataset.team;
  });
});

document.querySelectorAll('#diff-select .seg').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#diff-select .seg').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedDiff = btn.dataset.diff;
  });
});

document.getElementById('sens-slider').addEventListener('input', (e) => {
  mouseSens = parseFloat(e.target.value);
  document.getElementById('sens-val').textContent = mouseSens.toFixed(1);
});

document.getElementById('btn-play').addEventListener('click', startMatch);
document.getElementById('btn-resume').addEventListener('click', () => {
  document.getElementById('main-menu').style.display = 'none';
  canvas.requestPointerLock();
});

document.querySelectorAll('.buy-item').forEach(btn => {
  btn.addEventListener('click', () => handleBuy(btn.dataset.buy));
});

// Bot callbacks
function onBotFire(bot, enemy, dist, aimSpread) {
  const wDef = WEAPONS[bot.weaponId];
  const distToPlayer = Math.hypot(bot.x - player.phys.x, bot.z - player.phys.z);
  sound.playShot(bot.weaponId, false, distToPlayer);

  const from = new THREE.Vector3(bot.x, bot.y + 1.38, bot.z);
  const to = new THREE.Vector3(
    enemy.x + (Math.random() - 0.5) * aimSpread * dist * 0.45,
    enemy.y + (Math.random() - 0.5) * aimSpread * dist * 0.45,
    enemy.z + (Math.random() - 0.5) * aimSpread * dist * 0.45
  );
  spawnTracer(from, to, 0xffaa44);

  const hitChance = Math.max(0.12, Math.min(0.75, 1.0 - aimSpread * (dist * 0.35)));
  if (Math.random() < hitChance) {
    const isHead = Math.random() < 0.16;
    const dmg = wDef.damage * (isHead ? 2.1 : 0.75);
    if (enemy.isPlayer) {
      applyDamageToPlayer(dmg, isHead, bot);
    } else {
      applyDamageToBot(enemy.ref, dmg, isHead, bot.name, bot.team, wDef.name, bot.weaponId);
      if (!enemy.ref.alive) bot.kills++;
    }
  }
}

function plantBombAt(x, y, z, siteName) {
  bombState.planted = true;
  bombState.siteName = siteName;
  bombState.x = x;
  bombState.y = y;
  bombState.z = z;
  bombState.timer = 35;
  bombState.beepTimer = 0.8;
  c4WorldMesh.position.set(x, y + 0.08, z);
  c4WorldMesh.visible = true;
  hud.showBanner(`BOMB HAS BEEN PLANTED AT SITE ${siteName}!`, 3.2);
  sound.playRadioBeep(false);
}

function onBotPlant(bot) {
  const site = map.bombSites.find(s => Math.hypot(bot.x - s.x, bot.z - s.z) < s.radius + 3);
  if (site) {
    bot.hasC4 = false;
    plantBombAt(bot.x, bot.y, bot.z, site.name);
  }
}

function onBotDefuse(bot, dt) {
  bombState.defuseProgress += dt / 6.0;
  if (bombState.defuseProgress >= 1) {
    bombState.planted = false;
    c4WorldMesh.visible = false;
    endRound('CT', 'Bomb Has Been Defused');
  }
}

// Main 60-120 FPS Loop with smoothed deltaTime for jitter-free motion
let lastTime = performance.now();
let smoothDt = 1 / 60;
let fpsFrames = 0;
let fpsTimer = 0;
let currentFps = 60;

function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  smoothDt = smoothDt * 0.72 + rawDt * 0.28;
  const dt = smoothDt;
  lastTime = now;

  fpsFrames++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    currentFps = Math.round(fpsFrames / fpsTimer);
    fpsFrames = 0;
    fpsTimer = 0;
  }

  if (started) {
    const wInst = player.getActiveWeapon();
    const wDef = WEAPONS[wInst.id];

    // Player movement & actions
    if (player.alive && !buyMenuOpen && mouseLocked) {
      const input = {
        moveForward: (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0),
        moveRight: (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0),
        jump: Boolean(keys['Space']),
        crouch: Boolean(keys['ControlLeft'] || keys['ControlRight'] || keys['KeyC']),
        walk: Boolean(keys['ShiftLeft'] || keys['ShiftRight'])
      };
      stepPlayerPhysics(player.phys, input, dt, map, wDef.moveSpeed);
      if (player.phys.stepDist > 2.3) {
        player.phys.stepDist = 0;
        sound.playFootstep();
      }

      if (firing && wDef.auto) firePlayerWeapon(false);
    }

    // Reloading & fire cooldowns
    player.fireCooldown = Math.max(0, player.fireCooldown - dt);
    if (player.recoilRecover > 0) {
      player.recoilRecover -= dt;
      if (player.recoilRecover <= 0) player.burstCount = 0;
    }
    if (player.reloading) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) {
        const need = wDef.clipSize - wInst.ammo;
        const take = Math.min(need, wInst.reserve);
        wInst.ammo += take;
        wInst.reserve -= take;
        player.reloading = false;
      }
    }

    // C4 Plant / Defuse interaction (Hold E)
    let hint = '';
    if (player.alive && !roundOver) {
      if (player.team === 'T' && player.slots[5] && !bombState.planted) {
        const site = map.bombSites.find(s => Math.hypot(player.phys.x - s.x, player.phys.z - s.z) < s.radius);
        if (site) {
          hint = `Mantén [E] para plantar C4 en Bombsite ${site.name}`;
          if (keys['KeyE']) {
            player.plantProgress += dt / 3.0;
            hud.setProgress(`PLANTING C4 (${site.name})...`, player.plantProgress);
            if (player.plantProgress >= 1) {
              player.plantProgress = 0;
              player.slots[5] = null;
              player.money = Math.min(16000, player.money + 300);
              switchSlot(player.slots[1] ? 1 : 2);
              plantBombAt(player.phys.x, player.phys.y, player.phys.z, site.name);
              hud.setProgress('', 0);
            }
          } else {
            player.plantProgress = 0;
            hud.setProgress('', 0);
          }
        } else {
          player.plantProgress = 0;
          hud.setProgress('', 0);
        }
      } else if (player.team === 'CT' && bombState.planted) {
        const distBomb = Math.hypot(player.phys.x - bombState.x, player.phys.z - bombState.z);
        if (distBomb < 3.5) {
          const defuseTime = player.hasDefuseKit ? 4.0 : 7.5;
          hint = `Mantén [E] para desactivar C4 (${defuseTime}s)`;
          if (keys['KeyE']) {
            player.defuseProgress += dt / defuseTime;
            hud.setProgress('DEFUSING C4...', player.defuseProgress);
            if (player.defuseProgress >= 1) {
              player.defuseProgress = 0;
              bombState.planted = false;
              c4WorldMesh.visible = false;
              hud.setProgress('', 0);
              endRound('CT', 'Bomb Has Been Defused');
            }
          } else {
            player.defuseProgress = 0;
            hud.setProgress('', 0);
          }
        } else {
          player.defuseProgress = 0;
          hud.setProgress('', 0);
        }
      } else {
        hud.setProgress('', 0);
      }
    }
    hud.setHint(hint);

    // Camera sync
    camera.position.set(player.phys.x, player.phys.y + player.phys.eyeHeight, player.phys.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.phys.yaw;
    camera.rotation.x = player.phys.pitch;

    // Articulated First-Person Hands & Weapon Animations (draw, sway, breathing, reload, knife slash, bolt blowback)
    if (player.viewmodel) {
      player.vmKickZ += (0 - player.vmKickZ) * Math.min(1, dt * 16);
      player.vmKickPitch += (0 - player.vmKickPitch) * Math.min(1, dt * 14);
      player.equipAnim = Math.max(0, player.equipAnim - dt * 3.8);
      player.knifeAnim = Math.max(0, player.knifeAnim - dt * 3.6);
      player.boltKick = Math.max(0, player.boltKick - dt * 14);

      const spd = Math.hypot(player.phys.vx, player.phys.vz);
      const moving = player.phys.onGround && spd > 0.4;
      const walkT = now * 0.011;
      const bobX = moving ? Math.cos(walkT * 0.5) * 0.014 : Math.sin(now * 0.002) * 0.002;
      const bobY = moving ? Math.abs(Math.sin(walkT)) * 0.016 : Math.cos(now * 0.0025) * 0.003;

      // Equip raise offset
      const equipY = -player.equipAnim * 0.24;
      const equipRotX = -player.equipAnim * 0.45;

      // Knife horizontal slash & forward lunge
      const kWave = Math.sin(player.knifeAnim * Math.PI);
      const knifeX = -kWave * 0.22;
      const knifeZ = -kWave * 0.16;
      const knifeRotY = kWave * 0.95;

      // Reload tilt + animated left hand & magazine drop/insert
      let reloadRoll = 0;
      let reloadPitch = 0;
      const leftHand = player.viewmodel.getObjectByName('left_hand_group');
      const mag = player.viewmodel.getObjectByName('magazine');
      if (player.reloading && wDef.reloadTime > 0) {
        const p = 1 - Math.max(0, player.reloadTimer / wDef.reloadTime);
        const tilt = Math.sin(p * Math.PI);
        reloadRoll = tilt * 0.42;
        reloadPitch = -tilt * 0.22;
        const magDrop = p < 0.5 ? Math.sin(p * Math.PI) : Math.sin((1 - p) * Math.PI);
        if (leftHand) leftHand.position.set(0, -magDrop * 0.18, magDrop * 0.06);
        if (mag) mag.position.set(0, -magDrop * 0.22, 0);
      } else {
        if (leftHand) leftHand.position.set(0, 0, 0);
        if (mag) mag.position.set(0, 0, 0);
      }

      // Slide / charging-handle blowback on shot
      const bolt = player.viewmodel.getObjectByName('moving_bolt');
      if (bolt) {
        if (bolt.userData.baseZ === undefined) bolt.userData.baseZ = bolt.position.z;
        bolt.position.z = bolt.userData.baseZ + player.boltKick * 0.055;
      }

      swayX += (0 - swayX) * Math.min(1, dt * 10);
      swayY += (0 - swayY) * Math.min(1, dt * 10);

      player.viewmodel.position.set(bobX + knifeX + swayX, bobY + equipY + swayY, player.vmKickZ + knifeZ);
      player.viewmodel.rotation.set(player.vmKickPitch + equipRotX + reloadPitch + swayY * 1.4, knifeRotY + swayX * 1.8, reloadRoll - swayX * 1.2);

      if (player.vmFlashTimer > 0) {
        player.vmFlashTimer -= dt;
        if (player.vmFlashTimer <= 0) {
          const fl = player.viewmodel.getObjectByName('muzzle_flash');
          if (fl) fl.visible = false;
        }
      }
    }

    // Update bots
    if (!roundOver) {
      updateBots(dt, bots, player, map, bombState, selectedDiff, raycaster, onBotFire, onBotPlant, onBotDefuse);

      // Update enemy radar visibility (spotted if close or in LoS)
      for (const b of bots) {
        if (b.alive && b.team !== player.team) {
          b.spotted = Math.hypot(b.x - player.phys.x, b.z - player.phys.z) < 26;
        }
      }

      // Check bomb timer or round timer
      if (bombState.planted) {
        bombState.timer -= dt;
        bombState.beepTimer -= dt;
        if (bombState.beepTimer <= 0) {
          const d = Math.hypot(player.phys.x - bombState.x, player.phys.z - bombState.z);
          sound.playC4Beep(d);
          bombState.beepTimer = Math.max(0.16, bombState.timer / 38);
          c4Light.visible = !c4Light.visible;
        }
        if (bombState.timer <= 0) {
          sound.playExplosion();
          c4WorldMesh.visible = false;
          endRound('T', 'Target Successfully Bombed');
        }
      } else {
        roundTime -= dt;
        if (roundTime <= 0) {
          endRound('CT', 'Target Has Been Saved');
        }
      }

      // Check team elimination
      const ctAlive = (player.team === 'CT' && player.alive ? 1 : 0) + bots.filter(b => b.team === 'CT' && b.alive).length;
      const tAlive = (player.team === 'T' && player.alive ? 1 : 0) + bots.filter(b => b.team === 'T' && b.alive).length;
      if (ctAlive === 0) {
        endRound('T', 'Counter-Terrorists Eliminated');
      } else if (tAlive === 0 && !bombState.planted) {
        endRound('CT', 'Terrorists Eliminated');
      }
    } else {
      roundRestartTimer -= dt;
      if (roundRestartTimer <= 0) startRound();
    }

    // Update tracers, muzzle light, spinning brass shells, and dust puffs
    if (muzzleLight.intensity > 0) {
      muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 110);
    }
    for (let i = tracers.length - 1; i >= 0; i--) {
      tracers[i].life -= dt;
      if (tracers[i].life <= 0) {
        scene.remove(tracers[i].line);
        tracers.splice(i, 1);
      }
    }
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      s.life -= dt;
      s.vy -= 14 * dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.mesh.rotation.x += 18 * dt;
      s.mesh.rotation.z += 14 * dt;
      if (s.life <= 0) {
        scene.remove(s.mesh);
        shells.splice(i, 1);
      }
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.life -= dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.scale.addScalar(dt * 2.2);
      if (p.life <= 0) {
        scene.remove(p.mesh);
        puffs.splice(i, 1);
      }
    }

    // Update HUD
    const spd = Math.hypot(player.phys.vx, player.phys.vz);
    const chSpread = 5 + spd * 2.2 + player.burstCount * 2.4 + (!player.phys.onGround ? 12 : 0);
    hud.updateCrosshair(chSpread, player.zoomLevel > 0);
    hud.updateStats(player, roundTime, bombState, scores, currentFps);
    hud.drawRadar(player, bots, bombState, map.bombSites);
    hud.updateScoreboard(tabHeld, player, bots, scores);
    hud.tick(dt);
  } else {
    // Cinematic desert orbit camera on main menu
    const t = now * 0.00018;
    camera.position.set(Math.sin(t) * 34, 16, Math.cos(t) * 34);
    camera.lookAt(0, 2, -10);
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(loop);
