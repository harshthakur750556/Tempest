import * as THREE from 'three';
import {
  MARBLE_FINISHES,
  type MarbleFinishId,
} from '@/lib/architectureConfig';
import {
  createContactShadowTexture,
  createMarbleTextureSet,
  createSanctuaryMedallionTexture,
  createTravertinePlazaTextures,
  createWaterBumpTexture,
  type MarbleTextureSet,
} from './marbleTextures';

export interface SanctuaryMaterials {
  marblePrimary: THREE.MeshPhysicalMaterial;
  marbleTrim: THREE.MeshPhysicalMaterial;
  marbleVeinedDark: THREE.MeshPhysicalMaterial;
  travertine: THREE.MeshStandardMaterial;
  terraceHill: THREE.MeshStandardMaterial;
  medallionFloor: THREE.MeshStandardMaterial;
  bronze: THREE.MeshPhysicalMaterial;
  gildedBronze: THREE.MeshPhysicalMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  brazierEmber: THREE.MeshStandardMaterial;
  water: THREE.MeshPhysicalMaterial;
  walnutWood: THREE.MeshStandardMaterial;
  cypressFoliage: THREE.MeshStandardMaterial;
  cypressBark: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  draftingLine: THREE.LineBasicMaterial;
  bookSpineBase: THREE.MeshStandardMaterial;
  updateMarbleFinish: (finishId: MarbleFinishId) => void;
  setWindowGlow: (colorHex: string, emissiveIntensity: number) => void;
  dispose: () => void;
}

export function createSanctuaryMaterials(
  initialFinish: MarbleFinishId,
  maxAnisotropy: number,
): SanctuaryMaterials {
  const finishCache = new Map<
    MarbleFinishId,
    { primary: MarbleTextureSet; trim: MarbleTextureSet }
  >();

  const getOrCreateFinishTextures = (finishId: MarbleFinishId) => {
    const existing = finishCache.get(finishId);
    if (existing) return existing;
    const spec = MARBLE_FINISHES[finishId];
    const created = {
      primary: createMarbleTextureSet(spec, maxAnisotropy, 384, 17, 2),
      trim: createMarbleTextureSet(spec, maxAnisotropy, 384, 41, 1),
    };
    finishCache.set(finishId, created);
    return created;
  };

  const initialSpec = MARBLE_FINISHES[initialFinish];
  const initialPair = getOrCreateFinishTextures(initialFinish);

  const travertineTex = createTravertinePlazaTextures(maxAnisotropy, 512);
  const medallionTex = createSanctuaryMedallionTexture(maxAnisotropy, 512);
  const waterBumpTex = createWaterBumpTexture(maxAnisotropy, 256);
  const shadowTex = createContactShadowTexture(256);

  // Primary Carrara/Calacatta white marble (walls, drum, dome, portico massing)
  const marblePrimary = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: initialPair.primary.map,
    bumpMap: initialPair.primary.bumpMap,
    bumpScale: initialSpec.bumpScale,
    roughnessMap: initialPair.primary.roughnessMap,
    roughness: 1.0,
    metalness: 0.02,
    clearcoat: initialSpec.clearcoat,
    clearcoatRoughness: initialSpec.clearcoatRoughness,
    envMapIntensity: 0.78,
  });

  // Slightly brighter honed white marble for fluted columns, capitals, cornices, ribs
  const marbleTrim = new THREE.MeshPhysicalMaterial({
    color: 0xfbf9f5,
    map: initialPair.trim.map,
    bumpMap: initialPair.trim.bumpMap,
    bumpScale: initialSpec.bumpScale * 0.85,
    roughness: Math.max(0.2, initialSpec.roughnessBase - 0.05),
    metalness: 0.03,
    clearcoat: initialSpec.clearcoat + 0.1,
    clearcoatRoughness: Math.max(0.14, initialSpec.clearcoatRoughness - 0.04),
    envMapIntensity: 0.88,
  });

  // Bardiglio dove-grey veined marble for crisp architectural frieze bands & reveals
  const marbleVeinedDark = new THREE.MeshPhysicalMaterial({
    color: 0xa2a9b2,
    map: initialPair.primary.map,
    bumpMap: initialPair.primary.bumpMap,
    bumpScale: initialSpec.bumpScale * 0.9,
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.18,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.72,
  });

  // Matte honed travertine stone plaza (deliberate roughness & tone contrast vs white marble)
  const travertine = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: travertineTex.map,
    bumpMap: travertineTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.8,
    metalness: 0.0,
    envMapIntensity: 0.4,
  });

  // Surrounding Mediterranean limestone hillside & sanctuary terrace grounds
  const terraceHill = new THREE.MeshStandardMaterial({
    color: 0xb1aa9d,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });

  // Interior sanctuary inlaid compass medallion floor
  const medallionFloor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: medallionTex,
    roughness: 0.28,
    metalness: 0.08,
    envMapIntensity: 0.85,
  });

  // Antique patinated architectural bronze (doors, window mullions, armillary base)
  const bronze = new THREE.MeshPhysicalMaterial({
    color: 0x624d33,
    metalness: 0.86,
    roughness: 0.3,
    anisotropy: 0.55,
    envMapIntensity: 1.15,
  });

  // Warm brushed gilded bronze (dome spire, pediment solar relief, armillary rings)
  const gildedBronze = new THREE.MeshPhysicalMaterial({
    color: 0xc8a15c,
    metalness: 0.92,
    roughness: 0.2,
    anisotropy: 0.7,
    envMapIntensity: 1.25,
  });

  // Warm translucent alabaster clerestory & portal transom glass
  const windowGlow = new THREE.MeshStandardMaterial({
    color: 0xffecd0,
    emissive: new THREE.Color('#ffca7a'),
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.05,
    envMapIntensity: 0.9,
  });

  // Warm glowing sanctuary brazier embers
  const brazierEmber = new THREE.MeshStandardMaterial({
    color: 0xffb454,
    emissive: new THREE.Color('#ff8c2e'),
    emissiveIntensity: 1.2,
    roughness: 0.4,
    metalness: 0.0,
  });

  // Reflecting pool water (deep slate-teal mirror-like architectural water)
  const water = new THREE.MeshPhysicalMaterial({
    color: 0x355466,
    bumpMap: waterBumpTex,
    bumpScale: 0.015,
    roughness: 0.06,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
    transparent: true,
    opacity: 0.92,
  });

  // Interior archive walnut shelving
  const walnutWood = new THREE.MeshStandardMaterial({
    color: 0x563d2d,
    roughness: 0.68,
    metalness: 0.04,
    envMapIntensity: 0.5,
  });

  // Sculpted Mediterranean cypress foliage (rich deep botanical contrast)
  const cypressFoliage = new THREE.MeshStandardMaterial({
    color: 0x38503e,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.3,
  });

  const cypressBark = new THREE.MeshStandardMaterial({
    color: 0x524236,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Soft contact grounding shadow beneath stylobate & pedestals
  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Subtle architectural drafting line overlay (semi-realistic ink contour toggle)
  const draftingLine = new THREE.LineBasicMaterial({
    color: 0x26231f,
    transparent: true,
    opacity: 0.34,
  });

  // Instanced archive scroll/book spines (tinted per instance via setColorAt)
  const bookSpineBase = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.05,
  });

  const updateMarbleFinish = (finishId: MarbleFinishId) => {
    const spec = MARBLE_FINISHES[finishId];
    const pair = getOrCreateFinishTextures(finishId);

    marblePrimary.map = pair.primary.map;
    marblePrimary.bumpMap = pair.primary.bumpMap;
    marblePrimary.roughnessMap = pair.primary.roughnessMap;
    marblePrimary.bumpScale = spec.bumpScale;
    marblePrimary.clearcoat = spec.clearcoat;
    marblePrimary.clearcoatRoughness = spec.clearcoatRoughness;
    marblePrimary.needsUpdate = true;

    marbleTrim.map = pair.trim.map;
    marbleTrim.bumpMap = pair.trim.bumpMap;
    marbleTrim.bumpScale = spec.bumpScale * 0.85;
    marbleTrim.roughness = Math.max(0.2, spec.roughnessBase - 0.05);
    marbleTrim.clearcoat = spec.clearcoat + 0.1;
    marbleTrim.clearcoatRoughness = Math.max(0.14, spec.clearcoatRoughness - 0.04);
    marbleTrim.needsUpdate = true;

    marbleVeinedDark.map = pair.primary.map;
    marbleVeinedDark.bumpMap = pair.primary.bumpMap;
    marbleVeinedDark.needsUpdate = true;
  };

  const setWindowGlow = (colorHex: string, emissiveIntensity: number) => {
    windowGlow.emissive.set(colorHex);
    windowGlow.emissiveIntensity = emissiveIntensity;
    brazierEmber.emissiveIntensity = 0.85 + emissiveIntensity * 1.15;
  };

  const dispose = () => {
    finishCache.forEach((pair) => {
      pair.primary.dispose();
      pair.trim.dispose();
    });
    finishCache.clear();
    travertineTex.dispose();
    medallionTex.dispose();
    waterBumpTex.dispose();
    shadowTex.dispose();

    const allMaterials = [
      marblePrimary,
      marbleTrim,
      marbleVeinedDark,
      travertine,
      terraceHill,
      medallionFloor,
      bronze,
      gildedBronze,
      windowGlow,
      brazierEmber,
      water,
      walnutWood,
      cypressFoliage,
      cypressBark,
      contactShadow,
      draftingLine,
      bookSpineBase,
    ];
    allMaterials.forEach((m) => m.dispose());
  };

  return {
    marblePrimary,
    marbleTrim,
    marbleVeinedDark,
    travertine,
    terraceHill,
    medallionFloor,
    bronze,
    gildedBronze,
    windowGlow,
    brazierEmber,
    water,
    walnutWood,
    cypressFoliage,
    cypressBark,
    contactShadow,
    draftingLine,
    bookSpineBase,
    updateMarbleFinish,
    setWindowGlow,
    dispose,
  };
}
