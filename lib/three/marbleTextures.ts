import * as THREE from 'three';
import type { MarbleFinishSpec } from '@/lib/architectureConfig';

/**
 * Deterministic 2D hash + smooth value noise for seamless tileable procedural marble.
 * Uses periodic lattice wrapping so textures tile cleanly with RepeatWrapping.
 */
function hash2D(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = x * 374761393 + y * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function tileableNoise(
  u: number,
  v: number,
  freq: number,
  seed: number,
): number {
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  // Quintic Hermite fade curve
  const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);

  const n00 = hash2D(ix, iy, freq, seed);
  const n10 = hash2D(ix + 1, iy, freq, seed);
  const n01 = hash2D(ix, iy + 1, freq, seed);
  const n11 = hash2D(ix + 1, iy + 1, freq, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmTileable(
  u: number,
  v: number,
  baseFreq: number,
  octaves: number,
  seed: number,
): number {
  let value = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += tileableNoise(u, v, freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / norm;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface MarbleTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates a paired set of seamless Carrara/Calacatta/Alabaster marble textures:
 * - Albedo map (sRGB) with layered mineral veins and subtle cloudy breccia warmth
 * - Bump map (linear) with fine honed micro-relief along vein fissures
 * - Roughness map (linear) giving slight luster contrast between calcite and veins
 */
export function createMarbleTextureSet(
  spec: MarbleFinishSpec,
  maxAnisotropy: number,
  size = 384,
  seed = 17,
  repeat = 2,
): MarbleTextureSet {
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const baseRgb = hexToRgb(spec.baseHex);
  const vein1Rgb = hexToRgb(spec.veinPrimaryHex);
  const vein2Rgb = hexToRgb(spec.veinSecondaryHex);
  const warmRgb = hexToRgb(spec.warmAccentHex);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Domain warping for natural geological marble flow (3 octaves for snappy generation)
      const warpX = fbmTileable(u, v, 4, 3, seed);
      const warpY = fbmTileable(u + 0.37, v + 0.19, 4, 3, seed + 101);
      const fineNoise = tileableNoise(u, v, 24, seed + 211);

      // Primary diagonal marble vein bands (periodic on 2*PI)
      const diagA = (u * 2 + v * 1) * Math.PI * 2 + warpX * 5.2 + warpY * 2.1;
      const veinRawA = Math.abs(Math.sin(diagA));
      const primaryVein = Math.pow(1 - veinRawA, 6.8);

      // Secondary wispy feathered veins
      const diagB = (u * 1 - v * 2) * Math.PI * 2 + warpY * 6.4 - warpX * 2.3;
      const veinRawB = Math.abs(Math.sin(diagB));
      const secondaryVein = Math.pow(1 - veinRawB, 4.6) * 0.68;

      // Subtle warm cloudy limestone/breccia drift
      const cloud = fbmTileable(u + warpX * 0.15, v + warpY * 0.15, 4, 2, seed + 53);
      const cloudMix = Math.max(0, (cloud - 0.36) * 1.2) * 0.45;

      let r = lerp(baseRgb[0], warmRgb[0], cloudMix);
      let g = lerp(baseRgb[1], warmRgb[1], cloudMix);
      let b = lerp(baseRgb[2], warmRgb[2], cloudMix);

      r = lerp(r, vein2Rgb[0], Math.min(1, secondaryVein));
      g = lerp(g, vein2Rgb[1], Math.min(1, secondaryVein));
      b = lerp(b, vein2Rgb[2], Math.min(1, secondaryVein));

      const pWeight = Math.min(0.9, primaryVein * 0.95);
      r = lerp(r, vein1Rgb[0], pWeight);
      g = lerp(g, vein1Rgb[1], pWeight);
      b = lerp(b, vein1Rgb[2], pWeight);

      const grain = (fineNoise - 0.5) * 9;
      const idx = (y * size + x) * 4;
      albedoImg.data[idx] = Math.max(0, Math.min(255, r + grain));
      albedoImg.data[idx + 1] = Math.max(0, Math.min(255, g + grain));
      albedoImg.data[idx + 2] = Math.max(0, Math.min(255, b + grain));
      albedoImg.data[idx + 3] = 255;

      const bumpVal = Math.max(
        0,
        Math.min(255, 196 - primaryVein * 105 - secondaryVein * 40 + (fineNoise - 0.5) * 28),
      );
      bumpImg.data[idx] = bumpVal;
      bumpImg.data[idx + 1] = bumpVal;
      bumpImg.data[idx + 2] = bumpVal;
      bumpImg.data[idx + 3] = 255;

      const roughFloat = Math.max(
        0.1,
        Math.min(
          0.95,
          spec.roughnessBase +
            primaryVein * spec.roughnessVeinDelta +
            secondaryVein * (spec.roughnessVeinDelta * 0.5) +
            (fineNoise - 0.5) * 0.06,
        ),
      );
      const roughByte = Math.round(roughFloat * 255);
      roughImg.data[idx] = roughByte;
      roughImg.data[idx + 1] = roughByte;
      roughImg.data[idx + 2] = roughByte;
      roughImg.data[idx + 3] = 255;
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);
  roughnessMap.anisotropy = maxAnisotropy;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates seamless ashlar travertine courtyard paving tiles (albedo + bump).
 */
export function createTravertinePlazaTextures(
  maxAnisotropy: number,
  size = 512,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; dispose: () => void } {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Distinct mortar joint fill
  ctx.fillStyle = '#999084';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;
  const gap = 3;

  for (let r = 0; r < rows; r++) {
    const offsetX = (r % 2) * (tileW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const seedVal = hash2D(c + 10, r + 10, 32, 91);
      // Warm honed sandstone-travertine tone contrasting against the white marble monument
      const tone = 194 + Math.round((seedVal - 0.5) * 18);
      const warm = Math.round((seedVal - 0.5) * 6);
      const x = c * tileW + offsetX;
      const y = r * tileH;

      ctx.fillStyle = `rgb(${tone + 6}, ${tone + warm}, ${tone - 10})`;
      ctx.fillRect(x + gap, y + gap, tileW - gap * 2, tileH - gap * 2);

      // Subtle travertine horizontal pore striations
      ctx.fillStyle = `rgba(120, 110, 98, 0.18)`;
      for (let s = 0; s < 4; s++) {
        const sy = y + gap + ((s + 0.5 + seedVal) % 4) * ((tileH - gap * 2) / 4);
        ctx.fillRect(x + gap + 4, sy, tileW - gap * 2 - 8, 1.5);
      }

      const bTone = 205 + Math.round((seedVal - 0.5) * 20);
      bCtx.fillStyle = `rgb(${bTone}, ${bTone}, ${bTone})`;
      bCtx.fillRect(x + gap, y + gap, tileW - gap * 2, tileH - gap * 2);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(14, 14);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(14, 14);
  bumpMap.anisotropy = maxAnisotropy;

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates an intricate radial white/slate/brass inlaid marble medallion
 * for the interior sanctuary rotunda floor.
 */
export function createSanctuaryMedallionTexture(
  maxAnisotropy: number,
  size = 512,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.48;

  // Base alabaster marble field
  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(0, 0, size, size);

  // Outer slate border ring
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fillStyle = '#737982';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.92, 0, Math.PI * 2);
  ctx.fillStyle = '#f3f0ea';
  ctx.fill();

  // Alternating radial segments (16-fold classical floor opus sectile)
  const spokes = 16;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2;
    const a1 = ((i + 1) / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR * 0.86, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#eae5dc' : '#d6d1c8';
    ctx.fill();
  }

  // Concentric brass-gold inlay bands
  const ringRadii = [0.92, 0.86, 0.62, 0.58, 0.34, 0.16];
  ringRadii.forEach((factor, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * factor, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? '#a88c58' : '#656c75';
    ctx.lineWidth = idx % 2 === 0 ? 4 : 6;
    ctx.stroke();
  });

  // 8-point compass star in center
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? maxR * 0.56 : maxR * 0.22;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#b49864';
  ctx.fill();
  ctx.strokeStyle = '#606670';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Center white marble rosette disc
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#f6f3ed';
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

/**
 * Generates subtle concentric water micro-ripple bump texture for reflecting pools.
 */
export function createWaterBumpTexture(maxAnisotropy: number, size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w1 = Math.sin((u * 6 + v * 2) * Math.PI * 2) * 0.4;
      const w2 = Math.cos((u * 3 - v * 5) * Math.PI * 2) * 0.35;
      const n = tileableNoise(u, v, 8, 73) * 0.5;
      const val = Math.max(0, Math.min(255, Math.round(128 + (w1 + w2 + n) * 48)));
      const idx = (y * size + x) * 4;
      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft radial ambient occlusion contact shadow texture for grounding.
 */
export function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, half * 0.18, half, half, half);
  grad.addColorStop(0, 'rgba(20, 22, 26, 0.52)');
  grad.addColorStop(0.6, 'rgba(20, 22, 26, 0.24)');
  grad.addColorStop(1, 'rgba(20, 22, 26, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Generates a smooth vertical sky gradient texture for the atmospheric sky dome.
 */
export function createSkyGradientTexture(
  topHex: string,
  horizonHex: string,
  groundHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.46, horizonHex);
  grad.addColorStop(0.54, horizonHex);
  grad.addColorStop(1.0, groundHex);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
