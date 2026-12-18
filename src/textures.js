import * as THREE from 'three';

function makeCanvas(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  return canvas;
}

function addNoise(ctx, w, h, amount = 14) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount * 2;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

// Sobel height-to-normal generator for crisp PBR lighting relief on sandstone, crates, and metal
function makeNormalMap(srcCanvas, strength = 2.2) {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const sCtx = srcCanvas.getContext('2d');
  const src = sCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const oCtx = outCanvas.getContext('2d');
  const outImg = oCtx.createImageData(w, h);
  const out = outImg.data;

  const lum = (x, y) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    const i = (cy * w + cx) * 4;
    return (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = lum(x - 1, y - 1), t = lum(x, y - 1), tr = lum(x + 1, y - 1);
      const l = lum(x - 1, y), r = lum(x + 1, y);
      const bl = lum(x - 1, y + 1), b = lum(x, y + 1), br = lum(x + 1, y + 1);
      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function toTex(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createDesertSky(scene) {
  const skyGeo = new THREE.SphereGeometry(185, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x4b7cb5) },
      midColor: { value: new THREE.Color(0x9fb8cf) },
      horizonColor: { value: new THREE.Color(0xdcc7a1) },
      sunDir: { value: new THREE.Vector3(0.45, 0.62, 0.32).normalize() }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));
        float sunAmt = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.92, 0.75) * pow(sunAmt, 42.0) * 0.55;
        col += vec3(1.0, 0.97, 0.88) * smoothstep(0.996, 0.999, sunAmt) * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  return sky;
}

export function createMaterials() {
  // 1. Dust2 packed desert sand & pebbles
  const sandC = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c5ad80';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(138,112,72,0.24)' : 'rgba(228,208,168,0.18)';
      ctx.fillRect((i * 53) % w, (i * 97) % h, 18 + (i % 28), 6 + (i % 12));
    }
    // Wind-blown sand ripples
    ctx.strokeStyle = 'rgba(148,120,78,0.18)';
    ctx.lineWidth = 3;
    for (let y = 12; y < h; y += 26) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.03 + y) * 4);
      }
      ctx.stroke();
    }
    addNoise(ctx, w, h, 16);
  });
  const sandNorm = makeNormalMap(sandC, 1.8);
  sandNorm.repeat.set(16, 16);

  // 2. Authentic Dust2 weathered sandstone blocks with mortar & lower grime
  const wallC = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8b186';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 64;
      for (let c = -1; c < 6; c++) {
        const x = c * 128 + offset;
        const y = r * rh;
        const shade = ((r * 11 + c * 17) % 22) - 11;
        ctx.fillStyle = `rgb(${202 + shade}, ${179 + shade}, ${136 + shade})`;
        ctx.fillRect(x + 3, y + 3, 122, rh - 6);
        // Subtle sandstone pitting
        ctx.fillStyle = 'rgba(92,75,48,0.14)';
        ctx.fillRect(x + 12 + (c * 19) % 70, y + 10, 26, 8);
      }
      ctx.fillStyle = '#7f6c4c';
      ctx.fillRect(0, r * rh, w, 3);
    }
    // Decorative upper frieze band
    ctx.fillStyle = 'rgba(110, 92, 62, 0.35)';
    ctx.fillRect(0, 18, w, 12);
    // Lower dust weathering gradient
    const grad = ctx.createLinearGradient(0, h * 0.65, 0, h);
    grad.addColorStop(0, 'rgba(72,58,38,0)');
    grad.addColorStop(1, 'rgba(72,58,38,0.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);
    addNoise(ctx, w, h, 15);
  });
  const wallNorm = makeNormalMap(wallC, 2.5);

  // 3. Dark stone tunnel masonry
  const tunnelC = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7a6b55';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      const rh = h / 8;
      for (let c = 0; c < 5; c++) {
        const ox = (r % 2) * 48;
        const shade = ((r * 9 + c * 13) % 18) - 9;
        ctx.fillStyle = `rgb(${118 + shade}, ${104 + shade}, ${82 + shade})`;
        ctx.fillRect((c * 102 + ox) % w + 2, r * rh + 2, 98, rh - 4);
      }
      ctx.fillStyle = '#483e30';
      ctx.fillRect(0, r * rh, w, 4);
    }
    addNoise(ctx, w, h, 18);
  });
  const tunnelNorm = makeNormalMap(tunnelC, 3.0);

  // 4. Sandstone paving tiles (sites & CT)
  const tileC = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b19d79';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      for (let y = 0; y < h; y += 64) {
        const s = ((x * 3 + y * 5) % 16) - 8;
        ctx.fillStyle = `rgb(${178 + s}, ${158 + s}, ${122 + s})`;
        ctx.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    ctx.strokeStyle = '#6f6048';
    ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    addNoise(ctx, w, h, 13);
  });
  const tileNorm = makeNormalMap(tileC, 2.1);
  tileNorm.repeat.set(4, 4);

  // 5. Classic CS 1.6 heavy military wooden crate with iron corners
  const crateC = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8f6639';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 42) {
      ctx.fillStyle = y % 84 === 0 ? '#845d33' : '#996e40';
      ctx.fillRect(0, y, w, 39);
      ctx.fillStyle = '#4f351a';
      ctx.fillRect(0, y + 39, w, 3);
    }
    ctx.strokeStyle = '#614221';
    ctx.lineWidth = 38;
    ctx.strokeRect(19, 19, w - 38, h - 38);
    ctx.beginPath();
    ctx.moveTo(36, 36);
    ctx.lineTo(w - 36, h - 36);
    ctx.lineWidth = 30;
    ctx.stroke();
    // Corner metal brackets + bolts
    ctx.fillStyle = '#3b3e40';
    [[0,0],[w-44,0],[0,h-44],[w-44,h-44]].forEach(([bx, by]) => ctx.fillRect(bx, by, 44, 44));
    ctx.fillStyle = 'rgba(28, 20, 10, 0.58)';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('ORDNANCE', 148, 250);
    ctx.font = 'bold 34px monospace';
    ctx.fillText('7.62 NATO', 160, 294);
    addNoise(ctx, w, h, 16);
  });
  const crateNorm = makeNormalMap(crateC, 2.8);

  // 6. Heavy wooden & iron Dust2 double doors
  const doorC = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#574633';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 48) {
      ctx.fillStyle = x % 96 === 0 ? '#4e3e2c' : '#604e39';
      ctx.fillRect(x, 0, 45, h);
      ctx.fillStyle = '#2d2318';
      ctx.fillRect(x + 45, 0, 3, h);
    }
    ctx.fillStyle = '#2a2c2e';
    ctx.fillRect(0, 82, w, 30);
    ctx.fillRect(0, h - 112, w, 30);
    // Rivets
    ctx.fillStyle = '#5c6064';
    for (let x = 24; x < w; x += 64) {
      ctx.beginPath(); ctx.arc(x, 97, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x, h - 97, 6, 0, Math.PI * 2); ctx.fill();
    }
    addNoise(ctx, w, h, 14);
  });
  const doorNorm = makeNormalMap(doorC, 2.6);

  // 7. Bombsite A / B spray decal
  const makeSiteDecal = (letter) => {
    const c = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(178, 28, 20, 0.85)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(190, 28, 20, 0.9)';
      ctx.font = 'bold 148px Impact, Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, w / 2, h / 2 + 8);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.9 });
  };

  return {
    sand: new THREE.MeshStandardMaterial({ map: toTex(sandC, 16, 16), normalMap: sandNorm, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.95, metalness: 0.0 }),
    wall: new THREE.MeshStandardMaterial({ map: toTex(wallC, 1, 1), normalMap: wallNorm, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.9, metalness: 0.02 }),
    tunnel: new THREE.MeshStandardMaterial({ map: toTex(tunnelC, 1, 1), normalMap: tunnelNorm, normalScale: new THREE.Vector2(1.0, 1.0), roughness: 0.92, metalness: 0.04 }),
    tile: new THREE.MeshStandardMaterial({ map: toTex(tileC, 4, 4), normalMap: tileNorm, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.85, metalness: 0.02 }),
    crate: new THREE.MeshStandardMaterial({ map: toTex(crateC, 1, 1), normalMap: crateNorm, normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.78, metalness: 0.08 }),
    door: new THREE.MeshStandardMaterial({ map: toTex(doorC, 1, 1), normalMap: doorNorm, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.72, metalness: 0.18 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x8f7958, roughness: 0.88, metalness: 0.02 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3b4640, roughness: 0.45, metalness: 0.65 }),
    barrelRust: new THREE.MeshStandardMaterial({ color: 0x5c3a28, roughness: 0.55, metalness: 0.55 }),
    sandbag: new THREE.MeshStandardMaterial({ color: 0xa6936c, roughness: 0.96, metalness: 0.0 }),
    beam: new THREE.MeshStandardMaterial({ color: 0x4b3520, roughness: 0.85, metalness: 0.05 }),
    siteA: makeSiteDecal('A'),
    siteB: makeSiteDecal('B')
  };
}
