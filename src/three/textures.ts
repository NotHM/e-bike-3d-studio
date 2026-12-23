import * as THREE from 'three';

function finalizeColorTexture(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createBatteryLogoTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 4;
  for (let i = -160; i < 560; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 100, 160);
    ctx.stroke();
  }

  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(64, 34);
  ctx.lineTo(42, 86);
  ctx.lineTo(60, 86);
  ctx.lineTo(48, 128);
  ctx.lineTo(82, 72);
  ctx.lineTo(64, 72);
  ctx.closePath();
  ctx.fill();

  ctx.font = '900 58px Outfit, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f97316';
  ctx.fillText('TAMO', 96, 84);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('BYKE', 278, 84);

  return finalizeColorTexture(c, anisotropy);
}

export function createT73PlateTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#14161a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#333842';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.font = '900 76px Outfit, Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('T73', 128, 68);

  return finalizeColorTexture(c, anisotropy);
}

export function createMT1PlateTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#15171c';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#2d313b';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.font = '900 72px Outfit, Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MT1', 128, 68);

  return finalizeColorTexture(c, anisotropy);
}

export function createRgbStripTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#ff2a2a');
  grad.addColorStop(0.24, '#ffaa00');
  grad.addColorStop(0.48, '#22e564');
  grad.addColorStop(0.74, '#0ea5e9');
  grad.addColorStop(1.0, '#a855f7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  return finalizeColorTexture(c, anisotropy);
}

export function createAwwBadgeTexture(
  bgColor = '#111318',
  fgColor = '#f8fafc',
  anisotropy = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 140;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 140);

  // Stylized geometric AWW monogram matching the cargo scooter plate
  ctx.fillStyle = fgColor;
  ctx.font = '900 italic 66px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AWW', 128, 74);

  return finalizeColorTexture(c, anisotropy);
}

export function createPerfMetalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#242730';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#0f1116';
  for (let y = 12; y < 256; y += 20) {
    for (let x = 12; x < 256; x += 20) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeColorTexture(c, anisotropy);
}

export function createCargoFloorTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4d8df';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#aeb5c2';
  ctx.lineWidth = 3;
  for (let i = 16; i < 256; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 12);
    ctx.lineTo(i, 244);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, i);
    ctx.lineTo(244, i);
    ctx.stroke();
  }
  return finalizeColorTexture(c, anisotropy);
}

export function createBigniuTankTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 180;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 180);

  ctx.font = '900 italic 74px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillText('BIGNIU', 258, 96);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('BIGNIU', 256, 92);

  return finalizeColorTexture(c, anisotropy);
}

export function createBullEmblemTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(128, 200);
  ctx.lineTo(94, 134);
  ctx.lineTo(100, 100);
  ctx.lineTo(128, 114);
  ctx.lineTo(156, 100);
  ctx.lineTo(162, 134);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(98, 110);
  ctx.quadraticCurveTo(46, 94, 58, 42);
  ctx.quadraticCurveTo(72, 78, 106, 96);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(158, 110);
  ctx.quadraticCurveTo(210, 94, 198, 42);
  ctx.quadraticCurveTo(184, 78, 150, 96);
  ctx.closePath();
  ctx.fill();

  return finalizeColorTexture(c, anisotropy);
}

export function createPhoneScreenTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e293b');
  grad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 180, 74, 0.75 * Math.PI, 2.25 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 56px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('20', 128, 174);
  ctx.font = '600 18px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('MPH', 128, 214);

  const colors = ['#38bdf8', '#f97316', '#22c55e', '#a855f7', '#eab308', '#ec4899'];
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillStyle = colors[r * 3 + col];
      ctx.beginPath();
      ctx.roundRect(38 + col * 64, 300 + r * 64, 48, 48, 12);
      ctx.fill();
    }
  }

  return finalizeColorTexture(c, anisotropy);
}

export function createLCDTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 152);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 58px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('00.0', 128, 84);
  ctx.font = '700 18px sans-serif';
  ctx.fillStyle = '#22c55e';
  ctx.fillText('PAS 1   BAT 85%', 128, 128);

  return finalizeColorTexture(c, anisotropy);
}

export function createBrushedMetalBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const shade = 112 + ((y * 37) % 32);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGekkoDecalTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 140;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b6e026';
  ctx.fillRect(0, 0, 512, 140);

  ctx.fillStyle = '#18181b';
  ctx.font = '900 italic 72px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Gekko', 256, 72);

  return finalizeColorTexture(c, anisotropy);
}

export function createGekkoMeshSeatTexture(anisotropy = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#17191f';
  ctx.fillRect(0, 0, 256, 512);

  // Breathable mesh lumbar band
  ctx.fillStyle = '#333945';
  ctx.fillRect(24, 210, 208, 130);
  ctx.fillStyle = '#101216';
  for (let y = 216; y < 336; y += 10) {
    for (let x = 30; x < 226; x += 10) {
      ctx.fillRect(x, y, 5, 5);
    }
  }

  // Stylized HP headrest emblem
  ctx.fillStyle = '#0ea5e9';
  ctx.font = '900 44px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HP', 128, 74);

  return finalizeColorTexture(c, anisotropy);
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function pseudoHash(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/**
 * Vulcanized tire rubber micro-grain bump map with subtle mold striations.
 * Safe under headless Node canvas shim (no ImageBitmap/OffscreenCanvas).
 */
export function createTireRubberBumpTexture(repeatX = 6, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7e7e7e';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const n = pseudoHash(x, y, 17);
      const shade = Math.round(98 + n * 58);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Subtle circumferential mold lines
  ctx.strokeStyle = '#5c5c5c';
  ctx.lineWidth = 1;
  for (let y = 16; y < 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }

  return finalizeDataTexture(c, repeatX, repeatY);
}

/**
 * 2x2 diagonal carbon fiber twill weave color texture.
 */
export function createCarbonTwillTexture(
  anisotropy = 4,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#121418';
  ctx.fillRect(0, 0, 128, 128);

  const cell = 16;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const phase = (col + row) % 4;
      const isWarp = phase < 2;
      const grad = isWarp
        ? ctx.createLinearGradient(col * cell, row * cell, (col + 1) * cell, row * cell)
        : ctx.createLinearGradient(col * cell, row * cell, col * cell, (row + 1) * cell);
      if (isWarp) {
        grad.addColorStop(0, '#14171d');
        grad.addColorStop(0.5, '#2b303a');
        grad.addColorStop(1, '#14171d');
      } else {
        grad.addColorStop(0, '#0f1115');
        grad.addColorStop(0.5, '#1e222a');
        grad.addColorStop(1, '#0f1115');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(col * cell, row * cell, cell - 1, cell - 1);
    }
  }

  const tex = finalizeColorTexture(c, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * 2x2 diagonal carbon fiber twill weave height/bump texture.
 */
export function createCarbonTwillBumpTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, 128, 128);

  const cell = 16;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const phase = (col + row) % 4;
      const isWarp = phase < 2;
      const grad = isWarp
        ? ctx.createLinearGradient(col * cell, row * cell, (col + 1) * cell, row * cell)
        : ctx.createLinearGradient(col * cell, row * cell, col * cell, (row + 1) * cell);
      grad.addColorStop(0, '#444444');
      grad.addColorStop(0.5, isWarp ? '#dadada' : '#bdbdbd');
      grad.addColorStop(1, '#444444');
      ctx.fillStyle = grad;
      ctx.fillRect(col * cell + 0.5, row * cell + 0.5, cell - 1, cell - 1);
    }
  }

  return finalizeDataTexture(c, repeatX, repeatY);
}

/**
 * 2x2 carbon twill roughness contrast map (warp vs weft specular shift).
 */
export function createCarbonTwillRoughnessTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5a5a5a';
  ctx.fillRect(0, 0, 128, 128);

  const cell = 16;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const isWarp = (col + row) % 4 < 2;
      ctx.fillStyle = isWarp ? '#404040' : '#787878';
      ctx.fillRect(col * cell, row * cell, cell, cell);
    }
  }

  return finalizeDataTexture(c, repeatX, repeatY);
}

/**
 * Pebbled leather bump map, optionally with diamond-stitched seams.
 */
export function createLeatherGrainBumpTexture(
  diamondStitched = false,
  repeatX = 3,
  repeatY = 3
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8a8a8a';
  ctx.fillRect(0, 0, 128, 128);

  // Pebbled hide micro-cells
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const n = pseudoHash(x, y, 73);
      const shade = Math.round(115 + n * 75);
      const ox = (pseudoHash(x, y, 91) - 0.5) * 1.5;
      const oy = (pseudoHash(x, y, 107) - 0.5) * 1.5;
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.arc(x + 2 + ox, y + 2 + oy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (diamondStitched) {
    ctx.strokeStyle = '#2d2d2d';
    ctx.lineWidth = 2.2;
    const step = 32;
    for (let i = -128; i < 256; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i + 128, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
    }

    // Subtle stitch highlight dots along grooves
    ctx.fillStyle = '#e5e5e5';
    for (let i = -128; i < 256; i += step) {
      for (let t = 0; t <= 128; t += 8) {
        ctx.fillRect(i + t - 1, t - 1, 2, 2);
        ctx.fillRect(i + 128 - t - 1, t - 1, 2, 2);
      }
    }
  }

  return finalizeDataTexture(c, repeatX, repeatY);
}

/**
 * Diamond-knurled billet aluminum / rubber handlebar grip bump map.
 */
export function createDiamondKnurlBumpTexture(repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#262626';
  ctx.lineWidth = 2.5;
  const step = 12;
  for (let i = -128; i < 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }

  return finalizeDataTexture(c, repeatX, repeatY);
}

/**
 * Fine matte powder-coat orange-peel micro-bump map.
 */
export function createPowderCoatBumpTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const n = pseudoHash(x, y, 211);
      const shade = Math.round(112 + n * 34);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  return finalizeDataTexture(c, repeatX, repeatY);
}

/**
 * Subtle powder-coat roughness variation map.
 */
export function createPowderCoatRoughnessTexture(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#606060';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const n = pseudoHash(x, y, 307);
      const shade = Math.round(74 + n * 36);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 4, 4);
    }
  }

  return finalizeDataTexture(c, repeatX, repeatY);
}
