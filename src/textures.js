import * as THREE from 'three';

// Generates a real Sobel normal map directly from any loaded photorealistic image!
function buildNormalFromImage(img, strength = 2.6, repeatX = 1, repeatY = 1) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, size, size);
  const src = ctx.getImageData(0, 0, size, size).data;

  const outC = document.createElement('canvas');
  outC.width = size;
  outC.height = size;
  const oCtx = outC.getContext('2d');
  const outImg = oCtx.createImageData(size, size);
  const out = outImg.data;

  const lum = (x, y) => {
    const cx = (x + size) % size;
    const cy = (y + size) % size;
    const i = (cy * size + cx) * 4;
    return (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114) / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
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
      const idx = (y * size + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  const norm = new THREE.CanvasTexture(outC);
  norm.wrapS = THREE.RepeatWrapping;
  norm.wrapT = THREE.RepeatWrapping;
  norm.repeat.set(repeatX, repeatY);
  return norm;
}

function loadPhotoPBR(path, { repeatX = 1, repeatY = 1, roughness = 0.88, metalness = 0.04, normalStrength = 2.6, normalScale = 0.9, fallbackColor = 0xc5ad80 }) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness,
    metalness
  });
  const loader = new THREE.TextureLoader();
  loader.load(
    path,
    (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      mat.map = tex;
      if (tex.image) {
        mat.normalMap = buildNormalFromImage(tex.image, normalStrength, repeatX, repeatY);
        mat.normalScale = new THREE.Vector2(normalScale, normalScale);
      }
      mat.needsUpdate = true;
    },
    undefined,
    () => {
      mat.color.setHex(fallbackColor);
    }
  );
  return mat;
}

export function createDesertSky(scene) {
  const skyGeo = new THREE.SphereGeometry(200, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x3a6ea8) },
      midColor: { value: new THREE.Color(0x8fb1d0) },
      horizonColor: { value: new THREE.Color(0xe5cfa8) },
      sunDir: { value: new THREE.Vector3(0.46, 0.58, 0.34).normalize() }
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

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
                   mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x), u.y);
      }

      void main() {
        vec3 d = normalize(vWorldPos);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.26, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));

        // Realistic wispy desert cirrus clouds
        if (d.y > 0.03) {
          vec2 uv = d.xz / (d.y + 0.18) * 1.4;
          float c = noise(uv) * 0.6 + noise(uv * 2.3 + 4.1) * 0.3 + noise(uv * 5.2) * 0.1;
          float cloudMask = smoothstep(0.56, 0.82, c) * smoothstep(0.03, 0.22, d.y);
          col = mix(col, vec3(0.98, 0.94, 0.86), cloudMask * 0.55);
        }

        // Desert sun glow & crisp solar disc
        float sunAmt = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.90, 0.72) * pow(sunAmt, 36.0) * 0.62;
        col += vec3(1.0, 0.97, 0.90) * smoothstep(0.9965, 0.999, sunAmt) * 1.1;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  return sky;
}

export function createMaterials() {
  const makeSiteDecal = (letter) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(170, 24, 18, 0.82)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(182, 24, 18, 0.88)';
    ctx.font = 'bold 148px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 128, 136);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.95 });
  };

  return {
    sand: loadPhotoPBR('./textures/sand.jpg', { repeatX: 18, repeatY: 18, roughness: 0.95, metalness: 0.0, normalStrength: 2.2, normalScale: 0.8 }),
    wall: loadPhotoPBR('./textures/wall.jpg', { repeatX: 2, repeatY: 1, roughness: 0.90, metalness: 0.02, normalStrength: 3.0, normalScale: 1.05 }),
    tunnel: loadPhotoPBR('./textures/tunnel.jpg', { repeatX: 2, repeatY: 1, roughness: 0.92, metalness: 0.05, normalStrength: 3.4, normalScale: 1.15 }),
    tile: loadPhotoPBR('./textures/tile.jpg', { repeatX: 5, repeatY: 5, roughness: 0.84, metalness: 0.03, normalStrength: 2.6, normalScale: 0.9 }),
    crate: loadPhotoPBR('./textures/crate.jpg', { repeatX: 1, repeatY: 1, roughness: 0.78, metalness: 0.12, normalStrength: 3.2, normalScale: 1.1 }),
    door: loadPhotoPBR('./textures/door.jpg', { repeatX: 1, repeatY: 1, roughness: 0.68, metalness: 0.25, normalStrength: 3.0, normalScale: 1.05 }),
    trim: new THREE.MeshStandardMaterial({ color: 0xa68d68, roughness: 0.88, metalness: 0.02 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x35403b, roughness: 0.36, metalness: 0.78 }),
    barrelRust: new THREE.MeshStandardMaterial({ color: 0x5c3624, roughness: 0.48, metalness: 0.62 }),
    sandbag: new THREE.MeshStandardMaterial({ color: 0x9e8b66, roughness: 0.96, metalness: 0.0 }),
    beam: new THREE.MeshStandardMaterial({ color: 0x422d1a, roughness: 0.85, metalness: 0.04 }),
    palmTrunk: new THREE.MeshStandardMaterial({ color: 0x6b533b, roughness: 0.92, metalness: 0.0 }),
    palmLeaf: new THREE.MeshStandardMaterial({ color: 0x3d5c2b, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide }),
    siteA: makeSiteDecal('A'),
    siteB: makeSiteDecal('B')
  };
}
