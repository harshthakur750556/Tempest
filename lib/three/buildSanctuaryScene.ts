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
  createSculptedCypress,
  createSharedColumnAssets,
  enableShadows,
} from './geometryBuilders';

export interface SanctuaryRig {
  root: THREE.Group;
  armillaryRings: THREE.Group;
  setExplodeAmount: (amount: number) => void;
  setDraftingLinesVisible: (visible: boolean) => void;
  dispose: () => void;
}

/**
 * Assembles the complete Aurelian Archive White Marble Sanctuary into hierarchical
 * architectural layers ready for interactive camera exploration & exploded inspection.
 */
export function buildSanctuaryRig(materials: SanctuaryMaterials): SanctuaryRig {
  const root = new THREE.Group();
  const disposables: THREE.BufferGeometry[] = [];
  const draftingEdges: THREE.LineSegments[] = [];

  const registerGeometry = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  // Helper to attach crisp architectural drafting edge contours to key masses
  const addDraftingContour = (mesh: THREE.Mesh, thresholdAngle = 24) => {
    const edgeGeo = registerGeometry(new THREE.EdgesGeometry(mesh.geometry, thresholdAngle));
    const lines = new THREE.LineSegments(edgeGeo, materials.draftingLine);
    lines.visible = false;
    mesh.add(lines);
    draftingEdges.push(lines);
  };

  const podiumH = SANCTUARY_DIMS.stylobateHeight;

  // ============================================================================
  // LAYER 0: EXPANSIVE LANDSCAPED GROUNDS, COURTYARD PLAZA & REFLECTING POOLS
  // ============================================================================
  const landscapeGroup = new THREE.Group();
  root.add(landscapeGroup);

  // Far Mediterranean travertine-limestone terraced ground plane (blends into fog, never a void box)
  const groundGeo = registerGeometry(new THREE.CircleGeometry(150, 48));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, materials.terraceHill);
  groundMesh.position.y = -0.18;
  groundMesh.receiveShadow = true;
  landscapeGroup.add(groundMesh);

  // Sculpted distant low hillside terrace rings framing the horizon naturally
  const hillConfigs = [
    { x: -46, z: -42, rx: 32, ry: 5.5, rz: 24 },
    { x: 48, z: -46, rx: 36, ry: 6.4, rz: 26 },
    { x: 0, z: -58, rx: 44, ry: 4.8, rz: 20 },
    { x: -58, z: 8, rx: 24, ry: 3.6, rz: 30 },
    { x: 58, z: 10, rx: 24, ry: 3.8, rz: 30 },
  ];
  const hillGeo = registerGeometry(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5));
  hillConfigs.forEach((hc) => {
    const hill = new THREE.Mesh(hillGeo, materials.terraceHill);
    hill.position.set(hc.x, -0.22, hc.z);
    hill.scale.set(hc.rx, hc.ry, hc.rz);
    hill.receiveShadow = true;
    landscapeGroup.add(hill);
  });

  // Main honed travertine ashlar sanctuary courtyard plaza (offset cleanly above ground)
  const plazaGeo = registerGeometry(new THREE.CylinderGeometry(35, 36.4, 0.24, 48));
  const plaza = new THREE.Mesh(plazaGeo, materials.travertine);
  plaza.position.y = -0.06;
  plaza.receiveShadow = true;
  landscapeGroup.add(plaza);

  // Outer carved marble plaza curb ring
  const curbGeo = registerGeometry(new THREE.TorusGeometry(35.1, 0.22, 8, 64));
  curbGeo.rotateX(Math.PI / 2);
  const curb = new THREE.Mesh(curbGeo, materials.marblePrimary);
  curb.position.y = 0.08;
  landscapeGroup.add(curb);

  // Ceremonial axial stone walkway leading to the front steps
  const walkGeo = registerGeometry(new THREE.BoxGeometry(7.2, 0.08, 19.5));
  const walk = new THREE.Mesh(walkGeo, materials.marblePrimary);
  walk.position.set(0, 0.08, 20.5);
  walk.receiveShadow = true;
  landscapeGroup.add(walk);

  // Soft contact shadow grounding beneath the entire sanctuary stylobate
  const shadowPlaneGeo = registerGeometry(new THREE.PlaneGeometry(39, 34));
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, materials.contactShadow);
  shadowPlane.position.set(0, 0.075, 0.5);
  landscapeGroup.add(shadowPlane);

  // Twin Symmetrical Marble-Rimmed Reflecting Pools flanking the ceremonial approach
  const poolW = 7.4;
  const poolL = 13.5;
  const poolBasinGeo = registerGeometry(new THREE.BoxGeometry(poolW, 0.14, poolL));
  const poolWaterGeo = registerGeometry(new THREE.PlaneGeometry(poolW - 0.55, poolL - 0.55));
  poolWaterGeo.rotateX(-Math.PI / 2);
  const curbLongGeo = registerGeometry(new THREE.BoxGeometry(0.36, 0.34, poolL + 0.36));
  const curbShortGeo = registerGeometry(new THREE.BoxGeometry(poolW + 0.36, 0.34, 0.36));

  for (const side of [-1, 1]) {
    const poolGroup = new THREE.Group();
    poolGroup.position.set(side * 8.6, 0.06, 20.2);

    const basin = new THREE.Mesh(poolBasinGeo, materials.marbleVeinedDark);
    basin.position.y = 0.07;
    poolGroup.add(basin);

    const waterPlane = new THREE.Mesh(poolWaterGeo, materials.water);
    waterPlane.position.y = 0.24;
    poolGroup.add(waterPlane);

    // Beveled marble coping walls enclosing each pool
    const leftCurb = new THREE.Mesh(curbLongGeo, materials.marbleTrim);
    leftCurb.position.set(-poolW * 0.5, 0.17, 0);
    const rightCurb = new THREE.Mesh(curbLongGeo, materials.marbleTrim);
    rightCurb.position.set(poolW * 0.5, 0.17, 0);
    const frontCurb = new THREE.Mesh(curbShortGeo, materials.marbleTrim);
    frontCurb.position.set(0, 0.17, poolL * 0.5);
    const backCurb = new THREE.Mesh(curbShortGeo, materials.marbleTrim);
    backCurb.position.set(0, 0.17, -poolL * 0.5);
    poolGroup.add(leftCurb, rightCurb, frontCurb, backCurb);

    addDraftingContour(leftCurb, 30);
    addDraftingContour(rightCurb, 30);

    landscapeGroup.add(poolGroup);
  }

  // Sculpted Mediterranean Cypress Avenue framing the sanctuary architecture
  const cypressCoords: Array<{ x: number; z: number; scale: number }> = [
    { x: -16.2, z: 14.5, scale: 1.05 },
    { x: 16.2, z: 14.5, scale: 1.05 },
    { x: -16.2, z: 22.8, scale: 0.94 },
    { x: 16.2, z: 22.8, scale: 0.94 },
    { x: -20.5, z: 1.5, scale: 1.12 },
    { x: 20.5, z: 1.5, scale: 1.12 },
    { x: -19.2, z: -11.5, scale: 1.02 },
    { x: 19.2, z: -11.5, scale: 1.02 },
    { x: -11.5, z: -17.5, scale: 1.18 },
    { x: 11.5, z: -17.5, scale: 1.18 },
  ];
  cypressCoords.forEach((c) => {
    const tree = createSculptedCypress(c.scale, materials, disposables);
    tree.position.set(c.x, 0.06, c.z);
    landscapeGroup.add(tree);
  });

  // Low perimeter marble garden benches along the reflecting court
  const benchTopGeo = registerGeometry(new THREE.BoxGeometry(2.6, 0.16, 0.72));
  const benchLegGeo = registerGeometry(new THREE.BoxGeometry(0.24, 0.48, 0.62));
  for (const side of [-1, 1]) {
    for (const zPos of [16.5, 23.8]) {
      const bench = new THREE.Group();
      bench.position.set(side * 13.8, 0.06, zPos);
      bench.rotation.y = side * (Math.PI / 2);

      const seat = new THREE.Mesh(benchTopGeo, materials.marbleTrim);
      seat.position.y = 0.54;
      const legL = new THREE.Mesh(benchLegGeo, materials.marblePrimary);
      legL.position.set(-0.95, 0.24, 0);
      const legR = new THREE.Mesh(benchLegGeo, materials.marblePrimary);
      legR.position.set(0.95, 0.24, 0);
      bench.add(seat, legL, legR);
      landscapeGroup.add(bench);
    }
  }

  // ============================================================================
  // LAYER 1: MONUMENTAL STEPPED STYLOBATE, GRAND STAIRS & BRAZIERS
  // ============================================================================
  const plinthGroup = new THREE.Group();
  root.add(plinthGroup);

  // 3-tier crepidoma base platform supporting the entire sanctuary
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

  // Grand ceremonial front steps (6 wide marble risers ascending to the portico deck)
  const stepW = 14.2;
  const stepCount = SANCTUARY_DIMS.stepCount;
  const stepH = podiumH / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const depth = 3.2 - i * 0.45;
    const sGeo = registerGeometry(new THREE.BoxGeometry(stepW, stepH, depth));
    const step = new THREE.Mesh(sGeo, i % 2 === 0 ? materials.marbleTrim : materials.marblePrimary);
    step.position.set(0, stepH * (i + 0.5), 11.7 + depth * 0.5);
    plinthGroup.add(step);
  }

  // Flanking stair cheek walls (parotids) crowned with bronze sanctuary braziers
  const cheekGeo = registerGeometry(new THREE.BoxGeometry(1.45, podiumH + 0.24, 3.6));
  const cheekCapGeo = registerGeometry(new THREE.BoxGeometry(1.68, 0.16, 3.82));
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(cheekGeo, materials.marblePrimary);
    cheek.position.set(side * (stepW * 0.5 + 0.72), (podiumH + 0.24) * 0.5, 13.3);
    plinthGroup.add(cheek);
    addDraftingContour(cheek, 30);

    const cap = new THREE.Mesh(cheekCapGeo, materials.marbleTrim);
    cap.position.set(side * (stepW * 0.5 + 0.72), podiumH + 0.32, 13.3);
    plinthGroup.add(cap);

    const brazier = createBrazierPedestal(materials, disposables);
    brazier.position.set(side * (stepW * 0.5 + 0.72), podiumH + 0.4, 14.2);
    plinthGroup.add(brazier);
  }

  // Twin entrance forecourt braziers flanking the reflecting pools
  for (const side of [-1, 1]) {
    const foreBrazier = createBrazierPedestal(materials, disposables);
    foreBrazier.scale.setScalar(0.88);
    foreBrazier.position.set(side * 4.2, 0.08, 27.6);
    landscapeGroup.add(foreBrazier);
  }

  // ============================================================================
  // LAYER 2: MAIN SANCTUARY ROTUNDA WALLS, ARCHIVE WINGS & INTERIOR CORE
  // ============================================================================
  const coreWallsGroup = new THREE.Group();
  root.add(coreWallsGroup);

  const wallH = SANCTUARY_DIMS.rotundaWallHeight;
  const rotR = SANCTUARY_DIMS.rotundaRadius;

  // Interior Archive Core (medallion floor, two-tier walnut bookshelves, central armillary)
  const { group: interiorCore, armillaryRings } = createInteriorArchiveCore(
    podiumH,
    rotR,
    materials,
    disposables,
  );
  coreWallsGroup.add(interiorCore);

  // Curved Outer Rotunda Sanctuary Shell (open arc on front where the monumental portal sits)
  // Built as thick sculpted marble drum arc so interior is genuinely hollow and visible!
  const rotundaArcShape = new THREE.Shape();
  const outerR = rotR + 0.55;
  const innerR = rotR - 0.55;
  // Gap in front (+Z is angle = PI/2 in XY->XZ mapping)
  const gapHalf = 0.26; // radians leaving ~3.6m clear doorway opening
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
  // Rotate so extrusion goes straight up (+Y) and gap faces +Z
  rotundaWallGeo.rotateX(-Math.PI / 2);
  rotundaWallGeo.rotateY(Math.PI);
  const rotundaWallMesh = new THREE.Mesh(rotundaWallGeo, materials.marblePrimary);
  rotundaWallMesh.position.y = podiumH;
  coreWallsGroup.add(rotundaWallMesh);
  addDraftingContour(rotundaWallMesh, 32);

  // Molded marble plinth base skirt and stringcourse band wrapping the rotunda
  const baseBandGeo = registerGeometry(new THREE.CylinderGeometry(outerR + 0.22, outerR + 0.34, 0.72, 40));
  const midBandGeo = registerGeometry(new THREE.CylinderGeometry(outerR + 0.16, outerR + 0.16, 0.32, 40));
  const baseBand = new THREE.Mesh(baseBandGeo, materials.marbleVeinedDark);
  baseBand.position.y = podiumH + 0.36;
  coreWallsGroup.add(baseBand);

  const midBand = new THREE.Mesh(midBandGeo, materials.marbleTrim);
  midBand.position.y = podiumH + wallH * 0.54;
  coreWallsGroup.add(midBand);

  // Front Pronaos Vestibule Wall Framing the Monumental Bronze Sanctuary Doors
  const vestibuleLeftGeo = registerGeometry(new THREE.BoxGeometry(2.55, wallH, 1.35));
  const vestibuleLintelGeo = registerGeometry(new THREE.BoxGeometry(8.8, 1.85, 1.35));
  for (const side of [-1, 1]) {
    const pier = new THREE.Mesh(vestibuleLeftGeo, materials.marblePrimary);
    pier.position.set(side * 3.12, podiumH + wallH * 0.5, 6.4);
    coreWallsGroup.add(pier);
    addDraftingContour(pier, 28);
  }
  const vestibuleLintel = new THREE.Mesh(vestibuleLintelGeo, materials.marblePrimary);
  vestibuleLintel.position.set(0, podiumH + wallH - 0.92, 6.4);
  coreWallsGroup.add(vestibuleLintel);

  // Monumental Bronze Sanctuary Portal seated cleanly between the pronaos piers
  const bronzeDoors = createBronzeSanctuaryDoors(materials, disposables);
  bronzeDoors.position.set(0, podiumH, 6.95);
  coreWallsGroup.add(bronzeDoors);

  // Engaged Pilasters & Tall Arched Clerestory Windows around the Rotunda Exterior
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
    const win = createArchedWindowAssembly(1.55, 3.6, 0.32, materials, disposables);
    const wx = Math.sin(a) * (outerR + 0.04);
    const wz = Math.cos(a) * (outerR + 0.04);
    win.position.set(wx, podiumH + 2.35, wz);
    win.rotation.y = a;
    coreWallsGroup.add(win);
  });

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    // Skip front doorway sector
    if (Math.cos(a) > 0.85) continue;
    const px = Math.sin(a) * (outerR + 0.08);
    const pz = Math.cos(a) * (outerR + 0.08);

    const pil = new THREE.Mesh(pilasterGeo, materials.marbleTrim);
    pil.position.set(px, podiumH + wallH * 0.5, pz);
    pil.rotation.y = a;
    coreWallsGroup.add(pil);

    const pCap = new THREE.Mesh(pilasterCapGeo, materials.marbleTrim);
    pCap.position.set(px, podiumH + wallH - 0.35, pz);
    pCap.rotation.y = a;
    coreWallsGroup.add(pCap);
  }

  // Symmetrical East & West Manuscript Archive Wings (rectangular classical pavilions)
  const wingW = 6.4;
  const wingH = SANCTUARY_DIMS.wingColumnHeight + 0.3;
  const wingD = 10.6;
  const wingBodyGeo = registerGeometry(new THREE.BoxGeometry(wingW, wingH, wingD));
  const wingBaseGeo = registerGeometry(new THREE.BoxGeometry(wingW + 0.36, 0.72, wingD + 0.36));
  const wingStringGeo = registerGeometry(new THREE.BoxGeometry(wingW + 0.24, 0.24, wingD + 0.24));

  for (const side of [-1, 1]) {
    const wingCenterX = side * 9.3;
    const wingCenterZ = -0.35;

    const wingBody = new THREE.Mesh(wingBodyGeo, materials.marblePrimary);
    wingBody.position.set(wingCenterX, podiumH + wingH * 0.5, wingCenterZ);
    coreWallsGroup.add(wingBody);
    addDraftingContour(wingBody, 28);

    const wingBase = new THREE.Mesh(wingBaseGeo, materials.marbleVeinedDark);
    wingBase.position.set(wingCenterX, podiumH + 0.36, wingCenterZ);
    coreWallsGroup.add(wingBase);

    const wingString = new THREE.Mesh(wingStringGeo, materials.marbleTrim);
    wingString.position.set(wingCenterX, podiumH + wingH * 0.55, wingCenterZ);
    coreWallsGroup.add(wingString);

    // Front arched archive windows on each wing
    for (const dx of [-1.45, 1.45]) {
      const fWin = createArchedWindowAssembly(1.42, 3.35, 0.28, materials, disposables);
      fWin.position.set(wingCenterX + dx, podiumH + 1.55, wingCenterZ + wingD * 0.5 + 0.04);
      coreWallsGroup.add(fWin);

      // Rear arched windows
      const rWin = createArchedWindowAssembly(1.42, 3.35, 0.28, materials, disposables);
      rWin.position.set(wingCenterX + dx, podiumH + 1.55, wingCenterZ - wingD * 0.5 - 0.04);
      rWin.rotation.y = Math.PI;
      coreWallsGroup.add(rWin);
    }

    // Outer side flank arched windows (3 per wing)
    for (const dz of [-3.1, 0, 3.1]) {
      const sWin = createArchedWindowAssembly(1.42, 3.35, 0.28, materials, disposables);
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
  // LAYER 3: PERISTYLE FLUTED COLONNADE (26 SCULPTED COLUMNS)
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

  // Portico Architrave + Bardiglio Veined Frieze + Projecting Cornice
  const portW = 14.3;
  const portD = 5.4;
  const portCenterZ = 8.6;

  const architraveGeo = registerGeometry(new THREE.BoxGeometry(portW, 0.52, portD));
  const friezeGeo = registerGeometry(new THREE.BoxGeometry(portW - 0.16, 0.62, portD - 0.16));
  const corniceGeo = registerGeometry(new THREE.BoxGeometry(portW + 0.68, 0.34, portD + 0.68));

  const architrave = new THREE.Mesh(architraveGeo, materials.marbleTrim);
  architrave.position.set(0, porticoTopY + 0.26, portCenterZ);
  entablatureGroup.add(architrave);
  addDraftingContour(architrave, 30);

  // Sculpted coffered soffit beams under the portico ceiling
  const cofferFrameGeo = registerGeometry(new THREE.BoxGeometry(1.75, 0.14, 1.55));
  const cofferRosetteGeo = registerGeometry(new THREE.CylinderGeometry(0.18, 0.22, 0.1, 12));
  for (let cx = -4.8; cx <= 4.81; cx += 2.4) {
    for (const cz of [portCenterZ - 1.0, portCenterZ + 1.0]) {
      const coffer = new THREE.Mesh(cofferFrameGeo, materials.marbleVeinedDark);
      coffer.position.set(cx, porticoTopY - 0.02, cz);
      entablatureGroup.add(coffer);

      const rosette = new THREE.Mesh(cofferRosetteGeo, materials.gildedBronze);
      rosette.position.set(cx, porticoTopY - 0.08, cz);
      entablatureGroup.add(rosette);
    }
  }

  const frieze = new THREE.Mesh(friezeGeo, materials.marbleVeinedDark);
  frieze.position.set(0, porticoTopY + 0.52 + 0.31, portCenterZ);
  entablatureGroup.add(frieze);

  const cornice = new THREE.Mesh(corniceGeo, materials.marbleTrim);
  cornice.position.set(0, porticoTopY + 0.52 + 0.62 + 0.17, portCenterZ);
  entablatureGroup.add(cornice);
  addDraftingContour(cornice, 30);

  // Instanced Classical Dentil Molding Blocks under the Portico & Wing Cornices
  const dentilGeo = registerGeometry(new THREE.BoxGeometry(0.16, 0.16, 0.2));
  const dentilPositions: Array<{ x: number; y: number; z: number; ry: number }> = [];

  // Portico front dentils
  for (let x = -6.8; x <= 6.81; x += 0.34) {
    dentilPositions.push({
      x,
      y: porticoTopY + 1.09,
      z: portCenterZ + portD * 0.5 + 0.12,
      ry: 0,
    });
  }
  // Portico side dentils
  for (const side of [-1, 1]) {
    for (let z = portCenterZ - portD * 0.45; z <= portCenterZ + portD * 0.48; z += 0.34) {
      dentilPositions.push({
        x: side * (portW * 0.5 + 0.12),
        y: porticoTopY + 1.09,
        z,
        ry: Math.PI / 2,
      });
    }
  }
  // Wing front dentils
  for (const side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const wx = side * (7.2 + i * 0.38);
      dentilPositions.push({
        x: wx,
        y: wingTopY + 0.94,
        z: 6.72,
        ry: 0,
      });
    }
  }

  const dentilInstanced = new THREE.InstancedMesh(
    dentilGeo,
    materials.marbleTrim,
    dentilPositions.length,
  );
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

  // Grand Triangular Classical Pediment crowning the front portico
  const pediment = createPedimentAssembly(portW + 0.35, 3.15, portD, materials, disposables);
  pediment.position.set(0, porticoTopY + 1.48, portCenterZ);
  entablatureGroup.add(pediment);

  // Flanking East & West Wing Entablatures, Roof Parapets & Corner Balustrade Finials
  const wingEntW = 8.4;
  const wingEntD = 12.8;
  const wingEntGeo = registerGeometry(new THREE.BoxGeometry(wingEntW, 0.95, wingEntD));
  const wingCorniceGeo = registerGeometry(new THREE.BoxGeometry(wingEntW + 0.58, 0.28, wingEntD + 0.58));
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

    const wAttic = new THREE.Mesh(wingAtticGeo, materials.marbleVeinedDark);
    wAttic.position.set(cx, wingTopY + 1.58, cz);
    entablatureGroup.add(wAttic);

    // Sculpted bronze corner finials on each wing parapet
    for (const dx of [-wingEntW * 0.46, wingEntW * 0.46]) {
      for (const dz of [-wingEntD * 0.46, wingEntD * 0.46]) {
        const fin = new THREE.Mesh(wingFinialGeo, materials.gildedBronze);
        fin.position.set(cx + dx, wingTopY + 2.25, cz + dz);
        entablatureGroup.add(fin);
      }
    }
  }

  // Rear Apse Entablature Deck
  const rearEntGeo = registerGeometry(new THREE.BoxGeometry(10.6, 0.95, 3.6));
  const rearEnt = new THREE.Mesh(rearEntGeo, materials.marblePrimary);
  rearEnt.position.set(0, wingTopY + 0.475, -8.5);
  entablatureGroup.add(rearEnt);

  // Rotunda Upper Molded Cornice Ring capping the main cylinder wall
  const rotCorniceGeo = registerGeometry(
    new THREE.CylinderGeometry(outerR + 0.58, outerR + 0.16, 0.68, 44),
  );
  const rotCornice = new THREE.Mesh(rotCorniceGeo, materials.marbleTrim);
  rotCornice.position.y = podiumH + wallH + 0.26;
  entablatureGroup.add(rotCornice);

  // ============================================================================
  // LAYER 5: THOLOBATE DRUM WITH 16 COLONNETTE BUTTRESSES & OCULI WINDOWS
  // ============================================================================
  const drumGroup = new THREE.Group();
  root.add(drumGroup);

  const drumBaseY = podiumH + wallH + 0.58;
  const drumR = SANCTUARY_DIMS.drumRadius;
  const drumH = SANCTUARY_DIMS.drumHeight;

  // Hollow cylindrical drum ring (open inside so exploded view reveals vertical light shaft)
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

  // Drum lower plinth & upper cornice rings
  const drumPlinthGeo = registerGeometry(new THREE.CylinderGeometry(drumR + 0.35, drumR + 0.48, 0.42, 40));
  const drumCrownGeo = registerGeometry(new THREE.CylinderGeometry(drumR + 0.52, drumR + 0.24, 0.46, 40));
  const drumFriezeGeo = registerGeometry(new THREE.CylinderGeometry(drumR + 0.14, drumR + 0.14, 0.36, 40));

  const drumPlinth = new THREE.Mesh(drumPlinthGeo, materials.marbleTrim);
  drumPlinth.position.y = drumBaseY + 0.21;
  drumGroup.add(drumPlinth);

  const drumFrieze = new THREE.Mesh(drumFriezeGeo, materials.marbleVeinedDark);
  drumFrieze.position.y = drumBaseY + drumH - 0.42;
  drumGroup.add(drumFrieze);

  const drumCrown = new THREE.Mesh(drumCrownGeo, materials.marbleTrim);
  drumCrown.position.y = drumBaseY + drumH + 0.08;
  drumGroup.add(drumCrown);

  // 16 Engaged Drum Colonnettes + Alternating Luminous Arched Clerestory Windows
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

    const cCap = new THREE.Mesh(drumColCapGeo, materials.marbleTrim);
    cCap.position.set(cx, drumBaseY + drumH - 0.36, cz);
    cCap.rotation.y = a;
    drumGroup.add(cCap);

    // Place a warm luminous arched window centered between each pair of drum colonnettes
    const winAngle = a + Math.PI / drumWindowCount;
    const win = createArchedWindowAssembly(0.95, 1.75, 0.22, materials, disposables);
    win.position.set(
      Math.sin(winAngle) * (drumR + 0.02),
      drumBaseY + 0.58,
      Math.cos(winAngle) * (drumR + 0.02),
    );
    win.rotation.y = winAngle;
    drumGroup.add(win);
  }

  // ============================================================================
  // LAYER 6: RIBBED WHITE MARBLE DOME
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
  // LAYER 7: CROWNING CUPOLA LANTERN & GILDED SPIRE
  // ============================================================================
  const lanternGroup = new THREE.Group();
  const lanternBaseY = domeBaseY + SANCTUARY_DIMS.domeHeight + 0.65;
  lanternGroup.position.y = lanternBaseY;
  root.add(lanternGroup);

  const lantern = createCupolaLantern(materials, disposables);
  lanternGroup.add(lantern);

  // Enable clean shadow casting & receiving across architectural tiers
  enableShadows(plinthGroup, true, true);
  enableShadows(coreWallsGroup, true, true);
  enableShadows(colonnadeGroup, true, true);
  enableShadows(entablatureGroup, true, true);
  enableShadows(drumGroup, true, true);
  enableShadows(domeGroup, true, true);
  enableShadows(lanternGroup, true, true);
  enableShadows(landscapeGroup, true, true);
  // Ground & water shouldn't cast shadows onto themselves
  groundMesh.castShadow = false;
  plaza.castShadow = false;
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

  const dispose = () => {
    porticoColAssets.dispose();
    wingColAssets.dispose();
    disposables.forEach((g) => g.dispose());
  };

  return {
    root,
    armillaryRings,
    setExplodeAmount,
    setDraftingLinesVisible,
    dispose,
  };
}
