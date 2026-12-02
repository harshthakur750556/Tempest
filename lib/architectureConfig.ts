export type CameraPresetId =
  | 'establishing'
  | 'torii'
  | 'portico'
  | 'dome'
  | 'interior';

export type LightingPresetId = 'eclipse' | 'golden' | 'dawn';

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
  cosmicPurpleRimHex: string;
  cosmicPurpleRimIntensity: number;
  interiorGlowHex: string;
  interiorGlowIntensity: number;
  windowEmissiveIntensity: number;
  blackHoleIntensity: number;
  starOpacity: number;
  exposure: number;
  bloomStrength: number;
  bloomThreshold: number;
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
  goldFiligreeHex: string;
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
 * Core architectural and cosmic dimensions (in meters) for the Aurelian Archive Sanctuary.
 * Designed around harmonic classical ratios (1 : 1.414 : 2) atop a floating cosmic island.
 */
export const SANCTUARY_DIMS = {
  plazaRadius: 42,
  islandRadius: 48,
  islandDepth: 46,
  stylobateWidth: 28,
  stylobateDepth: 23,
  stylobateHeight: 2.0,
  stepCount: 7,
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
  mainToriiZ: 29.0,
  // Colossal Gargantua-style singularity curving behind and beneath the floating island
  blackHolePosition: { x: 4.0, y: 12.0, z: -152.0 },
  blackHoleEventHorizonRadius: 38.0,
} as const;

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'establishing',
    label: 'Establishing',
    shortcut: '1',
    description:
      'Grand cosmic vista across the floating island cliff underside, imperial Torii courtyard, sakura & wisteria, reflection ponds, white-gold sanctuary, and colossal singularity',
    position: { x: 35.0, y: 15.5, z: 68.0 },
    target: { x: 0, y: 3.5, z: 4.0 },
    fov: 46,
  },
  {
    id: 'torii',
    label: 'Torii Court',
    shortcut: '2',
    description:
      'Cinematic 3/4 approach framing the imperial Myōjin Torii gate, arched stone-and-gold footbridge, reflection ponds with lotuses & koi, and hanging wisteria pergolas',
    position: { x: 11.2, y: 6.4, z: 39.8 },
    target: { x: -0.6, y: 2.8, z: 16.5 },
    fov: 46,
  },
  {
    id: 'portico',
    label: 'Gold Portico',
    shortcut: '3',
    description:
      'Close-up study of the fluted Corinthian marble columns, gilded filigree, recessed glowing windows, and pond reflections',
    position: { x: 9.6, y: 6.6, z: 23.6 },
    target: { x: 0, y: 7.6, z: 6.8 },
    fov: 38,
  },
  {
    id: 'dome',
    label: 'Dome & Horizon',
    shortcut: '4',
    description:
      'Dramatic cosmic horizon angle framing the floating island basalt cliffs, hanging roots, floating rock shards, waterfalls, ribbed marble dome, and purple-gold accretion disc',
    position: { x: -45.0, y: 11.2, z: 54.0 },
    target: { x: 0, y: 0.5, z: -4.0 },
    fov: 46,
  },
  {
    id: 'interior',
    label: 'Sanctuary Core',
    shortcut: '5',
    description: 'Axonometric inspection angle ideal for exploded architectural layer study',
    position: { x: 22.5, y: 19.5, z: 27.5 },
    target: { x: 0, y: 10.2, z: -0.5 },
    fov: 40,
  },
] as const;

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPreset> = {
  eclipse: {
    id: 'eclipse',
    label: 'Cosmic Eclipse',
    skyTopHex: '#04030c',
    skyHorizonHex: '#150c29',
    fogHex: '#0c0819',
    fogNear: 130,
    fogFar: 380,
    sunColorHex: '#ffe0b0',
    sunIntensity: 1.02,
    sunPosition: { x: 32, y: 26, z: 28 },
    fillColorHex: '#8d7ae0',
    fillIntensity: 0.22,
    hemiSkyHex: '#7d69b8',
    hemiGroundHex: '#1b1428',
    hemiIntensity: 0.26,
    rimColorHex: '#ffbe6b',
    rimIntensity: 0.72,
    cosmicPurpleRimHex: '#a35cff',
    cosmicPurpleRimIntensity: 0.85,
    interiorGlowHex: '#ff9624',
    interiorGlowIntensity: 3.4,
    windowEmissiveIntensity: 1.85,
    blackHoleIntensity: 1.08,
    starOpacity: 1.0,
    exposure: 0.86,
    bloomStrength: 0.24,
    bloomThreshold: 1.28,
    isDarkTheme: true,
  },
  golden: {
    id: 'golden',
    label: 'Golden Dusk',
    skyTopHex: '#0a0717',
    skyHorizonHex: '#2a1632',
    fogHex: '#1c1026',
    fogNear: 130,
    fogFar: 380,
    sunColorHex: '#ffc273',
    sunIntensity: 1.18,
    sunPosition: { x: 38, y: 17, z: 26 },
    fillColorHex: '#9a7fd4',
    fillIntensity: 0.22,
    hemiSkyHex: '#b88ca8',
    hemiGroundHex: '#291c28',
    hemiIntensity: 0.28,
    rimColorHex: '#ffd18c',
    rimIntensity: 0.68,
    cosmicPurpleRimHex: '#b668ff',
    cosmicPurpleRimIntensity: 0.72,
    interiorGlowHex: '#ff9424',
    interiorGlowIntensity: 3.0,
    windowEmissiveIntensity: 1.65,
    blackHoleIntensity: 1.02,
    starOpacity: 0.88,
    exposure: 0.86,
    bloomStrength: 0.22,
    bloomThreshold: 1.28,
    isDarkTheme: true,
  },
  dawn: {
    id: 'dawn',
    label: 'Celestial Dawn',
    skyTopHex: '#12152e',
    skyHorizonHex: '#433863',
    fogHex: '#2b2546',
    fogNear: 135,
    fogFar: 390,
    sunColorHex: '#ffedd2',
    sunIntensity: 1.12,
    sunPosition: { x: 30, y: 34, z: 28 },
    fillColorHex: '#a9b6ee',
    fillIntensity: 0.26,
    hemiSkyHex: '#b8c3f0',
    hemiGroundHex: '#3c354a',
    hemiIntensity: 0.34,
    rimColorHex: '#ffe0a8',
    rimIntensity: 0.58,
    cosmicPurpleRimHex: '#9b72ff',
    cosmicPurpleRimIntensity: 0.58,
    interiorGlowHex: '#ffb347',
    interiorGlowIntensity: 2.2,
    windowEmissiveIntensity: 1.35,
    blackHoleIntensity: 0.96,
    starOpacity: 0.65,
    exposure: 0.86,
    bloomStrength: 0.2,
    bloomThreshold: 1.32,
    isDarkTheme: false,
  },
};

export const MARBLE_FINISHES: Record<MarbleFinishId, MarbleFinishSpec> = {
  carrara: {
    id: 'carrara',
    label: 'Pure Gold',
    swatchHex: '#f6f3ee',
    swatchVeinHex: '#d9ad4a',
    baseHex: '#f2efe9',
    veinPrimaryHex: '#a5abb8',
    veinSecondaryHex: '#cfd4de',
    warmAccentHex: '#e6e0d5',
    goldFiligreeHex: '#e8b94c',
    roughnessBase: 0.34,
    roughnessVeinDelta: 0.12,
    bumpScale: 0.032,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
  },
  calacatta: {
    id: 'calacatta',
    label: 'Imperial Gold',
    swatchHex: '#f8f4ea',
    swatchVeinHex: '#c79238',
    baseHex: '#f4efe4',
    veinPrimaryHex: '#9e8d73',
    veinSecondaryHex: '#d4c3a4',
    warmAccentHex: '#e9dcc4',
    goldFiligreeHex: '#f0c04e',
    roughnessBase: 0.3,
    roughnessVeinDelta: 0.12,
    bumpScale: 0.034,
    clearcoat: 0.34,
    clearcoatRoughness: 0.2,
  },
  alabaster: {
    id: 'alabaster',
    label: 'Rose Pearl',
    swatchHex: '#f7f3f5',
    swatchVeinHex: '#d9a48f',
    baseHex: '#f3eef0',
    veinPrimaryHex: '#aca2aa',
    veinSecondaryHex: '#d8cfd5',
    warmAccentHex: '#eadde1',
    goldFiligreeHex: '#e4a77c',
    roughnessBase: 0.36,
    roughnessVeinDelta: 0.11,
    bumpScale: 0.03,
    clearcoat: 0.24,
    clearcoatRoughness: 0.28,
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
 * Deterministic floating island rim radius at polar angle theta (in radians).
 * Creates an organic, craggy natural cliff outline around the circular marble courtyard.
 */
export function computeIslandRimRadius(theta: number, baseRadius = SANCTUARY_DIMS.islandRadius): number {
  const n1 = Math.sin(theta * 3 + 0.5) * 2.4;
  const n2 = Math.cos(theta * 5 - 0.8) * 1.65;
  const n3 = Math.sin(theta * 9 + 1.3) * 0.95;
  const n4 = Math.cos(theta * 13 + 0.2) * 0.45;
  // Extend slightly toward +Z to give the imperial Torii entrance a generous promontory
  const frontPromontory = Math.max(0, Math.sin(theta)) * 4.2;
  return baseRadius + n1 + n2 + n3 + n4 + frontPromontory;
}

/**
 * Deterministic cliff underside radius taper profile as a function of normalized depth v in [0, 1].
 * v = 0 is the rocky cliff rim; v = 1 is the craggy spire tip deep in space.
 */
export function computeIslandUndersideTaper(v: number, theta: number): number {
  const clamped = Math.max(0, Math.min(1, v));
  // Layered basalt strata shelves + organic rocky taper
  const baseTaper = Math.pow(1 - clamped, 0.78);
  const strataLedge = Math.sin(clamped * Math.PI * 7.0) * 0.055 * (1 - clamped);
  const angularCrag =
    (Math.sin(theta * 7 + clamped * 5.2) * 0.08 + Math.cos(theta * 11 - clamped * 4.0) * 0.05) *
    (1 - clamped * 0.7);
  return Math.max(0.015, baseTaper + strataLedge + angularCrag);
}

/**
 * Computes deterministic vertical separation offsets (in meters) for the
 * architectural exploded-view mode. Clamps input to [0, 1].
 */
export function computeExplodeOffsets(amount: number): ExplodeOffsets {
  const t = Math.max(0, Math.min(1, Number.isFinite(amount) ? amount : 0));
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
