import * as THREE from 'three';
import { findFloorUnder, collidesBox } from './physics.js';
import { WEAPONS } from './weapons.js';
import { BOT_VARIANTS, cloneSkinnedBot, cloneWorldRifle } from './modelLoader.js';

const CT_NAMES = ['Bot Maverick', 'Bot Stone', 'Bot Falcon', 'Bot Ghost', 'Bot Steel'];
const T_NAMES = ['Bot Viper', 'Bot Ripper', 'Bot Crusher', 'Bot Cobra', 'Bot Wolf'];

export const DIFFICULTY = {
  easy: { reaction: 0.55, aimSpread: 0.11, fireRateMult: 0.6, speed: 4.6 },
  normal: { reaction: 0.34, aimSpread: 0.065, fireRateMult: 0.85, speed: 5.2 },
  hard: { reaction: 0.18, aimSpread: 0.032, fireRateMult: 1.0, speed: 5.7 }
};

function buildThirdPersonWeapon(weaponId) {
  if (weaponId === 'ak47' || weaponId === 'm4a1') {
    const realAk = cloneWorldRifle();
    if (realAk) {
      realAk.scale.setScalar(0.95);
      return realAk;
    }
  }
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.3, metalness: 0.9 });
  const olive = new THREE.MeshStandardMaterial({ color: 0x2f4924, roughness: 0.5, metalness: 0.06 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd0d8de, roughness: 0.15, metalness: 0.96 });

  if (weaponId === 'awp') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.085, 0.62), olive);
    body.position.set(0, 0, -0.22);
    g.add(body);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 8), steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.72);
    g.add(barrel);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.30, 8), steel);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.085, -0.24);
    g.add(scope);
  } else if (weaponId === 'deagle') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, 0.28), chrome);
    slide.position.set(0, 0.02, -0.16);
    g.add(slide);
  } else {
    const isSmg = weaponId === 'mp5';
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.06, isSmg ? 0.48 : 0.24), steel);
    body.position.set(0, 0, isSmg ? -0.24 : -0.14);
    g.add(body);
  }
  return g;
}

function attachHitboxes(group, bot) {
  const invisMat = new THREE.MeshBasicMaterial({ visible: false });
  const bodyHit = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.86, 4, 8), invisMat);
  bodyHit.position.set(0, 0.78, 0);
  bodyHit.userData.hitbox = 'body';
  bodyHit.userData.bot = bot;
  group.add(bodyHit);

  const headHit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), invisMat);
  headHit.position.set(0, 1.58, 0);
  headHit.userData.hitbox = 'head';
  headHit.userData.bot = bot;
  group.add(headHit);

  return [bodyHit, headHit];
}

function createBotVisual(team, variantIdx) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  const isCT = team === 'CT';
  const variant = BOT_VARIANTS[variantIdx % BOT_VARIANTS.length];
  const skinned = cloneSkinnedBot(variant, isCT);

  if (skinned) {
    // bot_*.glb already faces -Z (forward) in bind pose — no 180° flip!
    skinned.model.rotation.y = 0;
    rig.add(skinned.model);

    // Start Idle animation immediately
    const idleAction = skinned.actions.idle || Object.values(skinned.actions)[0];
    if (idleAction) idleAction.play();

    // Attach weapon anchor to RightHand bone with Mixamo world-scale compensation
    const weaponAnchor = new THREE.Group();
    let rightHandBone = null;
    skinned.model.traverse((o) => {
      if (o.isBone && /RightHand$/i.test(o.name)) rightHandBone = o;
    });
    if (rightHandBone) {
      rig.updateMatrixWorld(true);
      const ws = new THREE.Vector3();
      rightHandBone.getWorldScale(ws);
      const k = ws.x > 0.0001 ? 1 / ws.x : 1;
      weaponAnchor.scale.setScalar(k);
      weaponAnchor.position.set(-0.038 * k, 0.115 * k, 0.08 * k);
      weaponAnchor.rotation.set(Math.PI / 2, 0, 0);
      rightHandBone.add(weaponAnchor);
    } else {
      weaponAnchor.position.set(0.18, 1.12, -0.28);
      rig.add(weaponAnchor);
    }

    const flash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd25a })
    );
    flash.position.set(0, 0.02, -0.75);
    flash.visible = false;
    weaponAnchor.add(flash);

    return {
      group, rig,
      isSkinned: true,
      mixer: skinned.mixer,
      actions: skinned.actions,
      activeAction: idleAction,
      weaponAnchor, flash
    };
  }

  // Fallback articulated soldier while GLBs load
  const uniformMat = new THREE.MeshStandardMaterial({ color: isCT ? 0x1c2c40 : 0x61553b, roughness: 0.86 });
  const vestMat = new THREE.MeshStandardMaterial({ color: isCT ? 0x121b28 : 0x393122, roughness: 0.72 });
  const headMat = new THREE.MeshStandardMaterial({ color: isCT ? 0x172435 : 0x201c17, roughness: 0.48 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.55, 6, 12), vestMat);
  torso.position.set(0, 0.96, 0);
  torso.castShadow = true;
  rig.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), headMat);
  head.position.set(0, 1.56, 0);
  head.castShadow = true;
  rig.add(head);

  const weaponAnchor = new THREE.Group();
  weaponAnchor.position.set(0.16, 1.10, -0.26);
  rig.add(weaponAnchor);

  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd25a })
  );
  flash.position.set(0, 0.01, -0.72);
  flash.visible = false;
  weaponAnchor.add(flash);

  return { group, rig, isSkinned: false, mixer: null, actions: {}, activeAction: null, weaponAnchor, flash };
}

function setBotWeaponVisual(bot, weaponId) {
  if (bot.weaponMesh) {
    bot.weaponAnchor.remove(bot.weaponMesh);
  }
  bot.weaponMesh = buildThirdPersonWeapon(weaponId);
  bot.weaponAnchor.add(bot.weaponMesh);
}

function switchBotAnim(bot, clipName) {
  if (!bot.isSkinned) return;
  const next = bot.actions[clipName];
  if (!next || next === bot.activeAction) return;
  next.reset().fadeIn(0.18).play();
  if (bot.activeAction) bot.activeAction.fadeOut(0.18);
  bot.activeAction = next;
}

function findNearestWaypoint(x, z, waypoints) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < waypoints.length; i++) {
    const d = Math.hypot(waypoints[i].x - x, waypoints[i].z - z);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function findPath(startId, goalId, waypoints) {
  if (startId === goalId) return [goalId];
  const queue = [[startId]];
  const visited = new Set([startId]);
  while (queue.length > 0) {
    const path = queue.shift();
    const cur = path[path.length - 1];
    for (const nxt of waypoints[cur].next) {
      if (nxt === goalId) return [...path, nxt];
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push([...path, nxt]);
      }
    }
  }
  return [goalId];
}

export function createBots(scene, playerTeam, countPerTeam = 5) {
  const bots = [];
  let ctIdx = 0;
  let tIdx = 0;

  for (const team of ['CT', 'T']) {
    const num = team === playerTeam ? countPerTeam - 1 : countPerTeam;
    for (let i = 0; i < num; i++) {
      const name = team === 'CT' ? CT_NAMES[ctIdx++ % CT_NAMES.length] : T_NAMES[tIdx++ % T_NAMES.length];
      const visual = createBotVisual(team, i);
      const bot = {
        id: `${team}_${i}`,
        name,
        team,
        variantIdx: i,
        isBot: true,
        alive: true,
        deathAnim: 0,
        hp: 100,
        armor: 100,
        money: 800,
        kills: 0,
        deaths: 0,
        weaponId: team === 'CT' ? 'usp' : 'glock',
        weaponMesh: null,
        hasC4: false,
        x: 0, y: 0, z: 0, yaw: 0,
        path: [],
        pathIdx: 0,
        targetSite: Math.random() < 0.5 ? 15 : 12,
        fireCooldown: 0,
        reactTimer: 0,
        flashTimer: 0,
        recoilKick: 0,
        walkPhase: Math.random() * 6,
        mesh: visual.group,
        rig: visual.rig,
        isSkinned: visual.isSkinned,
        mixer: visual.mixer,
        actions: visual.actions,
        activeAction: visual.activeAction,
        weaponAnchor: visual.weaponAnchor,
        flash: visual.flash,
        spotted: false,
        hitMeshes: []
      };
      bot.hitMeshes = attachHitboxes(visual.group, bot);
      scene.add(visual.group);
      bots.push(bot);
    }
  }
  return bots;
}

export function upgradeBotsToSkinned(scene, bots) {
  for (const bot of bots) {
    if (bot.isSkinned) continue;
    const visual = createBotVisual(bot.team, bot.variantIdx);
    if (!visual.isSkinned) continue;
    scene.remove(bot.mesh);
    bot.mesh = visual.group;
    bot.rig = visual.rig;
    bot.isSkinned = true;
    bot.mixer = visual.mixer;
    bot.actions = visual.actions;
    bot.activeAction = visual.activeAction;
    bot.weaponAnchor = visual.weaponAnchor;
    bot.flash = visual.flash;
    bot.hitMeshes = attachHitboxes(visual.group, bot);
    setBotWeaponVisual(bot, bot.weaponId);
    bot.mesh.position.set(bot.x, bot.y, bot.z);
    bot.mesh.rotation.y = bot.yaw;
    scene.add(bot.mesh);
  }
}

export function resetBotsForRound(bots, map, roundNum) {
  const used = { CT: 1, T: 1 };
  for (const bot of bots) {
    const spList = map.spawns[bot.team];
    const sp = spList[used[bot.team] % spList.length];
    used[bot.team]++;

    bot.alive = true;
    bot.deathAnim = 0;
    bot.hp = 100;
    bot.armor = roundNum > 1 ? 100 : 0;
    bot.x = sp.x;
    bot.y = sp.y;
    bot.z = sp.z;
    bot.yaw = sp.yaw;
    bot.fireCooldown = 0.5;
    bot.reactTimer = 0;
    bot.flashTimer = 0;
    bot.recoilKick = 0;
    bot.hasC4 = false;
    bot.spotted = false;

    if (roundNum === 1) {
      bot.weaponId = bot.team === 'CT' ? 'usp' : 'glock';
    } else if (bot.money >= 4750 && Math.random() < 0.22) {
      bot.weaponId = 'awp';
      bot.money -= 4750;
    } else if (bot.money >= 3100 && bot.team === 'CT') {
      bot.weaponId = 'm4a1';
      bot.money -= 3100;
    } else if (bot.money >= 2500 && bot.team === 'T') {
      bot.weaponId = 'ak47';
      bot.money -= 2500;
    } else if (bot.money >= 1500) {
      bot.weaponId = 'mp5';
      bot.money -= 1500;
    } else if (bot.money >= 650) {
      bot.weaponId = 'deagle';
      bot.money -= 650;
    } else {
      bot.weaponId = bot.team === 'CT' ? 'usp' : 'glock';
    }

    setBotWeaponVisual(bot, bot.weaponId);

    const goals = bot.team === 'T' ? [15, 12, 15, 12] : [15, 12, 8, 14];
    bot.targetSite = goals[Math.floor(Math.random() * goals.length)];
    const startWp = findNearestWaypoint(bot.x, bot.z, map.waypoints);
    bot.path = findPath(startWp, bot.targetSite, map.waypoints);
    bot.pathIdx = 0;

    bot.mesh.visible = true;
    bot.rig.rotation.set(0, 0, 0);
    bot.rig.position.set(0, 0, 0);
    bot.mesh.rotation.set(0, bot.yaw, 0);
    bot.mesh.position.set(bot.x, bot.y, bot.z);
    bot.flash.visible = false;
    switchBotAnim(bot, 'idle');
  }
}

export function updateBots(dt, bots, player, map, bombState, difficultyKey, raycaster, onBotFire, onBotPlant, onBotDefuse) {
  const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.normal;
  const origin = new THREE.Vector3();
  const dir = new THREE.Vector3();

  for (const bot of bots) {
    if (!bot.alive) {
      if (bot.deathAnim < 1) {
        bot.deathAnim = Math.min(1, bot.deathAnim + dt * 3.4);
        bot.rig.rotation.x = bot.deathAnim * (Math.PI / 2);
        bot.rig.position.y = bot.deathAnim * 0.16;
        bot.flash.visible = false;
      }
      continue;
    }

    bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);
    bot.recoilKick = Math.max(0, bot.recoilKick - dt * 6);
    if (bot.flashTimer > 0) {
      bot.flashTimer -= dt;
      if (bot.flashTimer <= 0) bot.flash.visible = false;
    }

    if (bombState.planted && bot.team === 'CT') {
      const bombWp = bombState.siteName === 'A' ? 15 : 12;
      if (bot.targetSite !== bombWp) {
        bot.targetSite = bombWp;
        const curWp = findNearestWaypoint(bot.x, bot.z, map.waypoints);
        bot.path = findPath(curWp, bombWp, map.waypoints);
        bot.pathIdx = 0;
      }
    }

    let enemy = null;
    let enemyDist = Infinity;
    const candidates = [];
    if (player.alive && player.team !== bot.team) {
      candidates.push({ x: player.phys.x, y: player.phys.y + player.phys.eyeHeight - 0.2, z: player.phys.z, isPlayer: true, ref: player });
    }
    for (const other of bots) {
      if (other.alive && other.team !== bot.team) {
        candidates.push({ x: other.x, y: other.y + 1.35, z: other.z, isPlayer: false, ref: other });
      }
    }

    origin.set(bot.x, bot.y + 1.48, bot.z);
    for (const c of candidates) {
      const dx = c.x - origin.x, dy = c.y - origin.y, dz = c.z - origin.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > 58 || d >= enemyDist) continue;
      dir.set(dx / d, dy / d, dz / d);
      raycaster.set(origin, dir);
      raycaster.far = d - 0.35;
      const hits = raycaster.intersectObjects(map.rayMeshes, false);
      if (hits.length === 0) {
        enemy = c;
        enemyDist = d;
      }
    }

    let moveState = 'idle';
    if (enemy) {
      const targetYaw = Math.atan2(-(enemy.x - bot.x), -(enemy.z - bot.z));
      bot.yaw = targetYaw;
      bot.reactTimer += dt;

      if (bot.reactTimer >= diff.reaction && bot.fireCooldown <= 0) {
        const w = WEAPONS[bot.weaponId];
        bot.fireCooldown = (60 / w.rpm) / diff.fireRateMult + Math.random() * 0.14;
        bot.flash.visible = true;
        bot.flashTimer = 0.05;
        bot.recoilKick = 0.24;
        onBotFire(bot, enemy, enemyDist, diff.aimSpread);
      }

      const strafeDir = Math.sin(bot.walkPhase * 1.4) > 0 ? 1 : -1;
      const sx = bot.x + Math.cos(bot.yaw) * strafeDir * diff.speed * 0.35 * dt;
      const sz = bot.z - Math.sin(bot.yaw) * strafeDir * diff.speed * 0.35 * dt;
      if (!collidesBox(sx, bot.y, sz, 0.42, 1.7, map.colliders)) {
        bot.x = sx;
        bot.z = sz;
        bot.walkPhase += dt * 7;
        moveState = 'walk';
      }
    } else {
      bot.reactTimer = Math.max(0, bot.reactTimer - dt * 2);
      if (bot.path.length > 0 && bot.pathIdx < bot.path.length) {
        const wp = map.waypoints[bot.path[bot.pathIdx]];
        const dx = wp.x - bot.x;
        const dz = wp.z - bot.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 1.8) {
          bot.pathIdx++;
          if (bot.pathIdx >= bot.path.length) {
            if (bot.team === 'T' && bot.hasC4 && !bombState.planted) {
              onBotPlant(bot);
            } else if (bot.team === 'CT' && bombState.planted && Math.hypot(bot.x - bombState.x, bot.z - bombState.z) < 6) {
              onBotDefuse(bot, dt);
            } else {
              const nextOpts = wp.next;
              bot.path = [nextOpts[Math.floor(Math.random() * nextOpts.length)]];
              bot.pathIdx = 0;
            }
          }
        } else {
          const nx = dx / dist;
          const nz = dz / dist;
          const stepX = bot.x + nx * diff.speed * dt;
          const stepZ = bot.z + nz * diff.speed * dt;
          if (!collidesBox(stepX, bot.y, bot.z, 0.42, 1.7, map.colliders)) bot.x = stepX;
          if (!collidesBox(bot.x, bot.y, stepZ, 0.42, 1.7, map.colliders)) bot.z = stepZ;
          bot.yaw = Math.atan2(-nx, -nz);
          bot.walkPhase += dt * 10.5;
          moveState = 'run';
        }
      }
    }

    bot.y = findFloorUnder(bot.x, bot.y + 0.45, bot.z, 0.42, map);
    bot.mesh.position.set(bot.x, bot.y, bot.z);
    bot.mesh.rotation.y = bot.yaw;

    // Drive real skeletal Idle / Walk / Run animation clips!
    if (bot.isSkinned && bot.mixer) {
      switchBotAnim(bot, moveState);
      bot.mixer.update(dt * (moveState === 'run' ? 1.15 : 1.0));
    }
  }
}
