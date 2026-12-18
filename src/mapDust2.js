import * as THREE from 'three';

// Recognizable, tactical de_dust2-inspired map with solid AABB colliders, ramps, bombsites A & B, and bot waypoints
export function buildDust2Map(scene, mats) {
  const group = new THREE.Group();
  const colliders = [];
  const rayMeshes = [];

  function addBox(x1, y1, z1, x2, y2, z2, mat, collide = true) {
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
    const minZ = Math.min(z1, z2), maxZ = Math.max(z1, z2);
    const w = maxX - minX, h = maxY - minY, d = maxZ - minZ;
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(minX + w / 2, minY + h / 2, minZ + d / 2);
    mesh.receiveShadow = true;
    mesh.castShadow = h > 0.6 && h < 8;
    group.add(mesh);
    if (collide) {
      colliders.push({ minX, maxX, minY, maxY, minZ, maxZ, isRamp: false });
      rayMeshes.push(mesh);
    }
    return mesh;
  }

  function addRamp(x1, yLow, z1, x2, yHigh, z2, axis, dir, mat) {
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
    const minZ = Math.min(z1, z2), maxZ = Math.max(z1, z2);
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const f0 = i / steps;
      const f1 = (i + 1) / steps;
      const stepH = yLow + (dir > 0 ? f1 : 1 - f0) * (yHigh - yLow);
      if (axis === 'z') {
        const sz0 = minZ + f0 * (maxZ - minZ);
        const sz1 = minZ + f1 * (maxZ - minZ);
        addBox(minX, yLow - 0.1, sz0, maxX, stepH, sz1, mat, false);
      } else {
        const sx0 = minX + f0 * (maxX - minX);
        const sx1 = minX + f1 * (maxX - minX);
        addBox(sx0, yLow - 0.1, minZ, sx1, stepH, maxZ, mat, false);
      }
    }
    colliders.push({
      minX, maxX, minY: yLow, maxY: yHigh, minZ, maxZ,
      isRamp: true, rampAxis: axis, rampDir: dir
    });
  }

  // Main desert ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(116, 116), mats.sand);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  rayMeshes.push(ground);

  // Outer perimeter walls (high sandstone desert walls)
  addBox(-56, 0, -56, 56, 11, -54, mats.wall); // North (behind CT)
  addBox(-56, 0, 54, 56, 11, 56, mats.wall);   // South (behind T)
  addBox(-56, 0, -54, -54, 11, 54, mats.wall); // West (B side)
  addBox(54, 0, -54, 56, 11, 54, mats.wall);   // East (Long A side)

  // === T SPAWN (South elevated terrace) ===
  addBox(-24, 0, 36, 24, 1.8, 54, mats.tile);
  addRamp(-6, 0, 28, 6, 1.8, 36, 'z', 1, mats.tile);     // Ramp down to Mid
  addRamp(16, 0, 28, 24, 1.8, 36, 'z', 1, mats.tile);    // Ramp down to Long A
  addRamp(-24, 0, 28, -16, 1.8, 36, 'z', 1, mats.tile);  // Ramp down to B Tunnels
  // T spawn parapet cover
  addBox(-16, 1.8, 36, -6, 3.0, 37.2, mats.wall);
  addBox(6, 1.8, 36, 16, 3.0, 37.2, mats.wall);

  // === MID & MID DOUBLE DOORS ===
  // Left wall separating Mid from B Tunnels
  addBox(-22, 0, -14, -12, 7.5, 24, mats.wall);
  // Right wall separating Mid from Long A
  addBox(12, 0, 6, 22, 7.5, 24, mats.wall);
  // Mid Double Doors (iconic narrow sniper gap in the center!)
  addBox(-12, 0, -10, -1.3, 4.4, -8.4, mats.door);
  addBox(1.3, 0, -10, 12, 4.4, -8.4, mats.door);
  addBox(-12, 4.4, -10, 12, 7.5, -8.4, mats.wall); // Archway above Mid doors
  // Mid Xbox crate (classic jump-up box)
  addBox(6.5, 0, 1.5, 9.2, 1.45, 4.2, mats.crate);
  addBox(7.2, 0, 4.2, 9.2, 0.72, 6.0, mats.crate);

  // === SHORT A / CATWALK ===
  addBox(12, 0, -24, 21, 1.6, 6, mats.tile);
  addRamp(12, 0, 6, 20, 1.6, 13, 'z', -1, mats.tile); // Stairs up to Catwalk
  // Catwalk railing wall
  addBox(11.3, 1.6, -22, 12.2, 2.8, 4, mats.wall);

  // === LONG A & LONG DOORS ===
  // Long Doors house
  addBox(22, 0, 18, 33, 6.2, 20, mats.wall);
  addBox(40, 0, 18, 54, 6.2, 20, mats.wall);
  addBox(33, 3.8, 18, 40, 6.2, 20, mats.wall); // Lintel
  addBox(33, 0, 18.4, 34.4, 3.8, 19.6, mats.door);
  addBox(38.6, 0, 18.4, 40, 3.8, 19.6, mats.door);
  // Blue/wooden cover box at Long corner
  addBox(44, 0, -2, 48, 2.1, 2, mats.crate);
  addBox(28, 0, -12, 31.5, 1.8, -8.5, mats.crate);

  // === BOMBSITE A (Northeast elevated platform) ===
  addBox(22, 0, -48, 50, 1.6, -24, mats.tile);
  addRamp(36, 0, -24, 48, 1.6, -15, 'z', -1, mats.tile); // A Long Ramp
  addRamp(14, 0, -44, 22, 1.6, -34, 'x', 1, mats.tile);  // CT Spawn Ramp to A
  // Classic A-site crates
  addBox(31, 1.6, -39, 34.5, 3.8, -35.5, mats.crate);
  addBox(34.5, 1.6, -39, 37.5, 2.9, -36.5, mats.crate);
  addBox(41, 1.6, -32, 44, 3.4, -29, mats.crate);
  // Goose corner cover
  addBox(46, 1.6, -47, 50, 3.3, -44, mats.crate);
  // Site A floor spray decal
  const decalA = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), mats.siteA);
  decalA.rotation.x = -Math.PI / 2;
  decalA.position.set(36, 1.63, -33);
  group.add(decalA);

  // === B TUNNELS (West covered corridor) ===
  addBox(-54, 0, -16, -22, 5.8, -14, mats.tunnel); // North tunnel wall with opening
  // Replace solid tunnel exit with doorway opening (-42..-34 open)
  colliders.pop();
  group.remove(group.children[group.children.length - 1]);
  rayMeshes.pop();
  addBox(-54, 0, -16, -42, 6.2, -14, mats.tunnel);
  addBox(-33, 0, -16, -22, 6.2, -14, mats.tunnel);
  addBox(-42, 3.8, -16, -33, 6.2, -14, mats.tunnel); // Exit lintel
  // Tunnel ceiling
  addBox(-54, 5.2, -14, -22, 6.2, 20, mats.tunnel);
  // Tunnel pillar & crates
  addBox(-40, 0, 2, -36, 5.2, 6, mats.tunnel);
  addBox(-50, 0, 8, -46, 1.7, 11, mats.crate);

  // === BOMBSITE B (Northwest enclosed site) ===
  addBox(-54, 0, -52, -22, 0.3, -16, mats.tile);
  // B wall facing Mid/CT with B Doors & Window
  addBox(-23, 0, -52, -21, 6.8, -42, mats.wall);
  addBox(-23, 0, -35, -21, 6.8, -28, mats.wall);
  addBox(-23, 0, -28, -21, 1.6, -22, mats.wall); // Window sill
  addBox(-23, 3.6, -28, -21, 6.8, -22, mats.wall); // Above window
  addBox(-23, 0, -22, -21, 6.8, -16, mats.wall);
  addBox(-23, 3.8, -42, -21, 6.8, -35, mats.wall); // Above B doors
  // B Double Doors
  addBox(-22.5, 0, -42, -21.5, 3.8, -40.2, mats.door);
  addBox(-22.5, 0, -36.8, -21.5, 3.8, -35, mats.door);
  // B Site iconic boxes & back platform
  addBox(-54, 0.3, -52, -38, 1.4, -44, mats.tile);
  addRamp(-44, 0.3, -44, -38, 1.4, -39, 'z', -1, mats.tile);
  addBox(-41, 0.3, -34, -37, 2.5, -30, mats.crate);
  addBox(-37, 0.3, -34, -34, 1.6, -31.5, mats.crate);
  addBox(-48, 0.3, -27, -44.5, 2.0, -23.5, mats.crate);
  // Site B floor spray decal
  const decalB = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), mats.siteB);
  decalB.rotation.x = -Math.PI / 2;
  decalB.position.set(-35, 0.33, -37);
  group.add(decalB);

  // === CT SPAWN (North) ===
  addBox(-14, 0, -52, 14, 0.2, -34, mats.tile);
  addBox(-10, 0.2, -40, -6.5, 1.8, -37, mats.crate);
  addBox(6, 0.2, -46, 9.5, 1.9, -43, mats.crate);
  // Archway bridge over CT mid
  addBox(-14, 4.6, -35, 14, 6.4, -31, mats.wall);

  // Decorative desert towers / skyline silhouettes outside playable walls
  addBox(-64, 0, -64, -56, 18, -44, mats.wall, false);
  addBox(56, 0, -40, 64, 21, -18, mats.wall, false);
  addBox(-18, 0, 56, 18, 16, 64, mats.wall, false);

  scene.add(group);

  // Spawn points
  const spawns = {
    T: [
      { x: -10, y: 1.85, z: 46, yaw: 0 },
      { x: -4, y: 1.85, z: 48, yaw: 0 },
      { x: 2, y: 1.85, z: 46, yaw: 0 },
      { x: 8, y: 1.85, z: 48, yaw: 0 },
      { x: 14, y: 1.85, z: 45, yaw: 0 }
    ],
    CT: [
      { x: -8, y: 0.25, z: -48, yaw: Math.PI },
      { x: -2, y: 0.25, z: -49, yaw: Math.PI },
      { x: 4, y: 0.25, z: -48, yaw: Math.PI },
      { x: 10, y: 0.25, z: -49, yaw: Math.PI },
      { x: 0, y: 0.25, z: -44, yaw: Math.PI }
    ]
  };

  // Bomb planting zones
  const bombSites = [
    { name: 'A', x: 36, y: 1.6, z: -34, radius: 9.5 },
    { name: 'B', x: -36, y: 0.3, z: -36, radius: 9.5 }
  ];

  // Tactical navigation waypoints for Bots
  const waypoints = [
    { id: 0, name: 'T_SPAWN', x: 0, z: 42, next: [1, 2, 3] },
    { id: 1, name: 'T_MID', x: 0, z: 22, next: [0, 4, 5] },
    { id: 2, name: 'T_LONG', x: 28, z: 26, next: [0, 6] },
    { id: 3, name: 'T_TUNNELS', x: -32, z: 24, next: [0, 7] },
    { id: 4, name: 'MID_DOORS', x: 0, z: -2, next: [1, 8, 9] },
    { id: 5, name: 'SHORT_A', x: 16, z: 2, next: [1, 10] },
    { id: 6, name: 'LONG_DOORS', x: 36, z: 10, next: [2, 11] },
    { id: 7, name: 'B_TUNNEL_EXIT', x: -37, z: -12, next: [3, 12] },
    { id: 8, name: 'CT_MID', x: 0, z: -24, next: [4, 13, 14] },
    { id: 9, name: 'B_DOORS', x: -18, z: -38, next: [4, 12, 13] },
    { id: 10, name: 'CATWALK_A', x: 18, z: -22, next: [5, 15] },
    { id: 11, name: 'LONG_CORNER', x: 40, z: -12, next: [6, 15] },
    { id: 12, name: 'SITE_B', x: -35, z: -36, next: [7, 9] },
    { id: 13, name: 'CT_SPAWN', x: 0, z: -45, next: [8, 9, 14] },
    { id: 14, name: 'CT_A_RAMP', x: 18, z: -38, next: [8, 13, 15] },
    { id: 15, name: 'SITE_A', x: 36, z: -34, next: [10, 11, 14] }
  ];

  return { group, colliders, rayMeshes, spawns, bombSites, waypoints };
}
