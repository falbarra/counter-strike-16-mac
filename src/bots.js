import * as THREE from 'three';
import { findFloorUnder, collidesBox } from './physics.js';
import { WEAPONS } from './weapons.js';
import { cloneBlenderModel } from './modelLoader.js';

const CT_NAMES = ['Bot Maverick', 'Bot Stone', 'Bot Falcon', 'Bot Ghost', 'Bot Steel'];
const T_NAMES = ['Bot Viper', 'Bot Ripper', 'Bot Crusher', 'Bot Cobra', 'Bot Wolf'];

export const DIFFICULTY = {
  easy: { reaction: 0.55, aimSpread: 0.11, fireRateMult: 0.6, speed: 4.6 },
  normal: { reaction: 0.34, aimSpread: 0.065, fireRateMult: 0.85, speed: 5.2 },
  hard: { reaction: 0.18, aimSpread: 0.032, fireRateMult: 1.0, speed: 5.7 }
};

function createBotMesh(team) {
  const group = new THREE.Group();
  const isCT = team === 'CT';

  // Use Blender-generated PBR .glb soldier if built on Mac!
  const glbModel = cloneBlenderModel(isCT ? 'ct_soldier' : 't_soldier');
  if (glbModel) {
    // Rotate so Blender +Y faces -Z (bot forward direction)
    glbModel.rotation.y = Math.PI;
    glbModel.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.hitbox = obj.name.startsWith('Head') ? 'head' : 'body';
      }
    });
    group.add(glbModel);
    const flash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd25a })
    );
    flash.position.set(0.22, 1.08, -0.85);
    flash.visible = false;
    group.add(flash);
    const dummyLeg = { rotation: { x: 0 } };
    return { group, leftLeg: dummyLeg, rightLeg: dummyLeg, flash };
  }

  // Sculpted organic anatomical PBR soldier (zero Minecraft boxes!)
  const uniformMat = new THREE.MeshStandardMaterial({ color: isCT ? 0x1e2e42 : 0x62573c, roughness: 0.86, metalness: 0.02 });
  const vestMat = new THREE.MeshStandardMaterial({ color: isCT ? 0x131d2b : 0x3b3324, roughness: 0.72, metalness: 0.08 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.12 });
  const headMat = new THREE.MeshStandardMaterial({ color: isCT ? 0x182536 : 0x221e19, roughness: 0.48, metalness: 0.14 });
  const visorMat = new THREE.MeshStandardMaterial({ color: isCT ? 0x2e7bb0 : 0xc69c72, roughness: 0.12, metalness: 0.6 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.3, metalness: 0.9 });

  // Articulated legs (Capsules + kneepads + rounded combat boots)
  const makeLeg = (xOff) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.80, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 12), uniformMat);
    thigh.position.y = -0.20;
    thigh.castShadow = true;
    thigh.userData.hitbox = 'body';
    leg.add(thigh);
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), vestMat);
    knee.position.set(0, -0.38, -0.02);
    knee.userData.hitbox = 'body';
    leg.add(knee);
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.28, 6, 12), uniformMat);
    calf.position.y = -0.56;
    calf.castShadow = true;
    calf.userData.hitbox = 'body';
    leg.add(calf);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.12, 6, 10), bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.73, -0.03);
    boot.userData.hitbox = 'body';
    leg.add(boot);
    group.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.135);
  const rightLeg = makeLeg(0.135);

  // Pelvis & sculpted Kevlar torso
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), uniformMat);
  pelvis.scale.set(1.25, 0.72, 0.82);
  pelvis.position.set(0, 0.82, 0);
  pelvis.userData.hitbox = 'body';
  group.add(pelvis);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.28, 8, 16), vestMat);
  torso.scale.set(1.12, 1.0, 0.74);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = true;
  torso.userData.hitbox = 'body';
  group.add(torso);

  const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.18, 6, 10), vestMat);
  pack.scale.set(1.15, 1.0, 0.65);
  pack.position.set(0, 1.15, 0.19);
  pack.userData.hitbox = 'body';
  group.add(pack);

  // Shoulders & sculpted arms
  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), uniformMat);
    sh.position.set(s * 0.26, 1.32, 0);
    sh.userData.hitbox = 'body';
    group.add(sh);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.32, 6, 10), uniformMat);
    arm.position.set(s * 0.29, 1.13, -0.10);
    arm.rotation.set(-0.55, 0, s * 0.12);
    arm.userData.hitbox = 'body';
    group.add(arm);
  }

  // Neck + rounded anatomical Head + ballistic dome helmet + curved visor
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.12, 12), headMat);
  neck.position.set(0, 1.42, 0);
  neck.userData.hitbox = 'head';
  group.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), headMat);
  head.scale.set(0.95, 1.1, 1.02);
  head.position.set(0, 1.56, 0);
  head.castShadow = true;
  head.userData.hitbox = 'head';
  group.add(head);

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.168, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), headMat);
  helmet.scale.set(1.02, 1.0, 1.08);
  helmet.position.set(0, 1.59, 0.01);
  helmet.userData.hitbox = 'head';
  group.add(helmet);

  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 10), visorMat);
  visor.scale.set(1.02, 0.44, 0.82);
  visor.position.set(0, 1.56, -0.075);
  visor.userData.hitbox = 'head';
  group.add(visor);

  // Cylindrical tactical rifle
  const gunBody = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.54, 10), gunMat);
  gunBody.rotation.x = Math.PI / 2;
  gunBody.position.set(0.20, 1.09, -0.38);
  group.add(gunBody);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.36, 10), gunMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0.20, 1.10, -0.74);
  group.add(gunBarrel);

  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd25a })
  );
  flash.position.set(0.20, 1.10, -0.94);
  flash.visible = false;
  group.add(flash);

  return { group, leftLeg, rightLeg, flash };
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
      const visual = createBotMesh(team);
      const bot = {
        id: `${team}_${i}`,
        name,
        team,
        isBot: true,
        alive: true,
        hp: 100,
        armor: 100,
        money: 800,
        kills: 0,
        deaths: 0,
        weaponId: team === 'CT' ? 'usp' : 'glock',
        hasC4: false,
        x: 0, y: 0, z: 0, yaw: 0,
        path: [],
        pathIdx: 0,
        targetSite: Math.random() < 0.5 ? 15 : 12, // Site A (15) or Site B (12)
        fireCooldown: 0,
        reactTimer: 0,
        flashTimer: 0,
        walkPhase: Math.random() * 6,
        mesh: visual.group,
        leftLeg: visual.leftLeg,
        rightLeg: visual.rightLeg,
        flash: visual.flash,
        spotted: false,
        hitMeshes: []
      };
      visual.group.traverse((obj) => {
        if (obj.isMesh && obj.userData.hitbox) {
          obj.userData.bot = bot;
          bot.hitMeshes.push(obj);
        }
      });
      scene.add(visual.group);
      bots.push(bot);
    }
  }
  return bots;
}

export function resetBotsForRound(bots, map, roundNum) {
  const used = { CT: 1, T: 1 }; // index 0 reserved for human player's team
  for (const bot of bots) {
    const spList = map.spawns[bot.team];
    const sp = spList[used[bot.team] % spList.length];
    used[bot.team]++;

    bot.alive = true;
    bot.hp = 100;
    bot.armor = roundNum > 1 ? 100 : 0;
    bot.x = sp.x;
    bot.y = sp.y;
    bot.z = sp.z;
    bot.yaw = sp.yaw;
    bot.fireCooldown = 0.5;
    bot.reactTimer = 0;
    bot.flashTimer = 0;
    bot.hasC4 = false;
    bot.spotted = false;

    // Bot economy weapon buy
    if (roundNum === 1) {
      bot.weaponId = bot.team === 'CT' ? 'usp' : 'glock';
    } else if (bot.money >= 4750 && Math.random() < 0.2) {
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

    // Pick tactical goal (Site A = 15, Site B = 12, Mid = 4/8)
    const goals = bot.team === 'T' ? [15, 12, 15, 12] : [15, 12, 8, 14];
    bot.targetSite = goals[Math.floor(Math.random() * goals.length)];
    const startWp = findNearestWaypoint(bot.x, bot.z, map.waypoints);
    bot.path = findPath(startWp, bot.targetSite, map.waypoints);
    bot.pathIdx = 0;

    bot.mesh.visible = true;
    bot.mesh.rotation.set(0, bot.yaw, 0);
    bot.mesh.position.set(bot.x, bot.y, bot.z);
    bot.flash.visible = false;
  }
}

export function updateBots(dt, bots, player, map, bombState, difficultyKey, raycaster, onBotFire, onBotPlant, onBotDefuse) {
  const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.normal;
  const origin = new THREE.Vector3();
  const dir = new THREE.Vector3();

  for (const bot of bots) {
    if (!bot.alive) continue;
    bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);
    if (bot.flashTimer > 0) {
      bot.flashTimer -= dt;
      if (bot.flashTimer <= 0) bot.flash.visible = false;
    }

    // If bomb is planted, CT bots rotate to bomb site!
    if (bombState.planted && bot.team === 'CT') {
      const bombWp = bombState.siteName === 'A' ? 15 : 12;
      if (bot.targetSite !== bombWp) {
        bot.targetSite = bombWp;
        const curWp = findNearestWaypoint(bot.x, bot.z, map.waypoints);
        bot.path = findPath(curWp, bombWp, map.waypoints);
        bot.pathIdx = 0;
      }
    }

    // Find closest visible enemy (either player or enemy bot)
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

    if (enemy) {
      const targetYaw = Math.atan2(-(enemy.x - bot.x), -(enemy.z - bot.z));
      bot.yaw = targetYaw;
      bot.reactTimer += dt;

      if (bot.reactTimer >= diff.reaction && bot.fireCooldown <= 0) {
        const w = WEAPONS[bot.weaponId];
        bot.fireCooldown = (60 / w.rpm) / diff.fireRateMult + Math.random() * 0.14;
        bot.flash.visible = true;
        bot.flashTimer = 0.05;
        onBotFire(bot, enemy, enemyDist, diff.aimSpread);
      }

      // Slight tactical strafe during firefight
      const strafeDir = Math.sin(bot.walkPhase * 1.5) > 0 ? 1 : -1;
      const sx = bot.x + Math.cos(bot.yaw) * strafeDir * diff.speed * 0.35 * dt;
      const sz = bot.z - Math.sin(bot.yaw) * strafeDir * diff.speed * 0.35 * dt;
      if (!collidesBox(sx, bot.y, sz, 0.42, 1.7, map.colliders)) {
        bot.x = sx;
        bot.z = sz;
      }
    } else {
      bot.reactTimer = Math.max(0, bot.reactTimer - dt * 2);

      // Navigate along waypoints
      if (bot.path.length > 0 && bot.pathIdx < bot.path.length) {
        const wp = map.waypoints[bot.path[bot.pathIdx]];
        const dx = wp.x - bot.x;
        const dz = wp.z - bot.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 1.8) {
          bot.pathIdx++;
          if (bot.pathIdx >= bot.path.length) {
            // Reached destination: plant/defuse or patrol
            if (bot.team === 'T' && bot.hasC4 && !bombState.planted) {
              onBotPlant(bot);
            } else if (bot.team === 'CT' && bombState.planted && Math.hypot(bot.x - bombState.x, bot.z - bombState.z) < 6) {
              onBotDefuse(bot, dt);
            } else {
              // Pick a new nearby patrol waypoint
              const nextOpts = wp.next;
              const nextId = nextOpts[Math.floor(Math.random() * nextOpts.length)];
              bot.path = [nextId];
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
          bot.walkPhase += dt * 9;
        }
      }
    }

    // Keep bot grounded on ramps/platforms
    bot.y = findFloorUnder(bot.x, bot.y + 0.45, bot.z, 0.42, map);
    bot.mesh.position.set(bot.x, bot.y, bot.z);
    bot.mesh.rotation.y = bot.yaw;

    // Simple leg walk cycle
    const swing = enemy ? 0.08 : Math.sin(bot.walkPhase) * 0.42;
    bot.leftLeg.rotation.x = swing;
    bot.rightLeg.rotation.x = -swing;
  }
}
