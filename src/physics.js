// GoldSrc-inspired player movement & AABB collision physics
export const PLAYER_RADIUS = 0.42;
export const STAND_HEIGHT = 1.75;
export const CROUCH_HEIGHT = 1.15;
export const STAND_EYE = 1.56;
export const CROUCH_EYE = 0.98;

const GRAVITY = 21.5;
const JUMP_SPEED = 7.6;
const GROUND_ACCEL = 11.5;
const AIR_ACCEL = 14.0;
const AIR_MAX_WISH = 1.35; // Enables subtle CS 1.6 air-strafe & bunny-hop control
const FRICTION = 6.2;
const STOP_SPEED = 1.8;
const STEP_HEIGHT = 0.55;

export function createPlayerPhysics(spawnPos) {
  return {
    x: spawnPos.x,
    y: spawnPos.y,
    z: spawnPos.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: spawnPos.yaw || 0,
    pitch: 0,
    onGround: false,
    crouching: false,
    eyeHeight: STAND_EYE,
    stepDist: 0
  };
}

export function stepPlayerPhysics(p, input, dt, map, maxSpeed) {
  // Smooth crouch transition
  const wantCrouch = input.crouch;
  if (wantCrouch) {
    p.crouching = true;
  } else if (p.crouching) {
    // Check headroom before standing
    if (!collidesBox(p.x, p.y, p.z, PLAYER_RADIUS, STAND_HEIGHT, map.colliders)) {
      p.crouching = false;
    }
  }
  const targetEye = p.crouching ? CROUCH_EYE : STAND_EYE;
  p.eyeHeight += (targetEye - p.eyeHeight) * Math.min(1, dt * 16);
  const height = p.crouching ? CROUCH_HEIGHT : STAND_HEIGHT;

  // Desired move vector in XZ
  const forwardX = -Math.sin(p.yaw);
  const forwardZ = -Math.cos(p.yaw);
  const rightX = Math.cos(p.yaw);
  const rightZ = -Math.sin(p.yaw);

  let wishX = forwardX * input.moveForward + rightX * input.moveRight;
  let wishZ = forwardZ * input.moveForward + rightZ * input.moveRight;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 0.001) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  let speedCap = maxSpeed;
  if (p.crouching) speedCap *= 0.48;
  else if (input.walk) speedCap *= 0.56;

  if (p.onGround) {
    // Friction
    const spd = Math.hypot(p.vx, p.vz);
    if (spd > 0.001) {
      const control = spd < STOP_SPEED ? STOP_SPEED : spd;
      const drop = control * FRICTION * dt;
      const newSpd = Math.max(0, spd - drop) / spd;
      p.vx *= newSpd;
      p.vz *= newSpd;
    }

    // Ground accelerate
    if (wishLen > 0.001) {
      const curSpeed = p.vx * wishX + p.vz * wishZ;
      const addSpeed = speedCap - curSpeed;
      if (addSpeed > 0) {
        const accelSpeed = Math.min(addSpeed, GROUND_ACCEL * speedCap * dt);
        p.vx += wishX * accelSpeed;
        p.vz += wishZ * accelSpeed;
      }
    }

    if (input.jump) {
      p.vy = JUMP_SPEED;
      p.onGround = false;
    }
  } else {
    // Air accelerate (GoldSrc air-strafe!)
    if (wishLen > 0.001) {
      const wishSpd = Math.min(speedCap, AIR_MAX_WISH);
      const curSpeed = p.vx * wishX + p.vz * wishZ;
      const addSpeed = wishSpd - curSpeed;
      if (addSpeed > 0) {
        const accelSpeed = Math.min(addSpeed, AIR_ACCEL * speedCap * dt);
        p.vx += wishX * accelSpeed;
        p.vz += wishZ * accelSpeed;
      }
    }
    p.vy -= GRAVITY * dt;
  }

  // Horizontal move with step-up and sliding
  const prevX = p.x;
  const prevZ = p.z;

  const nextX = p.x + p.vx * dt;
  if (!collidesBox(nextX, p.y, p.z, PLAYER_RADIUS, height, map.colliders)) {
    p.x = nextX;
  } else if (p.onGround && !collidesBox(nextX, p.y + STEP_HEIGHT, p.z, PLAYER_RADIUS, height, map.colliders)) {
    p.x = nextX;
    p.y = findFloorUnder(p.x, p.y + STEP_HEIGHT, p.z, PLAYER_RADIUS, map);
  } else {
    p.vx = 0;
  }

  const nextZ = p.z + p.vz * dt;
  if (!collidesBox(p.x, p.y, nextZ, PLAYER_RADIUS, height, map.colliders)) {
    p.z = nextZ;
  } else if (p.onGround && !collidesBox(p.x, p.y + STEP_HEIGHT, nextZ, PLAYER_RADIUS, height, map.colliders)) {
    p.z = nextZ;
    p.y = findFloorUnder(p.x, p.y + STEP_HEIGHT, p.z, PLAYER_RADIUS, map);
  } else {
    p.vz = 0;
  }

  // Vertical move + ramp & floor resolution
  const nextY = p.y + p.vy * dt;
  const floorY = findFloorUnder(p.x, p.y + 0.35, p.z, PLAYER_RADIUS, map);

  if (nextY <= floorY) {
    p.y = floorY;
    p.vy = 0;
    p.onGround = true;
  } else if (p.vy > 0 && collidesBox(p.x, nextY, p.z, PLAYER_RADIUS, height, map.colliders)) {
    p.vy = 0;
  } else {
    p.y = nextY;
    // Stick smoothly when walking down ramps
    if (p.onGround && p.vy <= 0 && p.y - floorY <= STEP_HEIGHT) {
      p.y = floorY;
      p.onGround = true;
    } else {
      p.onGround = false;
    }
  }

  // World bounds safety
  p.x = Math.max(-53, Math.min(53, p.x));
  p.z = Math.max(-53, Math.min(53, p.z));

  const moved = Math.hypot(p.x - prevX, p.z - prevZ);
  if (p.onGround && !input.walk && !p.crouching) {
    p.stepDist += moved;
  }
  return moved;
}

export function collidesBox(x, y, z, r, h, colliders) {
  const minX = x - r, maxX = x + r;
  const minY = y + 0.05, maxY = y + h;
  const minZ = z - r, maxZ = z + r;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.isRamp) continue;
    if (maxX > c.minX && minX < c.maxX &&
        maxY > c.minY && minY < c.maxY &&
        maxZ > c.minZ && minZ < c.maxZ) {
      return true;
    }
  }
  return false;
}

export function findFloorUnder(x, y, z, r, map) {
  let highest = 0;
  const minX = x - r, maxX = x + r;
  const minZ = z - r, maxZ = z + r;

  for (let i = 0; i < map.colliders.length; i++) {
    const c = map.colliders[i];
    if (maxX <= c.minX || minX >= c.maxX || maxZ <= c.minZ || minZ >= c.maxZ) continue;
    if (c.isRamp) {
      const t = c.rampAxis === 'z'
        ? Math.max(0, Math.min(1, (z - c.minZ) / (c.maxZ - c.minZ)))
        : Math.max(0, Math.min(1, (x - c.minX) / (c.maxX - c.minX)));
      const ry = c.rampDir > 0
        ? c.minY + t * (c.maxY - c.minY)
        : c.maxY - t * (c.maxY - c.minY);
      if (ry <= y + 0.45 && ry > highest) highest = ry;
    } else if (c.maxY <= y + 0.15 && c.maxY > highest) {
      highest = c.maxY;
    }
  }
  return highest;
}
