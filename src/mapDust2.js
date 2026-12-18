import * as THREE from 'three';

// Recognizable, realistic de_dust2 map with solid AABB colliders, ramps, arches, barrels, tunnel lights, and bot waypoints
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
    mesh.castShadow = h > 0.5 && h < 12;
    group.add(mesh);
    if (collide) {
      colliders.push({ minX, maxX, minY, maxY, minZ, maxZ, isRamp: false });
      rayMeshes.push(mesh);
    }
    return mesh;
  }

  function addBarrel(x, y, z, mat = mats.metal) {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.25, 16), mat);
    cyl.position.y = 0.625;
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    g.add(cyl);
    // Steel ribs
    for (const ry of [0.22, 0.625, 1.03]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.025, 6, 16), mats.trim);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = ry;
      g.add(rib);
    }
    g.position.set(x, y, z);
    group.add(g);
    colliders.push({ minX: x - 0.48, maxX: x + 0.48, minY: y, maxY: y + 1.25, minZ: z - 0.48, maxZ: z + 0.48, isRamp: false });
    rayMeshes.push(cyl);
  }

  function addSandbags(x, y, z, rotY = 0) {
    const g = new THREE.Group();
    for (let row = 0; row < 3; row++) {
      for (let i = -1; i <= 1; i++) {
        const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.52, 6, 10), mats.sandbag);
        bag.rotation.z = Math.PI / 2;
        bag.scale.set(0.85, 1.0, 1.35);
        bag.position.set(i * 0.72 + (row % 2) * 0.14, 0.12 + row * 0.21, 0);
        bag.castShadow = true;
        bag.receiveShadow = true;
        g.add(bag);
        rayMeshes.push(bag);
      }
    }
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    group.add(g);
  }

  function addPalmTree(x, y, z, scale = 1.0) {
    const tree = new THREE.Group();
    let cx = 0, cy = 0;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22 - i * 0.018, 0.26 - i * 0.018, 1.5, 10),
        mats.palmTrunk
      );
      seg.position.set(cx, cy + 0.72, 0);
      seg.rotation.z = -0.06 * i;
      seg.castShadow = true;
      tree.add(seg);
      cx += 0.09 * i;
      cy += 1.42;
    }
    // Arched palm fronds
    for (let f = 0; f < 9; f++) {
      const ang = (f / 9) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.6, 5), mats.palmLeaf);
      frond.scale.set(1.0, 1.0, 0.14);
      frond.position.set(cx + Math.cos(ang) * 1.5, cy - 0.1, Math.sin(ang) * 1.5);
      frond.rotation.y = -ang;
      frond.rotation.z = -1.25;
      frond.castShadow = true;
      tree.add(frond);
    }
    tree.position.set(x, y, z);
    tree.scale.setScalar(scale);
    group.add(tree);
  }

  function addArchway(x, y, z, width, height, depth, rotY = 0) {
    const shape = new THREE.Shape();
    const hw = width / 2;
    const archR = hw * 0.62;
    const archY = height - archR - 0.9;
    shape.moveTo(-hw, 0);
    shape.lineTo(-hw, height);
    shape.lineTo(hw, height);
    shape.lineTo(hw, 0);
    shape.lineTo(archR, 0);
    shape.lineTo(archR, archY);
    shape.absarc(0, archY, archR, 0, Math.PI, false);
    shape.lineTo(-archR, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
    geo.translate(0, 0, -depth / 2);
    const mesh = new THREE.Mesh(geo, mats.wall);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Smooth sloped wedge ramp (no Minecraft stairs!)
  function addRamp(x1, yLow, z1, x2, yHigh, z2, axis, dir, mat) {
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2);
    const minZ = Math.min(z1, z2), maxZ = Math.max(z1, z2);
    const w = maxX - minX;
    const d = maxZ - minZ;
    const h = yHigh - yLow;

    const shape = new THREE.Shape();
    if (axis === 'z') {
      if (dir > 0) {
        shape.moveTo(0, 0); shape.lineTo(d, 0); shape.lineTo(d, h); shape.closePath();
      } else {
        shape.moveTo(0, 0); shape.lineTo(d, 0); shape.lineTo(0, h); shape.closePath();
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
      geo.rotateY(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(maxX, yLow, minZ);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);
      rayMeshes.push(mesh);
    } else {
      if (dir > 0) {
        shape.moveTo(0, 0); shape.lineTo(w, 0); shape.lineTo(w, h); shape.closePath();
      } else {
        shape.moveTo(0, 0); shape.lineTo(w, 0); shape.lineTo(0, h); shape.closePath();
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(minX, yLow, minZ);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);
      rayMeshes.push(mesh);
    }

    colliders.push({
      minX, maxX, minY: yLow, maxY: yHigh, minZ, maxZ,
      isRamp: true, rampAxis: axis, rampDir: dir
    });
  }

  // Main desert ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(118, 118), mats.sand);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  rayMeshes.push(ground);

  // Outer perimeter walls + upper desert trim ledges
  addBox(-56, 0, -56, 56, 11, -54, mats.wall);
  addBox(-56, 0, 54, 56, 11, 56, mats.wall);
  addBox(-56, 0, -54, -54, 11, 54, mats.wall);
  addBox(54, 0, -54, 56, 11, 54, mats.wall);
  addBox(-56, 10.6, -56.4, 56, 11.4, -53.6, mats.trim, false);
  addBox(-56, 10.6, 53.6, 56, 11.4, 56.4, mats.trim, false);

  // === T SPAWN (South elevated terrace) ===
  addBox(-24, 0, 36, 24, 1.8, 54, mats.tile);
  addRamp(-6, 0, 28, 6, 1.8, 36, 'z', 1, mats.tile);
  addRamp(16, 0, 28, 24, 1.8, 36, 'z', 1, mats.tile);
  addRamp(-24, 0, 28, -16, 1.8, 36, 'z', 1, mats.tile);
  addBox(-16, 1.8, 36, -6, 3.0, 37.2, mats.wall);
  addBox(6, 1.8, 36, 16, 3.0, 37.2, mats.wall);
  addBarrel(-20, 1.8, 44, mats.barrelRust);
  addBarrel(20, 1.8, 42, mats.metal);

  // === MID & MID DOUBLE DOORS ===
  addBox(-22, 0, -14, -12, 7.5, 24, mats.wall);
  addBox(12, 0, 6, 22, 7.5, 24, mats.wall);
  // Mid Double Doors (narrow sniper crack!)
  addBox(-12, 0, -10, -1.3, 4.4, -8.4, mats.door);
  addBox(1.3, 0, -10, 12, 4.4, -8.4, mats.door);
  addBox(-12, 4.4, -10, 12, 7.5, -8.4, mats.wall);
  addBox(-12.2, 4.2, -10.3, 12.2, 4.7, -8.1, mats.beam, false); // Heavy lintel beam
  // Xbox crate
  addBox(6.5, 0, 1.5, 9.2, 1.45, 4.2, mats.crate);
  addBox(7.2, 0, 4.2, 9.2, 0.72, 6.0, mats.crate);

  // === SHORT A / CATWALK ===
  addBox(12, 0, -24, 21, 1.6, 6, mats.tile);
  addRamp(12, 0, 6, 20, 1.6, 13, 'z', -1, mats.tile);
  addBox(11.3, 1.6, -22, 12.2, 2.8, 4, mats.wall);
  addSandbags(15.5, 1.6, -10, 0);

  // === LONG A & LONG DOORS ===
  addBox(22, 0, 18, 33, 6.2, 20, mats.wall);
  addBox(40, 0, 18, 54, 6.2, 20, mats.wall);
  addBox(33, 3.8, 18, 40, 6.2, 20, mats.wall);
  addBox(33, 0, 18.4, 34.4, 3.8, 19.6, mats.door);
  addBox(38.6, 0, 18.4, 40, 3.8, 19.6, mats.door);
  addBox(44, 0, -2, 48, 2.1, 2, mats.crate);
  addBox(28, 0, -12, 31.5, 1.8, -8.5, mats.crate);
  addBarrel(49.5, 0, 4.5, mats.barrelRust);
  addBarrel(48.3, 0, 5.2, mats.metal);

  // === BOMBSITE A (Northeast elevated platform) ===
  addBox(22, 0, -48, 50, 1.6, -24, mats.tile);
  addRamp(36, 0, -24, 48, 1.6, -15, 'z', -1, mats.tile);
  addRamp(14, 0, -44, 22, 1.6, -34, 'x', 1, mats.tile);
  addBox(31, 1.6, -39, 34.5, 3.8, -35.5, mats.crate);
  addBox(34.5, 1.6, -39, 37.5, 2.9, -36.5, mats.crate);
  addBox(41, 1.6, -32, 44, 3.4, -29, mats.crate);
  addBox(46, 1.6, -47, 50, 3.3, -44, mats.crate);
  addBarrel(30.2, 1.6, -37.2, mats.metal);
  addSandbags(26, 1.6, -26, 0.35);
  const decalA = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), mats.siteA);
  decalA.rotation.x = -Math.PI / 2;
  decalA.position.set(36, 1.63, -33);
  group.add(decalA);

  // === B TUNNELS (West covered corridor with wooden ceiling beams & warm tungsten lamps) ===
  addBox(-54, 0, -16, -42, 6.2, -14, mats.tunnel);
  addBox(-33, 0, -16, -22, 6.2, -14, mats.tunnel);
  addBox(-42, 3.8, -16, -33, 6.2, -14, mats.tunnel);
  addBox(-54, 5.2, -14, -22, 6.2, 20, mats.tunnel);
  // Ceiling beams & atmospheric tunnel lamps
  for (const bz of [-8, 2, 12]) {
    addBox(-53.5, 4.7, bz - 0.3, -22.5, 5.2, bz + 0.3, mats.beam, false);
    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.14, 0.4),
      new THREE.MeshBasicMaterial({ color: 0xffdf9e })
    );
    bulb.position.set(-38, 4.65, bz);
    group.add(bulb);
  }
  const tunnelLight = new THREE.PointLight(0xffcb78, 18, 28, 1.6);
  tunnelLight.position.set(-38, 4.2, 2);
  group.add(tunnelLight);

  addBox(-40, 0, 2, -36, 5.2, 6, mats.tunnel);
  addBox(-50, 0, 8, -46, 1.7, 11, mats.crate);

  // === BOMBSITE B (Northwest enclosed site) ===
  addBox(-54, 0, -52, -22, 0.3, -16, mats.tile);
  addBox(-23, 0, -52, -21, 6.8, -42, mats.wall);
  addBox(-23, 0, -35, -21, 6.8, -28, mats.wall);
  addBox(-23, 0, -28, -21, 1.6, -22, mats.wall);
  addBox(-23, 3.6, -28, -21, 6.8, -22, mats.wall);
  addBox(-23, 0, -22, -21, 6.8, -16, mats.wall);
  addBox(-23, 3.8, -42, -21, 6.8, -35, mats.wall);
  addBox(-22.5, 0, -42, -21.5, 3.8, -40.2, mats.door);
  addBox(-22.5, 0, -36.8, -21.5, 3.8, -35, mats.door);
  addBox(-54, 0.3, -52, -38, 1.4, -44, mats.tile);
  addRamp(-44, 0.3, -44, -38, 1.4, -39, 'z', -1, mats.tile);
  addBox(-41, 0.3, -34, -37, 2.5, -30, mats.crate);
  addBox(-37, 0.3, -34, -34, 1.6, -31.5, mats.crate);
  addBox(-48, 0.3, -27, -44.5, 2.0, -23.5, mats.crate);
  addBarrel(-32.5, 0.3, -32.2, mats.barrelRust);
  addSandbags(-45, 1.4, -44.5, 0);
  const decalB = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), mats.siteB);
  decalB.rotation.x = -Math.PI / 2;
  decalB.position.set(-35, 0.33, -37);
  group.add(decalB);

  // === CT SPAWN (North) ===
  addBox(-14, 0, -52, 14, 0.2, -34, mats.tile);
  addBox(-10, 0.2, -40, -6.5, 1.8, -37, mats.crate);
  addBox(6, 0.2, -46, 9.5, 1.9, -43, mats.crate);
  addArchway(0, 0, -33, 24, 8.2, 3.2, 0);
  addArchway(0, 0, 18, 22, 8.0, 2.2, 0);

  // Desert palm trees & skyline domes/towers outside perimeter
  addPalmTree(-26, 0, 44, 1.15);
  addPalmTree(28, 0, 42, 1.05);
  addPalmTree(50, 0, -48, 1.2);
  addPalmTree(-50, 0, 34, 1.0);
  addPalmTree(-22, 0, -56, 1.3);

  addBox(-66, 0, -64, -56, 18, -44, mats.wall, false);
  addBox(56, 0, -40, 66, 21, -18, mats.wall, false);
  addBox(-18, 0, 56, 18, 16, 66, mats.wall, false);
  addBox(30, 0, -66, 54, 15, -56, mats.wall, false);
  // Iconic desert mosque dome silhouette in distant skyline
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7.5, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.trim);
  dome.position.set(42, 15, -61);
  group.add(dome);

  scene.add(group);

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

  const bombSites = [
    { name: 'A', x: 36, y: 1.6, z: -34, radius: 9.5 },
    { name: 'B', x: -36, y: 0.3, z: -36, radius: 9.5 }
  ];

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
