import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createSchoolSignTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Rich emerald green gradient background
  const grad = ctx.createLinearGradient(0, 0, 1024, 320);
  grad.addColorStop(0, '#065f46');
  grad.addColorStop(0.5, '#047857');
  grad.addColorStop(1, '#064e3b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 320);

  // Gold double border
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 992, 288);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, 964, 260);

  // School crest circle on the left
  ctx.save();
  ctx.translate(135, 160);
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  // Inner emblem star/lotus motif
  ctx.fillStyle = '#047857';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 42 : 20;
    const x = Math.cos(a - Math.PI / 2) * r;
    const y = Math.sin(a - Math.PI / 2) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Thai School Name
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 66px "Kanit", "Sarabun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.fillText('โรงเรียนน้ำโสมพิทยาคม', 585, 128);

  // Subtitle
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fde68a';
  ctx.font = '600 30px "Kanit", "Sarabun", sans-serif';
  ctx.fillText('NAMSOM PHITTHAYAKHOM SCHOOL', 585, 212);

  return finalizeTexture(canvas, anisotropy);
}

export function createBuildingPlaqueTexture(
  title: string,
  bgColor: string,
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px "Kanit", "Sarabun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);

  return finalizeTexture(canvas, anisotropy);
}

export function createFootballFieldTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Mowed grass stripes
  const stripeCount = 12;
  const stripeW = 1024 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#22c55e';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, 640);
  }

  // Crisp white pitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 8;

  // Outer pitch rectangle
  ctx.strokeRect(44, 44, 936, 552);

  // Center line
  ctx.beginPath();
  ctx.moveTo(512, 44);
  ctx.lineTo(512, 596);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(512, 320, 88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(512, 320, 10, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  ctx.strokeRect(44, 175, 130, 290);
  ctx.strokeRect(850, 175, 130, 290);

  // Goal areas
  ctx.strokeRect(44, 240, 52, 160);
  ctx.strokeRect(928, 240, 52, 160);

  return finalizeTexture(canvas, anisotropy);
}

export function createDomeCourtTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Cheerful sports court blue & teal floor
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 1024, 640);

  // Inner court
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(56, 56, 912, 528);

  // Key areas in warm orange
  ctx.fillStyle = '#f97316';
  ctx.fillRect(56, 220, 175, 200);
  ctx.fillRect(793, 220, 175, 200);

  // White court markings
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(56, 56, 912, 528);

  ctx.beginPath();
  ctx.moveTo(512, 56);
  ctx.lineTo(512, 584);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 320, 78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeRect(56, 220, 175, 200);
  ctx.strokeRect(793, 220, 175, 200);

  // 3-point arcs
  ctx.beginPath();
  ctx.arc(110, 320, 195, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(914, 320, 195, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();

  return finalizeTexture(canvas, anisotropy);
}

export function createRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 256, 4, 4);
  }

  // White shoulder edges
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 14, 512, 8);
  ctx.fillRect(0, 234, 512, 8);

  // Yellow center dashed line
  ctx.fillStyle = '#facc15';
  for (let x = 16; x < 512; x += 64) {
    ctx.fillRect(x, 123, 36, 10);
  }

  return finalizeTexture(canvas, anisotropy, 6, 1);
}

export function createPlazaTileTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 512);

  const cell = 64;
  for (let y = 0; y < 512; y += cell) {
    for (let x = 0; x < 512; x += cell) {
      const alt = ((x / cell + y / cell) % 2) === 0;
      ctx.fillStyle = alt ? '#e2e8f0' : '#f8fafc';
      ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
    }
  }

  return finalizeTexture(canvas, anisotropy, 4, 4);
}
