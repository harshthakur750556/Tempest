import * as THREE from 'three';
import {
  MARBLE_FINISHES,
  type MarbleFinishId,
} from '@/lib/architectureConfig';
import {
  createBasaltStrataTextures,
  createContactShadowTexture,
  createGoldenFloralPillarTextureSet,
  createGoldenFloralWallTextureSet,
  createMarbleTextureSet,
  createMossGrassTextures,
  createSanctuaryMedallionTexture,
  createTravertinePlazaTextures,
  createTreeBarkTextures,
  createZenGravelTextures,
  type MarbleTextureSet,
} from './marbleTextures';

export interface WindUniformRef {
  value: number;
}

export interface SanctuaryMaterials {
  marblePrimary: THREE.MeshPhysicalMaterial;
  marbleFloralWall: THREE.MeshPhysicalMaterial;
  marbleFloralPillar: THREE.MeshPhysicalMaterial;
  marbleTrim: THREE.MeshPhysicalMaterial;
  marbleVeinedDark: THREE.MeshPhysicalMaterial;
  marbleShadowRecess: THREE.MeshStandardMaterial;
  travertine: THREE.MeshStandardMaterial;
  medallionFloor: THREE.MeshStandardMaterial;
  bronze: THREE.MeshPhysicalMaterial;
  gildedBronze: THREE.MeshPhysicalMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  toriiEmblemGlow: THREE.MeshStandardMaterial;
  lanternFlame: THREE.MeshStandardMaterial;
  brazierEmber: THREE.MeshStandardMaterial;
  walnutWood: THREE.MeshStandardMaterial;
  pergolaTimber: THREE.MeshStandardMaterial;
  toriiVermilion: THREE.MeshPhysicalMaterial;
  toriiBlackLacquer: THREE.MeshPhysicalMaterial;
  toriiDarkStone: THREE.MeshStandardMaterial;
  treeBarkSakura: THREE.MeshStandardMaterial;
  treeBarkWisteria: THREE.MeshStandardMaterial;
  sakuraBlossom: THREE.MeshStandardMaterial;
  sakuraLeaf: THREE.MeshStandardMaterial;
  fallingPetal: THREE.MeshStandardMaterial;
  wisteriaBlossom: THREE.MeshStandardMaterial;
  wisteriaLeaf: THREE.MeshStandardMaterial;
  stoneLantern: THREE.MeshStandardMaterial;
  basaltCliff: THREE.MeshStandardMaterial;
  mossyRock: THREE.MeshStandardMaterial;
  islandGrass: THREE.MeshStandardMaterial;
  zenGravel: THREE.MeshStandardMaterial;
  pondBedStone: THREE.MeshStandardMaterial;
  riverPebble: THREE.MeshStandardMaterial;
  lilyPad: THREE.MeshStandardMaterial;
  lotusPetal: THREE.MeshStandardMaterial;
  koiMaterial: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  draftingLine: THREE.LineBasicMaterial;
  bookSpineBase: THREE.MeshStandardMaterial;
  windTimeUniform: WindUniformRef;
  updateMarbleFinish: (finishId: MarbleFinishId) => void;
  setWindowGlow: (colorHex: string, emissiveIntensity: number) => void;
  setWindTime: (time: number) => void;
  dispose: () => void;
}

interface FinishTextureBundle {
  primary: MarbleTextureSet;
  floralWall: MarbleTextureSet;
  floralPillar: MarbleTextureSet;
  trim: MarbleTextureSet;
}

/**
 * Injects gentle organic vertex-level wind sway into an instanced PBR foliage material
 * while preserving full PBR lighting, shadows, and environment reflections.
 */
function attachFoliageWindSway(
  material: THREE.MeshStandardMaterial,
  windTimeUniform: WindUniformRef,
  swayAmp: number,
  swayFreq: number,
  cacheKey: string,
): void {
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.uniforms.uSwayAmp = { value: swayAmp };
    shader.uniforms.uSwayFreq = { value: swayFreq };

    shader.vertexShader =
      `
      uniform float uWindTime;
      uniform float uSwayAmp;
      uniform float uSwayFreq;
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec3 instOrigin = vec3(0.0);
      #ifdef USE_INSTANCING
        instOrigin = instanceMatrix[3].xyz;
      #endif
      float windPhase = instOrigin.x * 0.42 + instOrigin.z * 0.37 + instOrigin.y * 0.55;
      float gust = sin(uWindTime * uSwayFreq + windPhase) * 0.65
                 + sin(uWindTime * (uSwayFreq * 1.73) + windPhase * 1.9) * 0.35;
      float flutter = cos(uWindTime * (uSwayFreq * 2.3) + position.x * 8.0 + windPhase) * 0.25;
      float heightFactor = clamp((instOrigin.y - 1.2) * 0.22, 0.2, 1.35);
      transformed.x += (gust + flutter) * uSwayAmp * heightFactor;
      transformed.z += (gust * 0.7 - flutter * 0.5) * uSwayAmp * heightFactor;
      transformed.y += sin(uWindTime * (uSwayFreq * 1.2) + windPhase) * uSwayAmp * 0.28 * heightFactor;
      `,
    );
  };
}

export function createSanctuaryMaterials(
  initialFinish: MarbleFinishId,
  maxAnisotropy: number,
): SanctuaryMaterials {
  const finishCache = new Map<MarbleFinishId, FinishTextureBundle>();
  const windTimeUniform: WindUniformRef = { value: 0 };

  const getOrCreateFinishTextures = (finishId: MarbleFinishId): FinishTextureBundle => {
    const existing = finishCache.get(finishId);
    if (existing) return existing;
    const spec = MARBLE_FINISHES[finishId];
    const created: FinishTextureBundle = {
      primary: createMarbleTextureSet(spec, maxAnisotropy, 384, 17, 2),
      floralWall: createGoldenFloralWallTextureSet(spec, maxAnisotropy, 512, 2),
      floralPillar: createGoldenFloralPillarTextureSet(spec, maxAnisotropy, 512),
      trim: createMarbleTextureSet(spec, maxAnisotropy, 384, 41, 1),
    };
    finishCache.set(finishId, created);
    return created;
  };

  const initialSpec = MARBLE_FINISHES[initialFinish];
  const initialBundle = getOrCreateFinishTextures(initialFinish);

  const travertineTex = createTravertinePlazaTextures(maxAnisotropy, 512);
  const medallionTex = createSanctuaryMedallionTexture(maxAnisotropy, 512);
  const shadowTex = createContactShadowTexture(256);
  const sakuraBarkTex = createTreeBarkTextures('#4a3430', '#1f1514', maxAnisotropy, 61, 256);
  const wisteriaBarkTex = createTreeBarkTextures('#54463e', '#261e1b', maxAnisotropy, 89, 256);
  const basaltTex = createBasaltStrataTextures(maxAnisotropy, 384);
  const zenGravelTex = createZenGravelTextures(maxAnisotropy, 256);
  const mossGrassTex = createMossGrassTextures(maxAnisotropy, 256);

  // Sculptural statuary white marble calibrated for linear-HDR bloom (rich relief, zero glare)
  const marblePrimary = new THREE.MeshPhysicalMaterial({
    color: 0xd0cdc6,
    map: initialBundle.primary.map,
    bumpMap: initialBundle.primary.bumpMap,
    bumpScale: initialSpec.bumpScale * 1.2,
    roughnessMap: initialBundle.primary.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.32,
  });

  // White marble sanctuary walls inlaid with embossed metallic gold filigree
  const marbleFloralWall = new THREE.MeshPhysicalMaterial({
    color: 0xd4d0c9,
    map: initialBundle.floralWall.map,
    bumpMap: initialBundle.floralWall.bumpMap,
    bumpScale: initialSpec.bumpScale * 1.9,
    roughnessMap: initialBundle.floralWall.roughnessMap,
    roughness: 1.0,
    metalnessMap: initialBundle.floralWall.metalnessMap,
    metalness: 0.92,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.55,
  });

  // Fluted Corinthian marble pillars engraved with ascending golden vines
  const marbleFloralPillar = new THREE.MeshPhysicalMaterial({
    color: 0xd6d3cc,
    map: initialBundle.floralPillar.map,
    bumpMap: initialBundle.floralPillar.bumpMap,
    bumpScale: initialSpec.bumpScale * 1.75,
    roughnessMap: initialBundle.floralPillar.roughnessMap,
    roughness: 1.0,
    metalnessMap: initialBundle.floralPillar.metalnessMap,
    metalness: 0.92,
    clearcoat: 0.1,
    clearcoatRoughness: 0.4,
    envMapIntensity: 0.58,
  });

  // Crisp carved marble moldings, cornices, ribs, balustrades, and capitals
  const marbleTrim = new THREE.MeshPhysicalMaterial({
    color: 0xd8d5ce,
    map: initialBundle.trim.map,
    bumpMap: initialBundle.trim.bumpMap,
    bumpScale: initialSpec.bumpScale * 1.1,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.1,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.34,
  });

  // Deeper cool-warm veined marble for architectural reveals, plinth risers & AO contrast
  const marbleVeinedDark = new THREE.MeshPhysicalMaterial({
    color: 0xa6a098,
    map: initialBundle.primary.map,
    bumpMap: initialBundle.primary.bumpMap,
    bumpScale: initialSpec.bumpScale * 1.15,
    roughness: 0.58,
    metalness: 0.04,
    clearcoat: 0.06,
    clearcoatRoughness: 0.5,
    envMapIntensity: 0.28,
  });

  // Dark carved recess stone for deep window jamb reveals & shadow joints
  const marbleShadowRecess = new THREE.MeshStandardMaterial({
    color: 0x3b3745,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.18,
  });

  // Multi-tiered courtyard white marble paving inlaid with geometric brass seams
  const travertine = new THREE.MeshStandardMaterial({
    color: 0xbcb6ab,
    map: travertineTex.map,
    bumpMap: travertineTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.82,
    metalness: 0.06,
    envMapIntensity: 0.24,
  });

  const medallionFloor = new THREE.MeshStandardMaterial({
    color: 0xd6d2ca,
    map: medallionTex,
    roughness: 0.46,
    metalness: 0.12,
    envMapIntensity: 0.42,
  });

  // Antique architectural bronze (doors, window mullions)
  const bronze = new THREE.MeshPhysicalMaterial({
    color: 0x5c4428,
    metalness: 0.88,
    roughness: 0.32,
    anisotropy: 0.45,
    envMapIntensity: 0.85,
  });

  // Satin-burnished metallic 24k gold filigree (rich luster without clipping into bloom glare)
  const gildedBronze = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialSpec.goldFiligreeHex),
    metalness: 0.92,
    roughness: 0.26,
    anisotropy: 0.55,
    clearcoat: 0.08,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.95,
  });

  // Warm amber recessed window glow (gently triggers bloom > 1.28 without washing surrounding marble)
  const windowGlow = new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    emissive: new THREE.Color('#ff8c1a'),
    emissiveIntensity: 1.85,
    roughness: 0.3,
    metalness: 0.04,
    envMapIntensity: 0.3,
  });

  // Glowing golden Aurelian sunburst emblem on the Imperial Torii plaque
  const toriiEmblemGlow = new THREE.MeshStandardMaterial({
    color: 0xe6ae32,
    emissive: new THREE.Color('#ffaa22'),
    emissiveIntensity: 1.9,
    metalness: 0.55,
    roughness: 0.28,
  });

  // Flickering warm lantern flame core inside granite tōrō lanterns
  const lanternFlame = new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: new THREE.Color('#ff8c1a'),
    emissiveIntensity: 2.2,
    roughness: 0.25,
    metalness: 0.0,
  });

  const brazierEmber = new THREE.MeshStandardMaterial({
    color: 0xffba5c,
    emissive: new THREE.Color('#ff8422'),
    emissiveIntensity: 2.4,
    roughness: 0.3,
    metalness: 0.0,
  });

  const walnutWood = new THREE.MeshStandardMaterial({
    color: 0x4f3626,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.45,
  });

  const pergolaTimber = new THREE.MeshStandardMaterial({
    color: 0x3b2620,
    map: wisteriaBarkTex.map,
    bumpMap: wisteriaBarkTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.74,
    metalness: 0.04,
    envMapIntensity: 0.4,
  });

  // Imperial Torii glossy vermilion lacquer
  const toriiVermilion = new THREE.MeshPhysicalMaterial({
    color: 0xb81f16,
    roughness: 0.22,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.0,
  });

  // Imperial Torii obsidian black lacquer for double-tiered kasagi roof
  const toriiBlackLacquer = new THREE.MeshPhysicalMaterial({
    color: 0x121319,
    roughness: 0.36,
    metalness: 0.18,
    clearcoat: 0.35,
    clearcoatRoughness: 0.34,
    envMapIntensity: 0.55,
  });

  // Carved dark basalt/granite pedestals for Torii nemaki bases
  const toriiDarkStone = new THREE.MeshStandardMaterial({
    color: 0x2a2c35,
    map: basaltTex.map,
    bumpMap: basaltTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.62,
    metalness: 0.1,
    envMapIntensity: 0.55,
  });

  // Dark furrowed textured bark for Sakura & Wisteria
  const treeBarkSakura = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sakuraBarkTex.map,
    bumpMap: sakuraBarkTex.bumpMap,
    bumpScale: 0.06,
    roughness: 0.9,
    metalness: 0.0,
  });

  const treeBarkWisteria = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wisteriaBarkTex.map,
    bumpMap: wisteriaBarkTex.bumpMap,
    bumpScale: 0.055,
    roughness: 0.88,
    metalness: 0.0,
  });

  // Individual 5-petal sakura blossoms (matte silk petals — zero bloom glare!)
  const sakuraBlossom = new THREE.MeshStandardMaterial({
    color: 0xf2e4e9,
    emissive: new THREE.Color('#c45888'),
    emissiveIntensity: 0.04,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.16,
  });
  attachFoliageWindSway(sakuraBlossom, windTimeUniform, 0.075, 1.45, 'sakura-blossom-wind');

  // Individual serrated green sakura leaves
  const sakuraLeaf = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.8,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.2,
  });
  attachFoliageWindSway(sakuraLeaf, windTimeUniform, 0.08, 1.55, 'sakura-leaf-wind');

  // Drifting falling sakura petals across courtyard
  const fallingPetal = new THREE.MeshStandardMaterial({
    color: 0xf6e6ec,
    emissive: new THREE.Color('#cc6896'),
    emissiveIntensity: 0.06,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.16,
  });

  // Individual cascading wisteria florets with graceful wind sway (rich royal-violet, zero neon haze)
  const wisteriaBlossom = new THREE.MeshStandardMaterial({
    color: 0xede6f8,
    emissive: new THREE.Color('#5a26b8'),
    emissiveIntensity: 0.07,
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.18,
  });
  attachFoliageWindSway(wisteriaBlossom, windTimeUniform, 0.13, 1.25, 'wisteria-blossom-wind');

  const wisteriaLeaf = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.74,
    metalness: 0.0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });
  attachFoliageWindSway(wisteriaLeaf, windTimeUniform, 0.085, 1.35, 'wisteria-leaf-wind');

  // Carved granite tōrō stone lanterns
  const stoneLantern = new THREE.MeshStandardMaterial({
    color: 0xbcb8b2,
    bumpMap: basaltTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });

  // Floating cosmic island craggy dark basalt & granite cliff strata (supports vertex colors for AO)
  const basaltCliff = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: basaltTex.map,
    bumpMap: basaltTex.bumpMap,
    bumpScale: 0.14,
    roughness: 0.88,
    metalness: 0.06,
    vertexColors: true,
    envMapIntensity: 0.4,
  });

  // Natural mossy border stones & boulders
  const mossyRock = new THREE.MeshStandardMaterial({
    color: 0x576158,
    map: basaltTex.map,
    bumpMap: basaltTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });

  // Terraced moss & manicured grass bordering the marble courtyard
  const islandGrass = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: mossGrassTex.map,
    bumpMap: mossGrassTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });

  // Raked Japanese zen stone garden gravel
  const zenGravel = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: zenGravelTex.map,
    bumpMap: zenGravelTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.28,
  });

  // Sculpted dark pond basin stone
  const pondBedStone = new THREE.MeshStandardMaterial({
    color: 0x16242b,
    bumpMap: basaltTex.bumpMap,
    bumpScale: 0.05,
    roughness: 0.88,
    metalness: 0.04,
  });

  // Instanced smooth wet river pebbles on pond beds
  const riverPebble = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.06,
    envMapIntensity: 0.55,
  });

  // Floating lily pads & lotus blossoms
  const lilyPad = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.52,
    metalness: 0.04,
    side: THREE.DoubleSide,
    envMapIntensity: 0.5,
  });

  const lotusPetal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color('#cf7ea4'),
    emissiveIntensity: 0.14,
    roughness: 0.48,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // Animated koi fish material (vivid underwater visibility)
  const koiMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color('#7a2e08'),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.08,
    envMapIntensity: 0.85,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const draftingLine = new THREE.LineBasicMaterial({
    color: 0xd9b159,
    transparent: true,
    opacity: 0.42,
  });

  const bookSpineBase = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.05,
  });

  const updateMarbleFinish = (finishId: MarbleFinishId) => {
    const spec = MARBLE_FINISHES[finishId];
    const bundle = getOrCreateFinishTextures(finishId);

    marblePrimary.map = bundle.primary.map;
    marblePrimary.bumpMap = bundle.primary.bumpMap;
    marblePrimary.roughnessMap = bundle.primary.roughnessMap;
    marblePrimary.bumpScale = spec.bumpScale * 1.2;
    marblePrimary.clearcoat = 0.08;
    marblePrimary.clearcoatRoughness = 0.45;
    marblePrimary.needsUpdate = true;

    marbleFloralWall.map = bundle.floralWall.map;
    marbleFloralWall.bumpMap = bundle.floralWall.bumpMap;
    marbleFloralWall.roughnessMap = bundle.floralWall.roughnessMap;
    marbleFloralWall.metalnessMap = bundle.floralWall.metalnessMap ?? null;
    marbleFloralWall.bumpScale = spec.bumpScale * 1.9;
    marbleFloralWall.clearcoat = 0.08;
    marbleFloralWall.needsUpdate = true;

    marbleFloralPillar.map = bundle.floralPillar.map;
    marbleFloralPillar.bumpMap = bundle.floralPillar.bumpMap;
    marbleFloralPillar.roughnessMap = bundle.floralPillar.roughnessMap;
    marbleFloralPillar.metalnessMap = bundle.floralPillar.metalnessMap ?? null;
    marbleFloralPillar.bumpScale = spec.bumpScale * 1.75;
    marbleFloralPillar.clearcoat = 0.1;
    marbleFloralPillar.needsUpdate = true;

    marbleTrim.map = bundle.trim.map;
    marbleTrim.bumpMap = bundle.trim.bumpMap;
    marbleTrim.bumpScale = spec.bumpScale * 1.1;
    marbleTrim.roughness = 0.44;
    marbleTrim.clearcoat = 0.1;
    marbleTrim.needsUpdate = true;

    marbleVeinedDark.map = bundle.primary.map;
    marbleVeinedDark.bumpMap = bundle.primary.bumpMap;
    marbleVeinedDark.needsUpdate = true;

    gildedBronze.color.set(spec.goldFiligreeHex);
  };

  const setWindowGlow = (colorHex: string, emissiveIntensity: number) => {
    windowGlow.emissive.set(colorHex);
    windowGlow.emissiveIntensity = emissiveIntensity;
    brazierEmber.emissiveIntensity = 1.4 + emissiveIntensity * 0.8;
    lanternFlame.emissiveIntensity = 1.9 + emissiveIntensity * 0.7;
  };

  const setWindTime = (time: number) => {
    windTimeUniform.value = time;
  };

  const dispose = () => {
    finishCache.forEach((b) => {
      b.primary.dispose();
      b.floralWall.dispose();
      b.floralPillar.dispose();
      b.trim.dispose();
    });
    finishCache.clear();
    travertineTex.dispose();
    medallionTex.dispose();
    shadowTex.dispose();
    sakuraBarkTex.dispose();
    wisteriaBarkTex.dispose();
    basaltTex.dispose();
    zenGravelTex.dispose();
    mossGrassTex.dispose();

    const allMaterials: THREE.Material[] = [
      marblePrimary,
      marbleFloralWall,
      marbleFloralPillar,
      marbleTrim,
      marbleVeinedDark,
      marbleShadowRecess,
      travertine,
      medallionFloor,
      bronze,
      gildedBronze,
      windowGlow,
      toriiEmblemGlow,
      lanternFlame,
      brazierEmber,
      walnutWood,
      pergolaTimber,
      toriiVermilion,
      toriiBlackLacquer,
      toriiDarkStone,
      treeBarkSakura,
      treeBarkWisteria,
      sakuraBlossom,
      sakuraLeaf,
      fallingPetal,
      wisteriaBlossom,
      wisteriaLeaf,
      stoneLantern,
      basaltCliff,
      mossyRock,
      islandGrass,
      zenGravel,
      pondBedStone,
      riverPebble,
      lilyPad,
      lotusPetal,
      koiMaterial,
      contactShadow,
      draftingLine,
      bookSpineBase,
    ];
    allMaterials.forEach((m) => m.dispose());
  };

  return {
    marblePrimary,
    marbleFloralWall,
    marbleFloralPillar,
    marbleTrim,
    marbleVeinedDark,
    marbleShadowRecess,
    travertine,
    medallionFloor,
    bronze,
    gildedBronze,
    windowGlow,
    toriiEmblemGlow,
    lanternFlame,
    brazierEmber,
    walnutWood,
    pergolaTimber,
    toriiVermilion,
    toriiBlackLacquer,
    toriiDarkStone,
    treeBarkSakura,
    treeBarkWisteria,
    sakuraBlossom,
    sakuraLeaf,
    fallingPetal,
    wisteriaBlossom,
    wisteriaLeaf,
    stoneLantern,
    basaltCliff,
    mossyRock,
    islandGrass,
    zenGravel,
    pondBedStone,
    riverPebble,
    lilyPad,
    lotusPetal,
    koiMaterial,
    contactShadow,
    draftingLine,
    bookSpineBase,
    windTimeUniform,
    updateMarbleFinish,
    setWindowGlow,
    setWindTime,
    dispose,
  };
}
