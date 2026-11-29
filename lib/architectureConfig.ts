export type CameraPresetId =
  | 'establishing'
  | 'portico'
  | 'dome'
  | 'interior'
  | 'aerial';

export type LightingPresetId = 'morning' | 'golden' | 'twilight';

export type MarbleFinishId = 'carrara' | 'calacatta' | 'alabaster';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  shortcut: string;
  description: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
  fov: number;
}

export interface LightingPreset {
  id: LightingPresetId;
  label: string;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  fogNear: number;
  fogFar: number;
  sunColorHex: string;
  sunIntensity: number;
  sunPosition: Vec3Tuple;
  fillColorHex: string;
  fillIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  rimColorHex: string;
  rimIntensity: number;
  interiorGlowHex: string;
  interiorGlowIntensity: number;
  windowEmissiveIntensity: number;
  exposure: number;
  isDarkTheme: boolean;
}

export interface MarbleFinishSpec {
  id: MarbleFinishId;
  label: string;
  swatchHex: string;
  swatchVeinHex: string;
  baseHex: string;
  veinPrimaryHex: string;
  veinSecondaryHex: string;
  warmAccentHex: string;
  roughnessBase: number;
  roughnessVeinDelta: number;
  bumpScale: number;
  clearcoat: number;
  clearcoatRoughness: number;
}

export interface ColumnPlacement {
  id: string;
  x: number;
  z: number;
  baseY: number;
  height: number;
  radius: number;
  zone: 'portico' | 'west-wing' | 'east-wing' | 'rear';
}

export interface ExplodeOffsets {
  plinth: number;
  coreWalls: number;
  colonnade: number;
  entablature: number;
  drum: number;
  dome: number;
  lantern: number;
}

/**
 * Core architectural dimensions (in meters) for the Aurelian Archive Sanctuary.
 * Designed around harmonic classical ratios (1 : 1.414 : 2).
 */
export const SANCTUARY_DIMS = {
  plazaRadius: 46,
  stylobateWidth: 28,
  stylobateDepth: 23,
  stylobateHeight: 1.8,
  stepCount: 6,
  porticoColumnHeight: 7.4,
  porticoColumnRadius: 0.44,
  wingColumnHeight: 6.4,
  wingColumnRadius: 0.36,
  rotundaRadius: 6.8,
  rotundaWallHeight: 8.2,
  drumRadius: 5.9,
  drumHeight: 3.1,
  domeRadius: 5.75,
  domeHeight: 4.9,
  lanternHeight: 2.8,
} as const;

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'establishing',
    label: 'Establishing',
    shortcut: '1',
    description: 'Heroic three-quarter elevation across the reflecting courtyard',
    position: { x: 29.5, y: 15.2, z: 37.5 },
    target: { x: 0, y: 8.8, z: 0 },
    fov: 39,
  },
  {
    id: 'portico',
    label: 'Portico',
    shortcut: '2',
    description: 'Low-angle study of fluted marble columns, pediment, and bronze doors',
    position: { x: 9.2, y: 6.4, z: 25.8 },
    target: { x: 0, y: 7.4, z: 7.2 },
    fov: 40,
  },
  {
    id: 'dome',
    label: 'Dome',
    shortcut: '3',
    description: 'Elevated close-up of the ribbed marble dome, tholobate drum, and lantern',
    position: { x: -18.5, y: 21.0, z: 18.5 },
    target: { x: 0, y: 14.8, z: 0 },
    fov: 36,
  },
  {
    id: 'interior',
    label: 'Sanctuary Core',
    shortcut: '4',
    description: 'Axonometric inspection angle ideal for exploded layer study',
    position: { x: 23.0, y: 20.5, z: 27.5 },
    target: { x: 0, y: 10.5, z: -0.5 },
    fov: 40,
  },
  {
    id: 'aerial',
    label: 'Aerial Plan',
    shortcut: '5',
    description: 'High bird-eye overview of axial symmetry, wings, and courtyard pools',
    position: { x: 0.1, y: 42.0, z: 36.0 },
    target: { x: 0, y: 3.5, z: 1.5 },
    fov: 40,
  },
] as const;

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPreset> = {
  morning: {
    id: 'morning',
    label: 'Morning',
    skyTopHex: '#527aa6',
    skyHorizonHex: '#cad9e8',
    fogHex: '#ccd7e2',
    fogNear: 56,
    fogFar: 152,
    sunColorHex: '#fff0d6',
    sunIntensity: 1.75,
    sunPosition: { x: 30, y: 32, z: 22 },
    fillColorHex: '#9fc0e6',
    fillIntensity: 0.42,
    hemiSkyHex: '#b8d4f2',
    hemiGroundHex: '#8d8173',
    hemiIntensity: 0.58,
    rimColorHex: '#f5e4c8',
    rimIntensity: 0.45,
    interiorGlowHex: '#ffca7a',
    interiorGlowIntensity: 1.8,
    windowEmissiveIntensity: 0.65,
    exposure: 0.9,
    isDarkTheme: false,
  },
  golden: {
    id: 'golden',
    label: 'Golden Hour',
    skyTopHex: '#3e5c82',
    skyHorizonHex: '#e3ac86',
    fogHex: '#d8ae90',
    fogNear: 52,
    fogFar: 145,
    sunColorHex: '#ffb96b',
    sunIntensity: 2.1,
    sunPosition: { x: 40, y: 13, z: 16 },
    fillColorHex: '#7d9bc2',
    fillIntensity: 0.38,
    hemiSkyHex: '#e6be9c',
    hemiGroundHex: '#635346',
    hemiIntensity: 0.52,
    rimColorHex: '#ffd79e',
    rimIntensity: 0.65,
    interiorGlowHex: '#ffb052',
    interiorGlowIntensity: 2.9,
    windowEmissiveIntensity: 1.15,
    exposure: 0.88,
    isDarkTheme: false,
  },
  twilight: {
    id: 'twilight',
    label: 'Twilight',
    skyTopHex: '#0e1726',
    skyHorizonHex: '#283b57',
    fogHex: '#1f2f45',
    fogNear: 48,
    fogFar: 140,
    sunColorHex: '#88a8db',
    sunIntensity: 0.85,
    sunPosition: { x: -24, y: 26, z: 22 },
    fillColorHex: '#3f577a',
    fillIntensity: 0.38,
    hemiSkyHex: '#415c87',
    hemiGroundHex: '#1d1b18',
    hemiIntensity: 0.48,
    rimColorHex: '#86a6d9',
    rimIntensity: 0.42,
    interiorGlowHex: '#ffad47',
    interiorGlowIntensity: 5.5,
    windowEmissiveIntensity: 2.4,
    exposure: 0.96,
    isDarkTheme: true,
  },
};

export const MARBLE_FINISHES: Record<MarbleFinishId, MarbleFinishSpec> = {
  carrara: {
    id: 'carrara',
    label: 'Carrara',
    swatchHex: '#f0ede6',
    swatchVeinHex: '#78808c',
    baseHex: '#f0ede6',
    veinPrimaryHex: '#6f7782',
    veinSecondaryHex: '#adb4be',
    warmAccentHex: '#d9d2c5',
    roughnessBase: 0.34,
    roughnessVeinDelta: 0.14,
    bumpScale: 0.022,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
  },
  calacatta: {
    id: 'calacatta',
    label: 'Calacatta',
    swatchHex: '#f5f0e6',
    swatchVeinHex: '#a8864f',
    baseHex: '#f5f0e6',
    veinPrimaryHex: '#7c6a52',
    veinSecondaryHex: '#bfa06b',
    warmAccentHex: '#e3d0b0',
    roughnessBase: 0.28,
    roughnessVeinDelta: 0.12,
    bumpScale: 0.02,
    clearcoat: 0.36,
    clearcoatRoughness: 0.2,
  },
  alabaster: {
    id: 'alabaster',
    label: 'Alabaster',
    swatchHex: '#eef1f5',
    swatchVeinHex: '#93a0b0',
    baseHex: '#eef1f5',
    veinPrimaryHex: '#8693a3',
    veinSecondaryHex: '#c2cbd6',
    warmAccentHex: '#dce2ea',
    roughnessBase: 0.42,
    roughnessVeinDelta: 0.1,
    bumpScale: 0.016,
    clearcoat: 0.16,
    clearcoatRoughness: 0.34,
  },
};

/**
 * Computes exact, collision-free symmetrical column placements across the
 * hexastyle grand portico and flanking east/west manuscript colonnades.
 */
export function buildColumnPlacements(): ColumnPlacement[] {
  const columns: ColumnPlacement[] = [];
  const podiumTop = SANCTUARY_DIMS.stylobateHeight;

  // 1. Grand Front Hexastyle Portico (6 frontal columns + 2 return columns per side)
  const frontXs = [-6.25, -3.75, -1.35, 1.35, 3.75, 6.25];
  const frontZ = 10.2;
  frontXs.forEach((x, idx) => {
    columns.push({
      id: `portico-front-${idx}`,
      x,
      z: frontZ,
      baseY: podiumTop,
      height: SANCTUARY_DIMS.porticoColumnHeight,
      radius: SANCTUARY_DIMS.porticoColumnRadius,
      zone: 'portico',
    });
  });

  // Pronaos return columns framing the grand staircase vestibule
  const returnZ = 7.75;
  [-6.25, 6.25].forEach((x, idx) => {
    columns.push({
      id: `portico-return-${idx}`,
      x,
      z: returnZ,
      baseY: podiumTop,
      height: SANCTUARY_DIMS.porticoColumnHeight,
      radius: SANCTUARY_DIMS.porticoColumnRadius,
      zone: 'portico',
    });
  });

  // 2. Flanking West & East Archive Wing Colonnades (front + outer side per wing)
  const wingFrontXs = [9.2, 11.4, 13.2];
  const wingFrontZ = 6.2;
  const wingSideZs = [3.6, 0.8, -2.0, -4.8];

  for (const side of [-1, 1] as const) {
    const zone = side < 0 ? 'west-wing' : 'east-wing';
    wingFrontXs.forEach((absX, idx) => {
      columns.push({
        id: `${zone}-front-${idx}`,
        x: side * absX,
        z: wingFrontZ,
        baseY: podiumTop,
        height: SANCTUARY_DIMS.wingColumnHeight,
        radius: SANCTUARY_DIMS.wingColumnRadius,
        zone,
      });
    });

    wingSideZs.forEach((z, idx) => {
      columns.push({
        id: `${zone}-side-${idx}`,
        x: side * 13.2,
        z,
        baseY: podiumTop,
        height: SANCTUARY_DIMS.wingColumnHeight,
        radius: SANCTUARY_DIMS.wingColumnRadius,
        zone,
      });
    });
  }

  // 3. Rear Sanctuary Apse Colonnade (4 ceremonial columns framing rear terrace)
  const rearXs = [-4.2, -1.5, 1.5, 4.2];
  rearXs.forEach((x, idx) => {
    columns.push({
      id: `rear-apse-${idx}`,
      x,
      z: -9.6,
      baseY: podiumTop,
      height: SANCTUARY_DIMS.wingColumnHeight,
      radius: SANCTUARY_DIMS.wingColumnRadius,
      zone: 'rear',
    });
  });

  return columns;
}

/**
 * Computes deterministic vertical separation offsets (in meters) for the
 * architectural exploded-view mode. Clamps input to [0, 1].
 */
export function computeExplodeOffsets(amount: number): ExplodeOffsets {
  const t = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
  // Smooth ease-out curve for architectural poise
  const eased = t * t * (3 - 2 * t);

  return {
    plinth: 0,
    coreWalls: 0,
    colonnade: eased * 0.9,
    entablature: eased * 3.4,
    drum: eased * 6.0,
    dome: eased * 9.2,
    lantern: eased * 12.0,
  };
}

export function getCameraPreset(id: CameraPresetId): CameraPreset {
  const found = CAMERA_PRESETS.find((p) => p.id === id);
  return found ?? CAMERA_PRESETS[0];
}
