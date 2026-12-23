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
