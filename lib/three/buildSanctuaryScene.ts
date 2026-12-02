import * as THREE from 'three';
import {
  SANCTUARY_DIMS,
  buildColumnPlacements,
  computeExplodeOffsets,
} from '@/lib/architectureConfig';
import type { SanctuaryMaterials } from './materials';
import {
  buildColumnInstance,
  createArchedWindowAssembly,
  createBrazierPedestal,
  createBronzeSanctuaryDoors,
  createCupolaLantern,
  createInteriorArchiveCore,
  createPedimentAssembly,
  createRibbedDomeAssembly,
  createSharedColumnAssets,
  enableShadows,
} from './geometryBuilders';
import {
  createCourtyardBalustradeSegment,
  createImperialToriiGate,
  createOrnateStoneLantern,
} from './courtyardAndCosmos';
import {
  createFallingSakuraPetals,
  createSakuraGrove,
  createWisteriaGroveAndPergolas,
} from './foliageAndTrees';
import {
  createFloatingCosmicIsland,
  createReflectionPondsAndBridge,
} from './pondsAndIsland';
import { createCosmicBlackHoleAndSky } from './blackHoleCosmos';

export interface SanctuaryRig {
  root: THREE.Group;
  armillaryRings: THREE.Group;
  setExplodeAmount: (amount: number) => void;
  setDraftingLinesVisible: (visible: boolean) => void;
  setBlackHoleAtmosphere: (
    intensity: number,
    starOpacity: number,
    skyTopHex: string,
    skyHorizonHex: string,
    sunHex: string,
  ) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Assembles the complete overhauled Aurelian Archive Sanctuary atop a dramatic
 * floating cosmic island suspended in deep space before a colossal animated black hole.
 */
export function buildSanctuaryRig(
  materials: SanctuaryMaterials,
  isSoftwareGl: boolean,
): SanctuaryRig {
  const root = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const draftingEdges: THREE.LineSegments[] = [];

  const registerGeometry = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const addDraftingContour = (mesh: THREE.Mesh, thresholdAngle = 24) => {
    const edgeGeo = registerGeometry(new THREE.EdgesGeometry(mesh.geometry, thresholdAngle));
    const lines = new THREE.LineSegments(edgeGeo, materials.draftingLine);
    lines.visible = false;
    mesh.add(lines);
    draftingEdges.push(lines);
  };

  const podiumH = SANCTUARY_DIMS.stylobateHeight;

  // ============================================================================
  // LAYER 0: FLOATING COSMIC ISLAND, MULTI-TIERED MARBLE COURTYARD & PONDS
  // ============================================================================
  const landscapeGroup = new THREE.Group();
  root.add(landscapeGroup);

  // 1. Dramatic Floating Cosmic Island Terrain (craggy basalt underside, grass, zen gardens,
  //    hanging roots, detached floating rock shards, misty waterfalls — zero flat horizon plane!)
  const floatingIsland = createFloatingCosmicIsland(materials, disposables);
  landscapeGroup.add(floatingIsland.group);

  // 2. Multi-Tiered White Marble Sanctuary Terrace Paving with Geometric Brass/Gold Trim
  // Main sanctuary terrace deck (sits behind the reflection lagoon, z = -22..14.4)
  const terraceLowerGeo = registerGeometry(new THREE.BoxGeometry(39.4, 0.24, 34.4));
  const terraceLower = new THREE.Mesh(terraceLowerGeo, materials.travertine);
  terraceLower.position.set(0, 0.04, -3.0);
  terraceLower.receiveShadow = true;
  landscapeGroup.add(terraceLower);

  const terraceUpperGeo = registerGeometry(new THREE.BoxGeometry(35.8, 0.14, 30.8));
  const terraceUpper = new THREE.Mesh(terraceUpperGeo, materials.marblePrimary);
  terraceUpper.position.set(0, 0.18, -2.6);
  terraceUpper.receiveShadow = true;
  landscapeGroup.add(terraceUpper);

  // Inlaid geometric brass/gold trim border framing the sanctuary marble terrace
  const terraceGoldFrontGeo = registerGeometry(new THREE.BoxGeometry(36.0, 0.04, 0.18));
  const terraceGoldSideGeo = registerGeometry(new THREE.BoxGeometry(0.18, 0.04, 31.0));
  for (const sz of [-1, 1]) {
    const bar = new THREE.Mesh(terraceGoldFrontGeo, materials.gildedBronze);
    bar.position.set(0, 0.245, -2.6 + sz * 15.2);
    landscapeGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(terraceGoldSideGeo, materials.gildedBronze);
    bar.position.set(sx * 17.7, 0.245, -2.6);
    landscapeGroup.add(bar);
  }

  // Torii Forecourt Marble Promenade Deck (front promontory south of the reflection pond, z = 25.4..41.5)
  const forecourtGeo = registerGeometry(new THREE.BoxGeometry(26.0, 0.24, 15.6));
  const forecourt = new THREE.Mesh(forecourtGeo, materials.travertine);
  forecourt.position.set(0, 0.04, 33.4);
  forecourt.receiveShadow = true;
  landscapeGroup.add(forecourt);

  // Ceremonial Axial White Marble Approach Runner with Twin Metallic Gold Inlay Borders
  const axialWalkGeo = registerGeometry(new THREE.BoxGeometry(6.8, 0.08, 17.2));
  const axialWalk = new THREE.Mesh(axialWalkGeo, materials.marblePrimary);
  axialWalk.position.set(0, 0.16, 33.2);
  axialWalk.receiveShadow = true;
  landscapeGroup.add(axialWalk);

  const walkGoldEdgeGeo = registerGeometry(new THREE.BoxGeometry(0.16, 0.095, 17.2));
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(walkGoldEdgeGeo, materials.gildedBronze);
    edge.position.set(side * 3.25, 0.165, 33.2);
    landscapeGroup.add(edge);
  }

  // Twin East & West Marble Garden Promenade Walks flanking the reflection lagoon (under Wisteria Pergolas)
  const sideWalkGeo = registerGeometry(new THREE.BoxGeometry(5.8, 0.22, 16.0));
  const sideWalkGoldGeo = registerGeometry(new THREE.BoxGeometry(0.12, 0.04, 15.6));
  for (const side of [-1, 1]) {
    const sWalk = new THREE.Mesh(sideWalkGeo, materials.travertine);
    sWalk.position.set(side * 18.2, 0.04, 20.4);
    sWalk.receiveShadow = true;
    landscapeGroup.add(sWalk);

    const sGold = new THREE.Mesh(sideWalkGoldGeo, materials.gildedBronze);
    sGold.position.set(side * 15.5, 0.16, 20.4);
    landscapeGroup.add(sGold);
  }

  // Carved Low Classical Marble Balustrades framing the Sanctuary Terrace Overlooks
  for (const side of [-1, 1]) {
    // Front overlooks facing the reflection lagoon on either side of the grand stairs
    const frontBal = createCourtyardBalustradeSegment(8.4, materials, disposables);
    frontBal.position.set(side * 11.4, 0.24, 12.6);
    landscapeGroup.add(frontBal);

    // Side terrace balustrades
    const sideBal = createCourtyardBalustradeSegment(18.0, materials, disposables);
    sideBal.position.set(side * 17.6, 0.24, 0.8);
    sideBal.rotation.y = Math.PI / 2;
    landscapeGroup.add(sideBal);

    // Outer Torii forecourt balustrades
    const foreBal = createCourtyardBalustradeSegment(7.2, materials, disposables);
    foreBal.position.set(side * 9.0, 0.16, 39.8);
    landscapeGroup.add(foreBal);
  }

  // Soft contact shadow grounding beneath the sanctuary stylobate
  const shadowPlaneGeo = registerGeometry(new THREE.PlaneGeometry(36, 31));
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, materials.contactShadow);
  shadowPlane.position.set(0, 0.26, 0.4);
  landscapeGroup.add(shadowPlane);

  // 3. Sculpted Recessed Animated Water Reflection Ponds + Arched Stone/Gold Footbridge
  //    (river pebbles, mossy border stones, lily pads, lotus flowers & swimming koi fish!)
  const reflectionPonds = createReflectionPondsAndBridge(materials, disposables);
  landscapeGroup.add(reflectionPonds.group);

  // ============================================================================
  // IMPERIAL MYŌJIN TORII GATE, SIDE PORTALS & FLICKERING TŌRŌ STONE LANTERNS
  // ============================================================================
  const mainTorii = createImperialToriiGate(1.22, materials, disposables);
  mainTorii.position.set(0, 0.18, SANCTUARY_DIMS.mainToriiZ);
  landscapeGroup.add(mainTorii);

  // Flanking East & West secondary imperial Torii portals framing the garden wings
  for (const side of [-1, 1]) {
    const sideTorii = createImperialToriiGate(0.72, materials, disposables);
    sideTorii.position.set(side * 22.8, 0.08, 20.4);
    sideTorii.rotation.y = side * -(Math.PI / 2);
    landscapeGroup.add(sideTorii);
  }

  // 6 Ornate Granite Tōrō Stone Lanterns (4 with warm flickering point lights flanking the bridge)
  const lanternCoords: Array<{ x: number; y: number; z: number; lit: boolean }> = [
    { x: -3.9, y: 0.18, z: 15.0, lit: true },
    { x: 3.9, y: 0.18, z: 15.0, lit: true },
    { x: -3.9, y: 0.18, z: 25.8, lit: true },
    { x: 3.9, y: 0.18, z: 25.8, lit: true },
    { x: -5.4, y: 0.18, z: 34.4, lit: false },
    { x: 5.4, y: 0.18, z: 34.4, lit: false },
  ];
  const lanternLights: Array<{ light: THREE.PointLight; phase: number; baseIntensity: number }> = [];
  lanternCoords.forEach((lc, idx) => {
    const lantern = createOrnateStoneLantern(materials, disposables, lc.lit);
    lantern.group.position.set(lc.x, lc.y, lc.z);
    landscapeGroup.add(lantern.group);
    if (lantern.pointLight) {
      lanternLights.push({
        light: lantern.pointLight,
        phase: idx * 1.9 + 0.5,
        baseIntensity: 2.4,
      });
    }
  });

  // ============================================================================
  // REALISTIC MULTI-BRANCHING SAKURA GROVE, FALLING PETALS & WISTERIA PERGOLAS
  // ============================================================================
  const sakuraGrove = createSakuraGrove(
    [
      { x: -16.4, y: 0.04, z: 34.8, scale: 1.08, seed: 101 },
      { x: 16.4, y: 0.04, z: 34.8, scale: 1.06, seed: 202 },
      { x: -23.0, y: 0.04, z: 11.0, scale: 1.14, seed: 303 },
      { x: 23.0, y: 0.04, z: 11.0, scale: 1.12, seed: 404 },
      { x: -19.2, y: 0.04, z: -15.4, scale: 1.16, seed: 505 },
      { x: 19.2, y: 0.04, z: -15.4, scale: 1.16, seed: 606 },
    ],
    materials,
    disposables,
  );
  landscapeGroup.add(sakuraGrove);

  const wisteriaGrove = createWisteriaGroveAndPergolas(
    [
      { x: -23.0, y: 0.04, z: -4.2, scale: 1.12, seed: 707 },
      { x: 23.0, y: 0.04, z: -4.2, scale: 1.1, seed: 808 },
      { x: -12.2, y: 0.04, z: -21.2, scale: 1.08, seed: 909 },
      { x: 12.2, y: 0.04, z: -21.2, scale: 1.08, seed: 1010 },
    ],
    [
      { x: -18.2, y: 0.14, z: 20.4, width: 4.2, length: 10.8, height: 4.1, rotationY: 0, seed: 1414 },
      { x: 18.2, y: 0.14, z: 20.4, width: 4.2, length: 10.8, height: 4.1, rotationY: 0, seed: 1515 },
    ],
    materials,
    disposables,
  );
  landscapeGroup.add(wisteriaGrove);

  // Gently drifting falling sakura petals floating across the courtyard & ponds
  const fallingPetals = createFallingSakuraPetals(220, materials, disposables);
  landscapeGroup.add(fallingPetals.mesh);

  // ============================================================================
  // LAYER 1: MONUMENTAL STEPPED STYLOBATE, GRAND STAIRS & BRAZIERS
  // ============================================================================
  const plinthGroup = new THREE.Group();
  root.add(plinthGroup);

  const tierSpecs = [
    { w: SANCTUARY_DIMS.stylobateWidth + 2.2, d: SANCTUARY_DIMS.stylobateDepth + 2.2, h: 0.45, y: 0.225 },
    { w: SANCTUARY_DIMS.stylobateWidth + 1.1, d: SANCTUARY_DIMS.stylobateDepth + 1.1, h: 0.48, y: 0.45 + 0.24 },
    { w: SANCTUARY_DIMS.stylobateWidth, d: SANCTUARY_DIMS.stylobateDepth, h: podiumH - 0.93, y: 0.93 + (podiumH - 0.93) * 0.5 },
  ];
  tierSpecs.forEach((t, idx) => {
    const geo = registerGeometry(new THREE.BoxGeometry(t.w, t.h, t.d));
    const mesh = new THREE.Mesh(geo, idx === 1 ? materials.marbleVeinedDark : materials.marblePrimary);
    mesh.position.set(0, t.y, 0.2);
    plinthGroup.add(mesh);
    addDraftingContour(mesh, 30);
  });

  // Grand ceremonial front steps (7 wide marble risers with dark AO riser contrast)
  const stepW = 14.2;
  const stepCount = SANCTUARY_DIMS.stepCount;
  const stepH = podiumH / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const depth = 3.5 - i * 0.46;
    const sGeo = registerGeometry(new THREE.BoxGeometry(stepW, stepH, depth));
    const step = new THREE.Mesh(sGeo, i % 2 === 0 ? materials.marbleTrim : materials.marbleVeinedDark);
    step.position.set(0, stepH * (i + 0.5), 11.7 + depth * 0.5);
    plinthGroup.add(step);
  }

  // Flanking stair cheek walls (parotids) crowned with bronze sanctuary braziers
  const cheekGeo = registerGeometry(new THREE.BoxGeometry(1.45, podiumH + 0.24, 3.8));
  const cheekCapGeo = registerGeometry(new THREE.BoxGeometry(1.68, 0.16, 4.02));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, materials.marblePrimary);
    cheek.position.set(side * (stepW * 0.5 + 0.72), (podiumH + 0.24) * 0.5, 13.4);
    plinthGroup.add(cheek);
    addDraftingContour(cheek, 30);

    const cap = new THREE.Mesh(cheekCapGeo, materials.marbleTrim);
    cap.position.set(side * (stepW * 0.5 + 0.72), podiumH + 0.32, 13.4);
    plinthGroup.add(cap);

    const brazier = createBrazierPedestal(materials, disposables);
    brazier.position.set(side * (stepW * 0.5 + 0.72), podiumH + 0.4, 14.3);
    plinthGroup.add(brazier);
  }

  // Twin entrance forecourt braziers flanking the grand Imperial Torii gate
  for (const side of [-1, 1]) {
    const foreBrazier = createBrazierPedestal(materials, disposables);
    foreBrazier.scale.setScalar(0.84);
    foreBrazier.position.set(side * 6.8, 0.18, 30.8);
    landscapeGroup.add(foreBrazier);
  }

  // ============================================================================
  // LAYER 2: MAIN SANCTUARY ROTUNDA WALLS, ARCHIVE WINGS & INTERIOR CORE
  // ============================================================================
  const coreWallsGroup = new THREE.Group();
  root.add(coreWallsGroup);

  const wallH = SANCTUARY_DIMS.rotundaWallHeight;
  const rotR = SANCTUARY_DIMS.rotundaRadius;

  const { group: interiorCore, armillaryRings } = createInteriorArchiveCore(
    podiumH,
    rotR,
    materials,
    disposables,
  );
  coreWallsGroup.add(interiorCore);

  const rotundaArcShape = new THREE.Shape();
  const outerR = rotR + 0.55;
  const innerR = rotR - 0.55;
  const gapHalf = 0.26;
  const startA = Math.PI * 0.5 + gapHalf;
  const endA = Math.PI * 2.5 - gapHalf;
  rotundaArcShape.absarc(0, 0, outerR, startA, endA, false);
  rotundaArcShape.absarc(0, 0, innerR, endA, startA, true);
  rotundaArcShape.closePath();

  const rotundaWallGeo = registerGeometry(
    new THREE.ExtrudeGeometry(rotundaArcShape, {
      depth: wallH,
      bevelEnabled: false,
      curveSegments: 36,
    }),
  );
  rotundaWallGeo.rotateX(-Math.PI / 2);
  rotundaWallGeo.rotateY(Math.PI);
  const rotundaWallMesh = new THREE.Mesh(rotundaWallGeo, materials.marblePrimary);
  rotundaWallMesh.position.y = podiumH;
  coreWallsGroup.add(rotundaWallMesh);
  addDraftingContour(rotundaWallMesh, 32);

  const rotundaFloralSkinGeo = registerGeometry(
    new THREE.CylinderGeometry(
      outerR + 0.025,
      outerR + 0.025,
      wallH - 0.85,
      44,
      1,
      true,
      gapHalf,
      Math.PI * 2 - gapHalf * 2,
    ),
  );
  const rotundaFloralSkin = new THREE.Mesh(rotundaFloralSkinGeo, materials.marbleFloralWall);
  rotundaFloralSkin.position.y = podiumH + 0.48 + (wallH - 0.85) * 0.5;
  coreWallsGroup.add(rotundaFloralSkin);

  const baseBandGeo = registerGeometry(new THREE.CylinderGeometry(outerR + 0.22, outerR + 0.34, 0.72, 40));
  const midBandGeo = registerGeometry(new THREE.CylinderGeometry(outerR + 0.16, outerR + 0.16, 0.28, 40));
  const goldTrimRingGeo = registerGeometry(new THREE.TorusGeometry(outerR + 0.19, 0.055, 8, 56));
  goldTrimRingGeo.rotateX(Math.PI / 2);

  const baseBand = new THREE.Mesh(baseBandGeo, materials.marbleVeinedDark);
  baseBand.position.y = podiumH + 0.36;
  coreWallsGroup.add(baseBand);

  const midBand = new THREE.Mesh(midBandGeo, materials.marbleTrim);
  midBand.position.y = podiumH + wallH * 0.54;
  coreWallsGroup.add(midBand);

  const midGoldTrim = new THREE.Mesh(goldTrimRingGeo, materials.gildedBronze);
  midGoldTrim.position.y = podiumH + wallH * 0.54 + 0.16;
  coreWallsGroup.add(midGoldTrim);

  // Front Pronaos Vestibule Wall Framing Monumental Bronze Sanctuary Doors
  const vestibuleLeftGeo = registerGeometry(new THREE.BoxGeometry(2.55, wallH, 1.35));
  const vestibuleLintelGeo = registerGeometry(new THREE.BoxGeometry(8.8, 1.85, 1.35));
  const pierGoldTrimGeo = registerGeometry(new THREE.BoxGeometry(2.64, 0.14, 1.44));
  for (const side of [-1, 1]) {
    const pier = new THREE.Mesh(vestibuleLeftGeo, materials.marbleFloralWall);
    pier.position.set(side * 3.12, podiumH + wallH * 0.5, 6.4);
    coreWallsGroup.add(pier);
    addDraftingContour(pier, 28);

    const pGoldMid = new THREE.Mesh(pierGoldTrimGeo, materials.gildedBronze);
    pGoldMid.position.set(side * 3.12, podiumH + wallH * 0.54, 6.4);
    coreWallsGroup.add(pGoldMid);
  }
  const vestibuleLintel = new THREE.Mesh(vestibuleLintelGeo, materials.marbleFloralWall);
  vestibuleLintel.position.set(0, podiumH + wallH - 0.92, 6.4);
  coreWallsGroup.add(vestibuleLintel);

  const bronzeDoors = createBronzeSanctuaryDoors(materials, disposables);
  bronzeDoors.position.set(0, podiumH, 6.95);
  coreWallsGroup.add(bronzeDoors);

  // Engaged Pilasters & Tall Recessed Glowing Arched Windows around the Rotunda Exterior
  const pilasterGeo = registerGeometry(new THREE.BoxGeometry(0.62, wallH - 0.6, 0.36));
  const pilasterCapGeo = registerGeometry(new THREE.BoxGeometry(0.84, 0.34, 0.5));
  const rotWindowAngles = [
    Math.PI * 0.2,
    Math.PI * 0.35,
    -Math.PI * 0.2,
    -Math.PI * 0.35,
    Math.PI * 0.85,
    Math.PI * 1.0,
    Math.PI * 1.15,
  ];
  rotWindowAngles.forEach((a) => {
    const win = createArchedWindowAssembly(1.55, 3.6, 0.34, materials, disposables);
    const wx = Math.sin(a) * (outerR + 0.04);
    const wz = Math.cos(a) * (outerR + 0.04);
    win.position.set(wx, podiumH + 2.35, wz);
    win.rotation.y = a;
    coreWallsGroup.add(win);
  });

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (Math.cos(a) > 0.85) continue;
    const px = Math.sin(a) * (outerR + 0.08);
    const pz = Math.cos(a) * (outerR + 0.08);

    const pil = new THREE.Mesh(pilasterGeo, materials.marbleTrim);
    pil.position.set(px, podiumH + wallH * 0.5, pz);
    pil.rotation.y = a;
    coreWallsGroup.add(pil);

    const pCap = new THREE.Mesh(pilasterCapGeo, materials.gildedBronze);
    pCap.position.set(px, podiumH + wallH - 0.35, pz);
    pCap.rotation.y = a;
    coreWallsGroup.add(pCap);
  }

  // Symmetrical East & West Manuscript Archive Wings
  const wingW = 6.4;
  const wingH = SANCTUARY_DIMS.wingColumnHeight + 0.3;
  const wingD = 10.6;
  const wingBodyGeo = registerGeometry(new THREE.BoxGeometry(wingW, wingH, wingD));
  const wingBaseGeo = registerGeometry(new THREE.BoxGeometry(wingW + 0.36, 0.72, wingD + 0.36));
  const wingStringGeo = registerGeometry(new THREE.BoxGeometry(wingW + 0.24, 0.22, wingD + 0.24));

  for (const side of [-1, 1]) {
    const wingCenterX = side * 9.3;
    const wingCenterZ = -0.35;

    const wingBody = new THREE.Mesh(wingBodyGeo, materials.marbleFloralWall);
    wingBody.position.set(wingCenterX, podiumH + wingH * 0.5, wingCenterZ);
    coreWallsGroup.add(wingBody);
    addDraftingContour(wingBody, 28);

    const wingBase = new THREE.Mesh(wingBaseGeo, materials.marbleVeinedDark);
    wingBase.position.set(wingCenterX, podiumH + 0.36, wingCenterZ);
    coreWallsGroup.add(wingBase);

    const wingString = new THREE.Mesh(wingStringGeo, materials.gildedBronze);
    wingString.position.set(wingCenterX, podiumH + wingH * 0.55, wingCenterZ);
    coreWallsGroup.add(wingString);

    for (const dx of [-1.45, 1.45]) {
      const fWin = createArchedWindowAssembly(1.42, 3.35, 0.3, materials, disposables);
      fWin.position.set(wingCenterX + dx, podiumH + 1.55, wingCenterZ + wingD * 0.5 + 0.04);
      coreWallsGroup.add(fWin);

      const rWin = createArchedWindowAssembly(1.42, 3.35, 0.3, materials, disposables);
      rWin.position.set(wingCenterX + dx, podiumH + 1.55, wingCenterZ - wingD * 0.5 - 0.04);
      rWin.rotation.y = Math.PI;
      coreWallsGroup.add(rWin);
    }

    for (const dz of [-3.1, 0, 3.1]) {
      const sWin = createArchedWindowAssembly(1.42, 3.35, 0.3, materials, disposables);
      sWin.position.set(
        wingCenterX + side * (wingW * 0.5 + 0.04),
        podiumH + 1.55,
        wingCenterZ + dz,
      );
      sWin.rotation.y = side * (Math.PI / 2);
      coreWallsGroup.add(sWin);
    }
  }

  // ============================================================================
  // LAYER 3: PERISTYLE FLUTED CORINTHIAN COLONNADE (26 SCULPTED COLUMNS)
  // ============================================================================
  const colonnadeGroup = new THREE.Group();
  root.add(colonnadeGroup);

  const porticoColAssets = createSharedColumnAssets(
    SANCTUARY_DIMS.porticoColumnRadius,
    SANCTUARY_DIMS.porticoColumnHeight,
  );
  const wingColAssets = createSharedColumnAssets(
    SANCTUARY_DIMS.wingColumnRadius,
    SANCTUARY_DIMS.wingColumnHeight,
  );

  const columnPlacements = buildColumnPlacements();
  columnPlacements.forEach((col) => {
    const assets = col.zone === 'portico' ? porticoColAssets : wingColAssets;
    const colMesh = buildColumnInstance(assets, col.height, materials);
    colMesh.position.set(col.x, col.baseY, col.z);
    colonnadeGroup.add(colMesh);
  });

  // ============================================================================
  // LAYER 4: ENTABLATURE, DENTIL FRIEZE, PORTICO PEDIMENT & WING ROOFS
  // ============================================================================
  const entablatureGroup = new THREE.Group();
  root.add(entablatureGroup);

  const porticoTopY = podiumH + SANCTUARY_DIMS.porticoColumnHeight;
  const wingTopY = podiumH + SANCTUARY_DIMS.wingColumnHeight;

  const portW = 14.3;
  const portD = 5.4;
  const portCenterZ = 8.6;

  const architraveGeo = registerGeometry(new THREE.BoxGeometry(portW, 0.52, portD));
  const shadowRevealGeo = registerGeometry(new THREE.BoxGeometry(portW + 0.25, 0.09, portD + 0.25));
  const friezeGeo = registerGeometry(new THREE.BoxGeometry(portW - 0.16, 0.62, portD - 0.16));
  const corniceGeo = registerGeometry(new THREE.BoxGeometry(portW + 0.72, 0.34, portD + 0.72));

  const architrave = new THREE.Mesh(architraveGeo, materials.marbleTrim);
  architrave.position.set(0, porticoTopY + 0.26, portCenterZ);
  entablatureGroup.add(architrave);
  addDraftingContour(architrave, 30);

  // Dark carved AO shadow reveal tucked under the projecting cornice
  const corniceShadow = new THREE.Mesh(shadowRevealGeo, materials.marbleShadowRecess);
  corniceShadow.position.set(0, porticoTopY + 1.12, portCenterZ);
  entablatureGroup.add(corniceShadow);

  const cofferFrameGeo = registerGeometry(new THREE.BoxGeometry(1.75, 0.14, 1.55));
  const cofferRosetteGeo = registerGeometry(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 12));
  for (let cx = -4.8; cx <= 4.81; cx += 2.4) {
    for (const cz of [portCenterZ - 1.0, portCenterZ + 1.0]) {
      const coffer = new THREE.Mesh(cofferFrameGeo, materials.marbleShadowRecess);
      coffer.position.set(cx, porticoTopY - 0.02, cz);
      entablatureGroup.add(coffer);

      const rosette = new THREE.Mesh(cofferRosetteGeo, materials.gildedBronze);
      rosette.position.set(cx, porticoTopY - 0.08, cz);
      entablatureGroup.add(rosette);
    }
  }

  const frieze = new THREE.Mesh(friezeGeo, materials.marbleFloralWall);
  frieze.position.set(0, porticoTopY + 0.52 + 0.31, portCenterZ);
  entablatureGroup.add(frieze);

  const friezeGoldTrimGeo = registerGeometry(new THREE.BoxGeometry(portW + 0.06, 0.09, portD + 0.06));
  const friezeGoldTrim = new THREE.Mesh(friezeGoldTrimGeo, materials.gildedBronze);
  friezeGoldTrim.position.set(0, porticoTopY + 0.54, portCenterZ);
  entablatureGroup.add(friezeGoldTrim);

  const cornice = new THREE.Mesh(corniceGeo, materials.marbleTrim);
  cornice.position.set(0, porticoTopY + 0.52 + 0.62 + 0.17, portCenterZ);
  entablatureGroup.add(cornice);
  addDraftingContour(cornice, 30);

  // Instanced Classical Dentil Molding Blocks
  const dentilGeo = registerGeometry(new THREE.BoxGeometry(0.16, 0.16, 0.2));
  const dentilPositions: Array<{ x: number; y: number; z: number; ry: number }> = [];
  for (let x = -6.8; x <= 6.81; x += 0.34) {
    dentilPositions.push({ x, y: porticoTopY + 1.09, z: portCenterZ + portD * 0.5 + 0.14, ry: 0 });
  }
  for (const side of [-1, 1]) {
    for (let z = portCenterZ - portD * 0.45; z <= portCenterZ + portD * 0.48; z += 0.34) {
      dentilPositions.push({ x: side * (portW * 0.5 + 0.14), y: porticoTopY + 1.09, z, ry: Math.PI / 2 });
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      dentilPositions.push({ x: side * (7.2 + i * 0.38), y: wingTopY + 0.94, z: 6.72, ry: 0 });
    }
  }

  const dentilInstanced = new THREE.InstancedMesh(dentilGeo, materials.marbleTrim, dentilPositions.length);
  const dDummy = new THREE.Object3D();
  dentilPositions.forEach((dp, i) => {
    dDummy.position.set(dp.x, dp.y, dp.z);
    dDummy.rotation.set(0, dp.ry, 0);
    dDummy.updateMatrix();
    dentilInstanced.setMatrixAt(i, dDummy.matrix);
  });
  dentilInstanced.instanceMatrix.needsUpdate = true;
  dentilInstanced.computeBoundingSphere();
  entablatureGroup.add(dentilInstanced);

  const pediment = createPedimentAssembly(portW + 0.35, 3.15, portD, materials, disposables);
  pediment.position.set(0, porticoTopY + 1.48, portCenterZ);
  entablatureGroup.add(pediment);

  // Flanking East & West Wing Entablatures & Finials
  const wingEntW = 8.4;
  const wingEntD = 12.8;
  const wingEntGeo = registerGeometry(new THREE.BoxGeometry(wingEntW, 0.95, wingEntD));
  const wingCorniceGeo = registerGeometry(new THREE.BoxGeometry(wingEntW + 0.58, 0.28, wingEntD + 0.58));
  const wingGoldBeltGeo = registerGeometry(new THREE.BoxGeometry(wingEntW + 0.64, 0.08, wingEntD + 0.64));
  const wingAtticGeo = registerGeometry(new THREE.BoxGeometry(wingEntW - 0.45, 0.72, wingEntD - 0.45));
  const wingFinialGeo = registerGeometry(new THREE.ConeGeometry(0.28, 0.68, 8));

  for (const side of [-1, 1]) {
    const cx = side * 9.85;
    const cz = 0.2;

    const wEnt = new THREE.Mesh(wingEntGeo, materials.marblePrimary);
    wEnt.position.set(cx, wingTopY + 0.475, cz);
    entablatureGroup.add(wEnt);
    addDraftingContour(wEnt, 30);

    const wCornice = new THREE.Mesh(wingCorniceGeo, materials.marbleTrim);
    wCornice.position.set(cx, wingTopY + 1.09, cz);
    entablatureGroup.add(wCornice);

    const wGoldBelt = new THREE.Mesh(wingGoldBeltGeo, materials.gildedBronze);
    wGoldBelt.position.set(cx, wingTopY + 1.24, cz);
    entablatureGroup.add(wGoldBelt);

    const wAttic = new THREE.Mesh(wingAtticGeo, materials.marbleVeinedDark);
    wAttic.position.set(cx, wingTopY + 1.58, cz);
    entablatureGroup.add(wAttic);

    for (const dx of [-wingEntW * 0.46, wingEntW * 0.46]) {
      for (const dz of [-wingEntD * 0.46, wingEntD * 0.46]) {
        const fin = new THREE.Mesh(wingFinialGeo, materials.gildedBronze);
        fin.position.set(cx + dx, wingTopY + 2.25, cz + dz);
        entablatureGroup.add(fin);
      }
    }
  }

  const rearEntGeo = registerGeometry(new THREE.BoxGeometry(10.6, 0.95, 3.6));
  const rearEnt = new THREE.Mesh(rearEntGeo, materials.marblePrimary);
  rearEnt.position.set(0, wingTopY + 0.475, -8.5);
  entablatureGroup.add(rearEnt);

  const rotCorniceGeo = registerGeometry(
    new THREE.CylinderGeometry(outerR + 0.58, outerR + 0.16, 0.68, 44),
  );
  const rotCornice = new THREE.Mesh(rotCorniceGeo, materials.marbleTrim);
  rotCornice.position.y = podiumH + wallH + 0.26;
  entablatureGroup.add(rotCornice);

  // ============================================================================
  // LAYER 5: THOLOBATE DRUM WITH 16 COLONNETTES & RECESSED GLOWING WINDOWS
  // ============================================================================
  const drumGroup = new THREE.Group();
  root.add(drumGroup);

  const drumBaseY = podiumH + wallH + 0.58;
  const drumR = SANCTUARY_DIMS.drumRadius;
  const drumH = SANCTUARY_DIMS.drumHeight;

  const drumShape = new THREE.Shape();
  drumShape.absarc(0, 0, drumR, 0, Math.PI * 2, false);
  const drumHole = new THREE.Path();
  drumHole.absarc(0, 0, drumR - 0.65, 0, Math.PI * 2, true);
  drumShape.holes.push(drumHole);

  const drumGeo = registerGeometry(
    new THREE.ExtrudeGeometry(drumShape, {
      depth: drumH,
      bevelEnabled: false,
      curveSegments: 40,
    }),
  );
  drumGeo.rotateX(-Math.PI / 2);
  const drumMesh = new THREE.Mesh(drumGeo, materials.marblePrimary);
  drumMesh.position.y = drumBaseY;
  drumGroup.add(drumMesh);
  addDraftingContour(drumMesh, 32);

  const drumFloralSkinGeo = registerGeometry(
    new THREE.CylinderGeometry(drumR + 0.02, drumR + 0.02, drumH - 0.5, 44, 1, true),
  );
  const drumFloralSkin = new THREE.Mesh(drumFloralSkinGeo, materials.marbleFloralWall);
  drumFloralSkin.position.y = drumBaseY + drumH * 0.5;
  drumGroup.add(drumFloralSkin);

  const drumPlinthGeo = registerGeometry(new THREE.CylinderGeometry(drumR + 0.35, drumR + 0.48, 0.42, 40));
  const drumCrownGeo = registerGeometry(new THREE.CylinderGeometry(drumR + 0.54, drumR + 0.24, 0.46, 40));
  const drumFriezeGeo = registerGeometry(new THREE.CylinderGeometry(drumR + 0.18, drumR + 0.18, 0.26, 40));

  const drumPlinth = new THREE.Mesh(drumPlinthGeo, materials.marbleVeinedDark);
  drumPlinth.position.y = drumBaseY + 0.21;
  drumGroup.add(drumPlinth);

  const drumFrieze = new THREE.Mesh(drumFriezeGeo, materials.gildedBronze);
  drumFrieze.position.y = drumBaseY + drumH - 0.38;
  drumGroup.add(drumFrieze);

  const drumCrown = new THREE.Mesh(drumCrownGeo, materials.marbleTrim);
  drumCrown.position.y = drumBaseY + drumH + 0.08;
  drumGroup.add(drumCrown);

  const drumColGeo = registerGeometry(new THREE.CylinderGeometry(0.16, 0.19, drumH - 0.7, 12));
  const drumColCapGeo = registerGeometry(new THREE.BoxGeometry(0.44, 0.18, 0.44));
  const drumWindowCount = 16;

  for (let i = 0; i < drumWindowCount; i++) {
    const a = (i / drumWindowCount) * Math.PI * 2;
    const cx = Math.sin(a) * (drumR + 0.22);
    const cz = Math.cos(a) * (drumR + 0.22);

    const col = new THREE.Mesh(drumColGeo, materials.marbleTrim);
    col.position.set(cx, drumBaseY + drumH * 0.48, cz);
    drumGroup.add(col);

    const cCap = new THREE.Mesh(drumColCapGeo, materials.gildedBronze);
    cCap.position.set(cx, drumBaseY + drumH - 0.36, cz);
    cCap.rotation.y = a;
    drumGroup.add(cCap);

    const winAngle = a + Math.PI / drumWindowCount;
    const win = createArchedWindowAssembly(0.95, 1.75, 0.24, materials, disposables);
    win.position.set(
      Math.sin(winAngle) * (drumR + 0.02),
      drumBaseY + 0.58,
      Math.cos(winAngle) * (drumR + 0.02),
    );
    win.rotation.y = winAngle;
    drumGroup.add(win);
  }

  // ============================================================================
  // LAYER 6: RIBBED WHITE MARBLE DOME WITH METALLIC GOLD FILIGREE
  // ============================================================================
  const domeGroup = new THREE.Group();
  const domeBaseY = drumBaseY + drumH + 0.3;
  domeGroup.position.y = domeBaseY;
  root.add(domeGroup);

  const ribbedDome = createRibbedDomeAssembly(
    SANCTUARY_DIMS.domeRadius,
    SANCTUARY_DIMS.domeHeight,
    materials,
    disposables,
  );
  domeGroup.add(ribbedDome);

  // ============================================================================
  // LAYER 7: CROWNING CUPOLA LANTERN & GILDED SPIRE FINIAL
  // ============================================================================
  const lanternGroup = new THREE.Group();
  const lanternBaseY = domeBaseY + SANCTUARY_DIMS.domeHeight + 0.65;
  lanternGroup.position.y = lanternBaseY;
  root.add(lanternGroup);

  const lantern = createCupolaLantern(materials, disposables);
  lanternGroup.add(lantern);

  // ============================================================================
  // COLOSSAL ANIMATED GARGANTUA BLACK HOLE, VIOLET NEBULA DOME & STARFIELD
  // ============================================================================
  const cosmos = createCosmicBlackHoleAndSky(
    SANCTUARY_DIMS.blackHolePosition,
    SANCTUARY_DIMS.blackHoleEventHorizonRadius,
    isSoftwareGl,
    disposables,
  );
  root.add(cosmos.nebulaDome);
  root.add(cosmos.starfield);
  root.add(cosmos.group);

  // Enable clean shadow casting & receiving across architectural tiers
  enableShadows(plinthGroup, true, true);
  enableShadows(coreWallsGroup, true, true);
  enableShadows(colonnadeGroup, true, true);
  enableShadows(entablatureGroup, true, true);
  enableShadows(drumGroup, true, true);
  enableShadows(domeGroup, true, true);
  enableShadows(lanternGroup, true, true);
  enableShadows(mainTorii, true, true);
  shadowPlane.castShadow = false;
  shadowPlane.receiveShadow = false;

  const setExplodeAmount = (amount: number) => {
    const offsets = computeExplodeOffsets(amount);
    plinthGroup.position.y = offsets.plinth;
    coreWallsGroup.position.y = offsets.coreWalls;
    colonnadeGroup.position.y = offsets.colonnade;
    entablatureGroup.position.y = offsets.entablature;
    drumGroup.position.y = offsets.drum;
    domeGroup.position.y = domeBaseY + offsets.dome;
    lanternGroup.position.y = lanternBaseY + offsets.lantern;
  };

  const setDraftingLinesVisible = (visible: boolean) => {
    draftingEdges.forEach((line) => {
      line.visible = visible;
    });
  };

  const setBlackHoleAtmosphere = (
    intensity: number,
    starOpacity: number,
    skyTopHex: string,
    skyHorizonHex: string,
    sunHex: string,
  ) => {
    cosmos.setAtmosphere(intensity, starOpacity, skyTopHex, skyHorizonHex);
    reflectionPonds.setAtmosphere(intensity, sunHex, skyHorizonHex);
  };

  const update = (time: number, dt: number) => {
    // 1. Animate Gargantua black hole swirling plasma, twinkling stars & nebula drift
    cosmos.setTime(time);

    // 2. Animate vertex-shader breeze sway across sakura blossoms, leaves & wisteria racemes
    materials.setWindTime(time);

    // 3. Animate gently drifting falling sakura petals across the courtyard
    fallingPetals.update(time, dt);

    // 4. Animate water ripples, Fresnel cosmic reflections, and swimming koi fish
    reflectionPonds.update(time);

    // 5. Animate cascading misty waterfalls and bobbing detached floating basalt rock shards
    floatingIsland.update(time);

    // 6. Animate warm flickering granite tōrō stone lantern point lights
    for (let i = 0; i < lanternLights.length; i++) {
      const entry = lanternLights[i];
      const flicker =
        1.0 +
        Math.sin(time * 7.2 + entry.phase) * 0.08 +
        Math.sin(time * 13.7 + entry.phase * 1.6) * 0.05;
      entry.light.intensity = entry.baseIntensity * flicker;
    }

    // 7. Gentle majestic rotation of the interior sanctuary celestial armillary
    armillaryRings.rotation.y = time * 0.18;
  };

  const dispose = () => {
    porticoColAssets.dispose();
    wingColAssets.dispose();
    floatingIsland.dispose();
    reflectionPonds.dispose();
    cosmos.dispose();
    disposables.forEach((g) => g.dispose());
  };

  return {
    root,
    armillaryRings,
    setExplodeAmount,
    setDraftingLinesVisible,
    setBlackHoleAtmosphere,
    update,
    dispose,
  };
}
