import * as THREE from 'three';
import type { MarbleFinishSpec } from '@/lib/architectureConfig';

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
  metalnessMap?: THREE.CanvasTexture;
  dispose: () => void;
}

export interface SimpleSurfaceTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

function drawGoldBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation = 0,
  petals = 5,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(
      radius * 0.42,
      -radius * 0.35,
      radius * 0.45,
      -radius * 0.92,
      0,
      -radius,
    );
    ctx.bezierCurveTo(
      -radius * 0.45,
      -radius * 0.92,
      -radius * 0.42,
      -radius * 0.35,
      0,
      0,
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoldLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.32, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.32, 0, 0);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates crisp statuary marble base canvases with richer natural veining & micro-relief
 * so white architectural forms keep sculptural depth instead of washing out.
 */
function generateWhiteMarbleBaseCanvases(
  spec: MarbleFinishSpec,
  size: number,
  seed: number,
) {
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

      const warpX = fbmTileable(u, v, 4, 3, seed);
      const warpY = fbmTileable(u + 0.37, v + 0.19, 4, 3, seed + 101);
      const fineNoise = tileableNoise(u, v, 24, seed + 211);

      const diagA = (u * 2 + v * 1) * Math.PI * 2 + warpX * 4.9 + warpY * 2.1;
      const primaryVein = Math.pow(1 - Math.abs(Math.sin(diagA)), 7.2) * 0.68;

      const diagB = (u * 1 - v * 2) * Math.PI * 2 + warpY * 5.8 - warpX * 2.1;
      const secondaryVein = Math.pow(1 - Math.abs(Math.sin(diagB)), 4.6) * 0.48;

      const cloud = fbmTileable(u + warpX * 0.14, v + warpY * 0.14, 4, 2, seed + 53);
      const cloudMix = Math.max(0, (cloud - 0.38) * 1.15) * 0.4;

      let r = lerp(baseRgb[0], warmRgb[0], cloudMix);
      let g = lerp(baseRgb[1], warmRgb[1], cloudMix);
      let b = lerp(baseRgb[2], warmRgb[2], cloudMix);

      r = lerp(r, vein2Rgb[0], Math.min(0.68, secondaryVein));
      g = lerp(g, vein2Rgb[1], Math.min(0.68, secondaryVein));
      b = lerp(b, vein2Rgb[2], Math.min(0.68, secondaryVein));

      r = lerp(r, vein1Rgb[0], Math.min(0.68, primaryVein));
      g = lerp(g, vein1Rgb[1], Math.min(0.68, primaryVein));
      b = lerp(b, vein1Rgb[2], Math.min(0.68, primaryVein));

      const grain = (fineNoise - 0.5) * 7;
      const idx = (y * size + x) * 4;
      albedoImg.data[idx] = Math.max(0, Math.min(255, r + grain));
      albedoImg.data[idx + 1] = Math.max(0, Math.min(255, g + grain));
      albedoImg.data[idx + 2] = Math.max(0, Math.min(255, b + grain));
      albedoImg.data[idx + 3] = 255;

      const bumpVal = Math.max(
        0,
        Math.min(255, 168 - primaryVein * 62 - secondaryVein * 28 + (fineNoise - 0.5) * 20),
      );
      bumpImg.data[idx] = bumpVal;
      bumpImg.data[idx + 1] = bumpVal;
      bumpImg.data[idx + 2] = bumpVal;
      bumpImg.data[idx + 3] = 255;

      const roughFloat = Math.max(
        0.18,
        Math.min(
          0.92,
          spec.roughnessBase + primaryVein * spec.roughnessVeinDelta + (fineNoise - 0.5) * 0.05,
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

  return { albedoCanvas, albedoCtx, bumpCanvas, bumpCtx, roughCanvas, roughCtx };
}

export function createMarbleTextureSet(
  spec: MarbleFinishSpec,
  maxAnisotropy: number,
  size = 384,
  seed = 17,
  repeat = 2,
): MarbleTextureSet {
  const { albedoCanvas, bumpCanvas, roughCanvas } = generateWhiteMarbleBaseCanvases(
    spec,
    size,
    seed,
  );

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
 * Intricate symmetrical golden floral filigree arabesque inlaid into white marble walls
 * with subtle carved ambient-occlusion panel borders for crisp relief.
 */
export function createGoldenFloralWallTextureSet(
  spec: MarbleFinishSpec,
  maxAnisotropy: number,
  size = 512,
  repeat = 2,
): MarbleTextureSet {
  const { albedoCanvas, albedoCtx, bumpCanvas, bumpCtx, roughCanvas, roughCtx } =
    generateWhiteMarbleBaseCanvases(spec, size, 23);

  // Subtle recessed architectural panel shadow for crisp sculptural depth
  const m = size * 0.055;
  albedoCtx.save();
  albedoCtx.strokeStyle = 'rgba(72, 68, 78, 0.24)';
  albedoCtx.lineWidth = 10;
  albedoCtx.strokeRect(m + 2, m + 2, size - (m + 2) * 2, size - (m + 2) * 2);
  albedoCtx.restore();

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = size;
  metalCanvas.height = size;
  const metalCtx = metalCanvas.getContext('2d')!;
  metalCtx.fillStyle = '#060606';
  metalCtx.fillRect(0, 0, size, size);

  const drawWallFiligree = (
    ctx: CanvasRenderingContext2D,
    strokeColor: string,
    fillColor: string,
    accentWidth = 1,
  ) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.lineWidth = 5.5 * accentWidth;
    ctx.strokeRect(m, m, size - m * 2, size - m * 2);
    ctx.lineWidth = 2.4 * accentWidth;
    ctx.strokeRect(m + 11, m + 11, size - (m + 11) * 2, size - (m + 11) * 2);

    const half = size * 0.5;
    ctx.lineWidth = 4.2 * accentWidth;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.save();
        ctx.translate(half, half);
        ctx.scale(sx, sy);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(
          size * 0.14,
          size * 0.03,
          size * 0.22,
          size * 0.16,
          size * 0.36,
          size * 0.36,
        );
        ctx.stroke();

        ctx.lineWidth = 3.0 * accentWidth;
        ctx.beginPath();
        ctx.moveTo(size * 0.12, size * 0.08);
        ctx.bezierCurveTo(
          size * 0.28,
          size * 0.04,
          size * 0.34,
          size * 0.16,
          size * 0.24,
          size * 0.22,
        );
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(size * 0.08, size * 0.12);
        ctx.bezierCurveTo(
          size * 0.04,
          size * 0.28,
          size * 0.16,
          size * 0.34,
          size * 0.22,
          size * 0.24,
        );
        ctx.stroke();

        drawGoldLeaf(ctx, size * 0.14, size * 0.1, size * 0.075, -0.3);
        drawGoldLeaf(ctx, size * 0.1, size * 0.14, size * 0.075, 1.85);
        drawGoldLeaf(ctx, size * 0.26, size * 0.26, size * 0.085, 0.2);
        drawGoldLeaf(ctx, size * 0.26, size * 0.26, size * 0.085, 1.35);

        ctx.lineWidth = 1.6 * accentWidth;
        drawGoldBlossom(ctx, size * 0.355, size * 0.355, size * 0.056, Math.PI * 0.25, 5);
        drawGoldBlossom(ctx, size * 0.245, size * 0.115, size * 0.036, 0.3, 5);
        drawGoldBlossom(ctx, size * 0.115, size * 0.245, size * 0.036, 1.1, 5);

        ctx.restore();
      }
    }

    ctx.lineWidth = 2.4 * accentWidth;
    ctx.beginPath();
    ctx.arc(half, half, size * 0.11, 0, Math.PI * 2);
    ctx.stroke();
    drawGoldBlossom(ctx, half, half, size * 0.095, 0, 8);

    const edgeOffset = m + 5;
    drawGoldBlossom(ctx, half, edgeOffset, size * 0.032, 0, 5);
    drawGoldBlossom(ctx, half, size - edgeOffset, size * 0.032, Math.PI, 5);
    drawGoldBlossom(ctx, edgeOffset, half, size * 0.032, Math.PI / 2, 5);
    drawGoldBlossom(ctx, size - edgeOffset, half, size * 0.032, -Math.PI / 2, 5);

    ctx.restore();
  };

  drawWallFiligree(albedoCtx, '#be8f31', spec.goldFiligreeHex, 1.0);
  drawWallFiligree(bumpCtx, '#ffffff', '#f8f8f8', 1.2);
  drawWallFiligree(roughCtx, '#202020', '#2a2a2a', 1.05);
  drawWallFiligree(metalCtx, '#fcfcfc', '#f5f5f5', 1.05);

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

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.wrapS = THREE.RepeatWrapping;
  metalnessMap.wrapT = THREE.RepeatWrapping;
  metalnessMap.repeat.set(repeat, repeat);
  metalnessMap.anisotropy = maxAnisotropy;

  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

export function createGoldenFloralPillarTextureSet(
  spec: MarbleFinishSpec,
  maxAnisotropy: number,
  size = 512,
): MarbleTextureSet {
  const { albedoCanvas, albedoCtx, bumpCanvas, bumpCtx, roughCanvas, roughCtx } =
    generateWhiteMarbleBaseCanvases(spec, size, 47);

  // Subtle vertical flute shadow shading baked lightly to enhance 3D flute depth
  albedoCtx.save();
  for (let f = 0; f < 16; f++) {
    const x = (f / 16) * size;
    const w = size / 16;
    const grad = albedoCtx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0.0, 'rgba(65, 62, 74, 0.08)');
    grad.addColorStop(0.5, 'rgba(65, 62, 74, 0.16)');
    grad.addColorStop(1.0, 'rgba(65, 62, 74, 0.04)');
    albedoCtx.fillStyle = grad;
    albedoCtx.fillRect(x, size * 0.1, w, size * 0.8);
  }
  albedoCtx.restore();

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = size;
  metalCanvas.height = size;
  const metalCtx = metalCanvas.getContext('2d')!;
  metalCtx.fillStyle = '#060606';
  metalCtx.fillRect(0, 0, size, size);

  const drawPillarFiligree = (
    ctx: CanvasRenderingContext2D,
    strokeColor: string,
    fillColor: string,
    accentWidth = 1,
  ) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const bandYs = [size * 0.08, size * 0.92];
    bandYs.forEach((by) => {
      ctx.lineWidth = 4.5 * accentWidth;
      ctx.beginPath();
      ctx.moveTo(0, by - 16);
      ctx.lineTo(size, by - 16);
      ctx.moveTo(0, by + 16);
      ctx.lineTo(size, by + 16);
      ctx.stroke();

      ctx.lineWidth = 1.4 * accentWidth;
      for (let i = 0; i < 8; i++) {
        const bx = (i + 0.5) * (size / 8);
        drawGoldBlossom(ctx, bx, by, 11.5, i * 0.4, 5);
      }
    });

    const vineColumns = 4;
    for (let c = 0; c < vineColumns; c++) {
      const cx = (c + 0.5) * (size / vineColumns);
      ctx.lineWidth = 3.8 * accentWidth;
      ctx.beginPath();
      const steps = 40;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const y = size * 0.11 + t * size * 0.78;
        const wave = Math.sin(t * Math.PI * 6) * (size * 0.042);
        if (s === 0) ctx.moveTo(cx + wave, y);
        else ctx.lineTo(cx + wave, y);
      }
      ctx.stroke();

      ctx.lineWidth = 1.4 * accentWidth;
      for (let b = 0; b < 6; b++) {
        const t = (b + 0.5) / 6;
        const y = size * 0.13 + t * size * 0.74;
        const side = b % 2 === 0 ? 1 : -1;
        const wave = Math.sin(t * Math.PI * 6) * (size * 0.042);
        const bx = cx + wave + side * 14;

        drawGoldLeaf(ctx, cx + wave, y + 6, 22, side > 0 ? -0.5 : Math.PI + 0.5);
        drawGoldLeaf(ctx, cx + wave, y - 8, 19, side > 0 ? 0.4 : Math.PI - 0.4);
        drawGoldBlossom(ctx, bx, y, 13.5, b * 0.5, 5);
      }
    }

    ctx.restore();
  };

  drawPillarFiligree(albedoCtx, '#be8f31', spec.goldFiligreeHex, 1.0);
  drawPillarFiligree(bumpCtx, '#ffffff', '#f8f8f8', 1.2);
  drawPillarFiligree(roughCtx, '#1e1e1e', '#282828', 1.05);
  drawPillarFiligree(metalCtx, '#fcfcfc', '#f5f5f5', 1.05);

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.wrapS = THREE.RepeatWrapping;
  metalnessMap.wrapT = THREE.ClampToEdgeWrapping;
  metalnessMap.anisotropy = maxAnisotropy;

  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

/**
 * Generates multi-toned white marble courtyard paving tiles inlaid with geometric brass/gold joints.
 */
export function createTravertinePlazaTextures(
  maxAnisotropy: number,
  size = 512,
): SimpleSurfaceTextureSet {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Dark carved mortar & brass inlay seam base
  ctx.fillStyle = '#8b7444';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;
  const gap = 4;

  for (let r = 0; r < rows; r++) {
    const offsetX = (r % 2) * (tileW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const seedVal = hash2D(c + 10, r + 10, 32, 91);
      const tone = 216 + Math.round((seedVal - 0.5) * 18);
      const warm = Math.round((seedVal - 0.5) * 6);
      const x = c * tileW + offsetX;
      const y = r * tileH;

      ctx.fillStyle = `rgb(${tone + 2}, ${tone + warm}, ${tone - 3})`;
      ctx.fillRect(x + gap, y + gap, tileW - gap * 2, tileH - gap * 2);

      // Subtle inner brass diamond border accent on alternating slabs
      if ((r + c) % 2 === 0) {
        ctx.strokeStyle = 'rgba(184, 146, 70, 0.42)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + gap + 8, y + gap + 8, tileW - (gap + 8) * 2, tileH - (gap + 8) * 2);
      }

      // Soft stone veining streaks
      ctx.fillStyle = `rgba(118, 114, 122, 0.14)`;
      for (let s = 0; s < 3; s++) {
        const sy = y + gap + ((s + 0.5 + seedVal) % 3) * ((tileH - gap * 2) / 3);
        ctx.fillRect(x + gap + 6, sy, tileW - gap * 2 - 12, 1.8);
      }

      const bTone = 212 + Math.round((seedVal - 0.5) * 18);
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
 * Generates dark furrowed organic tree bark textures (albedo + bump) for Sakura & Wisteria trunks.
 */
export function createTreeBarkTextures(
  baseHex: string,
  furrowHex: string,
  maxAnisotropy: number,
  seed = 61,
  size = 256,
): SimpleSurfaceTextureSet {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  const cImg = ctx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  const baseRgb = hexToRgb(baseHex);
  const furrowRgb = hexToRgb(furrowHex);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Vertical bark ridges + horizontal cherry lenticel markings
      const warp = fbmTileable(u, v, 4, 2, seed) * 0.25;
      const ridge = fbmTileable(u * 3 + warp, v * 0.6, 8, 3, seed + 19);
      const lenticel = Math.pow(tileableNoise(u, v * 6, 12, seed + 47), 4.0) * 0.45;
      const mixT = Math.max(0, Math.min(1, ridge * 0.9 + lenticel * 0.35));

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(lerp(furrowRgb[0], baseRgb[0], mixT));
      cImg.data[idx + 1] = Math.round(lerp(furrowRgb[1], baseRgb[1], mixT));
      cImg.data[idx + 2] = Math.round(lerp(furrowRgb[2], baseRgb[2], mixT));
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(60 + mixT * 185);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 4);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 4);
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
 * Generates craggy dark basalt & granite layered strata textures for the floating cosmic island cliff.
 */
export function createBasaltStrataTextures(
  maxAnisotropy: number,
  size = 384,
): SimpleSurfaceTextureSet {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  const cImg = ctx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = fbmTileable(u, v, 4, 3, 131) * 0.22;
      const strata = 0.5 + 0.5 * Math.sin((v * 14 + warp * 5.0) * Math.PI * 2);
      const fracture = fbmTileable(u, v, 10, 3, 173);
      const grain = tileableNoise(u, v, 28, 211);

      // Dark slate basalt with cool granite mineral flecks and faint violet-moss dust
      const rockTone = 0.25 + strata * 0.35 + fracture * 0.32 + (grain - 0.5) * 0.12;
      const r = Math.max(18, Math.min(125, Math.round(rockTone * 74)));
      const g = Math.max(20, Math.min(130, Math.round(rockTone * 77)));
      const b = Math.max(26, Math.min(148, Math.round(rockTone * 92)));

      const idx = (y * size + x) * 4;
      cImg.data[idx] = r;
      cImg.data[idx + 1] = g;
      cImg.data[idx + 2] = b;
      cImg.data[idx + 3] = 255;

      const bVal = Math.max(0, Math.min(255, Math.round((strata * 0.55 + fracture * 0.45) * 245)));
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 4);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 4);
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
 * Generates raked Japanese Zen stone garden gravel textures (curved concentric ripples).
 */
export function createZenGravelTextures(
  maxAnisotropy: number,
  size = 256,
): SimpleSurfaceTextureSet {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  const cImg = ctx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const wave = 0.5 + 0.5 * Math.sin((v * 18 + Math.sin(u * Math.PI * 2) * 0.45) * Math.PI * 2);
      const grit = tileableNoise(u, v, 32, 307);
      const tone = Math.round(176 + wave * 34 + (grit - 0.5) * 26);

      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.min(240, tone + 4);
      cImg.data[idx + 1] = Math.min(238, tone + 2);
      cImg.data[idx + 2] = Math.min(235, tone - 2);
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(45 + wave * 185 + (grit - 0.5) * 24);
      bImg.data[idx] = Math.max(0, Math.min(255, bVal));
      bImg.data[idx + 1] = Math.max(0, Math.min(255, bVal));
      bImg.data[idx + 2] = Math.max(0, Math.min(255, bVal));
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);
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
 * Generates lush terraced moss & manicured grass textures for the floating island garden rim.
 */
export function createMossGrassTextures(
  maxAnisotropy: number,
  size = 256,
): SimpleSurfaceTextureSet {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  const cImg = ctx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const patch = fbmTileable(u, v, 6, 3, 409);
      const blade = tileableNoise(u, v, 32, 431);
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(38 + patch * 36 + blade * 14);
      cImg.data[idx + 1] = Math.round(74 + patch * 58 + blade * 20);
      cImg.data[idx + 2] = Math.round(44 + patch * 24 + blade * 10);
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(70 + patch * 110 + blade * 60);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);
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

  ctx.fillStyle = '#f5f1ea';
  ctx.fillRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fillStyle = '#cf9f42';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.93, 0, Math.PI * 2);
  ctx.fillStyle = '#f5f1ea';
  ctx.fill();

  const spokes = 16;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2;
    const a1 = ((i + 1) / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR * 0.86, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#efe9df' : '#ded6c9';
    ctx.fill();
  }

  const ringRadii = [0.93, 0.86, 0.62, 0.58, 0.34, 0.16];
  ringRadii.forEach((factor, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * factor, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? '#cfa042' : '#8d8273';
    ctx.lineWidth = idx % 2 === 0 ? 5 : 4;
    ctx.stroke();
  });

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
  ctx.fillStyle = '#d9ac4c';
  ctx.fill();
  ctx.strokeStyle = '#755c30';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#faf7f1';
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createContactShadowTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, half * 0.16, half, half, half);
  grad.addColorStop(0, 'rgba(8, 6, 18, 0.62)');
  grad.addColorStop(0.58, 'rgba(8, 6, 18, 0.28)');
  grad.addColorStop(1, 'rgba(8, 6, 18, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return new THREE.CanvasTexture(canvas);
}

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
  grad.addColorStop(0.45, horizonHex);
  grad.addColorStop(0.58, horizonHex);
  grad.addColorStop(1.0, groundHex);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
