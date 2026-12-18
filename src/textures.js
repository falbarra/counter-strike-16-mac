import * as THREE from 'three';

function makeCanvas(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

export function createMaterials() {
  // Dust2 sandy ground
  const sandTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8b083';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(155,128,84,0.22)' : 'rgba(225,205,165,0.2)';
      ctx.fillRect((i * 37) % w, (i * 73) % h, 14 + (i % 18), 6 + (i % 10));
    }
    addNoise(ctx, w, h, 16);
  });
  sandTex.repeat.set(16, 16);

  // Sandstone block wall (classic Dust2)
  const wallTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cbb48a';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 32;
      for (let c = -1; c < 5; c++) {
        const x = c * 64 + offset;
        const y = r * rh;
        const shade = ((r * 7 + c * 13) % 16) - 8;
        ctx.fillStyle = `rgb(${204 + shade}, ${180 + shade}, ${138 + shade})`;
        ctx.fillRect(x + 2, y + 2, 60, rh - 4);
      }
      ctx.fillStyle = '#8d7958';
      ctx.fillRect(0, r * rh, w, 2);
    }
    // Lower weathering band
    const grad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    grad.addColorStop(0, 'rgba(92,76,50,0)');
    grad.addColorStop(1, 'rgba(92,76,50,0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    addNoise(ctx, w, h, 14);
  });

  // Dark stone tunnel wall
  const tunnelTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b7b62';
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) {
      ctx.fillStyle = '#5e5240';
      ctx.fillRect(0, r * (h / 6), w, 3);
      for (let c = 0; c < 4; c++) {
        const ox = (r % 2) * 32;
        ctx.fillRect((c * 64 + ox) % w, r * (h / 6), 3, h / 6);
      }
    }
    addNoise(ctx, w, h, 18);
  });

  // Stone tile floor (sites & CT)
  const tileTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b4a17e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#7e6e53';
    ctx.lineWidth = 3;
    for (let x = 0; x <= w; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    addNoise(ctx, w, h, 13);
  });
  tileTex.repeat.set(4, 4);

  // Classic CS 1.6 wooden crate
  const crateTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9a7143';
    ctx.fillRect(0, 0, w, h);
    // Planks
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#8c653a' : '#a37949';
      ctx.fillRect(0, y, w, 30);
      ctx.fillStyle = '#5c3f21';
      ctx.fillRect(0, y + 30, w, 2);
    }
    // Outer frame
    ctx.strokeStyle = '#6c4b27';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, w - 22, h - 22);
    // Diagonal brace
    ctx.beginPath();
    ctx.moveTo(20, 20);
    ctx.lineTo(w - 20, h - 20);
    ctx.lineWidth = 18;
    ctx.stroke();
    // Stencil mark
    ctx.fillStyle = 'rgba(30,22,12,0.55)';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('CS-1.6', 78, 136);
    addNoise(ctx, w, h, 14);
  });

  // Heavy green/brown military double doors
  const doorTex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c4b37';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? '#544330' : '#65523d';
      ctx.fillRect(x, 0, 30, h);
      ctx.fillStyle = '#33281b';
      ctx.fillRect(x + 30, 0, 2, h);
    }
    // Iron bands
    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(0, 42, w, 16);
    ctx.fillRect(0, h - 58, w, 16);
    addNoise(ctx, w, h, 12);
  });

  // Bombsite A & B spray decal
  const makeSiteDecal = (letter) => {
    const tex = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(185, 32, 24, 0.85)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(195, 32, 24, 0.9)';
      ctx.font = 'bold 148px Impact, Arial Black, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, w / 2, h / 2 + 8);
    });
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  };

  return {
    sand: new THREE.MeshLambertMaterial({ map: sandTex }),
    wall: new THREE.MeshLambertMaterial({ map: wallTex }),
    tunnel: new THREE.MeshLambertMaterial({ map: tunnelTex }),
    tile: new THREE.MeshLambertMaterial({ map: tileTex }),
    crate: new THREE.MeshLambertMaterial({ map: crateTex }),
    door: new THREE.MeshLambertMaterial({ map: doorTex }),
    trim: new THREE.MeshLambertMaterial({ color: 0x9b8665 }),
    metal: new THREE.MeshLambertMaterial({ color: 0x4b5358 }),
    siteA: makeSiteDecal('A'),
    siteB: makeSiteDecal('B')
  };
}
