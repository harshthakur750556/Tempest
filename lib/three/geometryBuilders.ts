import * as THREE from 'three';
import type { SanctuaryMaterials } from './materials';

/**
 * Helper to apply castShadow / receiveShadow recursively to meshes in a group.
 */
export function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Generates a custom fluted classical column shaft with genuine concave fluting
 * and subtle Greek entasis (slight convex swelling at ~1/3 height, tapering to top).
 */
export function createFlutedShaftGeometry(
  radiusBottom: number,
  radiusTop: number,
  height: number,
  fluteCount = 16,
  radialSamplesPerFlute = 3,
  heightSegments = 10,
): THREE.BufferGeometry {
  const radialSegments = fluteCount * radialSamplesPerFlute;
  const geo = new THREE.CylinderGeometry(
    radiusTop,
    radiusBottom,
    height,
    radialSegments,
    heightSegments,
    false,
  );

  const pos = geo.attributes.position;
  const halfH = height / 2;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;

    // Normalized height t in [0, 1]
    const t = (y + halfH) / height;

    // Gentle classical entasis swelling
    const entasis = 1 + Math.sin(t * Math.PI) * 0.032;

    // Taper flutes smoothly out right at the bottom & top apophyge collars
    const endFade = Math.min(1, Math.min(t * 14, (1 - t) * 14));
    const angle = Math.atan2(z, x);
    // Concave channel profile with crisp arris ridges between flutes
    const fluteWave = Math.abs(Math.sin(angle * fluteCount * 0.5));
    const fluteCarve = (1 - fluteWave) * 0.085 * endFade;

    const scale = entasis * (1 - fluteCarve);
    pos.setX(i, x * scale);
    pos.setZ(i, z * scale);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Classical Attic column base profile via LatheGeometry (torus - scotia - torus).
 */
export function createAtticBaseGeometry(radius: number, baseHeight: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(radius * 1.38, 0),
    new THREE.Vector2(radius * 1.38, baseHeight * 0.24),
    new THREE.Vector2(radius * 1.24, baseHeight * 0.34),
    new THREE.Vector2(radius * 1.12, baseHeight * 0.5),
    new THREE.Vector2(radius * 1.22, baseHeight * 0.68),
    new THREE.Vector2(radius * 1.18, baseHeight * 0.84),
    new THREE.Vector2(radius * 1.03, baseHeight),
    new THREE.Vector2(0.01, baseHeight),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Classical carved capital profile (astragal collar -> fluted bell -> echinus flare).
 */
export function createCapitalBellGeometry(topRadius: number, capHeight: number): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(topRadius * 1.06, 0),
    new THREE.Vector2(topRadius * 1.12, capHeight * 0.12),
    new THREE.Vector2(topRadius * 1.02, capHeight * 0.22),
    new THREE.Vector2(topRadius * 1.14, capHeight * 0.56),
    new THREE.Vector2(topRadius * 1.36, capHeight * 0.84),
    new THREE.Vector2(topRadius * 1.44, capHeight),
    new THREE.Vector2(0.01, capHeight),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

export interface SharedColumnAssets {
  shaftGeo: THREE.BufferGeometry;
  baseGeo: THREE.LatheGeometry;
  capBellGeo: THREE.LatheGeometry;
  acanthusLeafGeo: THREE.BufferGeometry;
  voluteGeo: THREE.TorusGeometry;
  plinthGeo: THREE.BoxGeometry;
  abacusGeo: THREE.BoxGeometry;
  abacusCrownGeo: THREE.BoxGeometry;
  collarRingGeo: THREE.TorusGeometry;
  dispose: () => void;
}

export function createSharedColumnAssets(
  radius: number,
  totalHeight: number,
): SharedColumnAssets {
  const plinthH = totalHeight * 0.055;
  const baseH = totalHeight * 0.065;
  const capBellH = totalHeight * 0.095;
  const abacusH = totalHeight * 0.038;
  const shaftH = totalHeight - plinthH - baseH - capBellH - abacusH;

  const topRadius = radius * 0.86;

  const plinthGeo = new THREE.BoxGeometry(radius * 2.95, plinthH, radius * 2.95);
  const baseGeo = createAtticBaseGeometry(radius, baseH);
  // Deeper 20-flute classical Corinthian shaft
  const shaftGeo = createFlutedShaftGeometry(radius, topRadius, shaftH, 20, 3, 8);
  const capBellGeo = createCapitalBellGeometry(topRadius, capBellH);
  // Sculpted rounded outward-curling Corinthian acanthus leaf petal
  const acanthusLeafGeo = new THREE.SphereGeometry(topRadius * 0.2, 8, 6);
  acanthusLeafGeo.scale(0.85, 1.45, 0.34);
  acanthusLeafGeo.translate(0, capBellH * 0.24, 0);
  // Carved Corinthian corner volute spiral scroll
  const voluteGeo = new THREE.TorusGeometry(topRadius * 0.22, topRadius * 0.065, 8, 16, Math.PI * 1.55);
  const abacusGeo = new THREE.BoxGeometry(topRadius * 3.05, abacusH * 0.65, topRadius * 3.05);
  const abacusCrownGeo = new THREE.BoxGeometry(topRadius * 3.26, abacusH * 0.35, topRadius * 3.26);
  const collarRingGeo = new THREE.TorusGeometry(topRadius * 1.04, topRadius * 0.065, 8, 24);
  collarRingGeo.rotateX(Math.PI / 2);

  return {
    shaftGeo,
    baseGeo,
    capBellGeo,
    acanthusLeafGeo,
    voluteGeo,
    plinthGeo,
    abacusGeo,
    abacusCrownGeo,
    collarRingGeo,
    dispose: () => {
      shaftGeo.dispose();
      baseGeo.dispose();
      capBellGeo.dispose();
      acanthusLeafGeo.dispose();
      voluteGeo.dispose();
      plinthGeo.dispose();
      abacusGeo.dispose();
      abacusCrownGeo.dispose();
      collarRingGeo.dispose();
    },
  };
}

/**
 * Instantiates an ornate Corinthian fluted marble column with carved acanthus leaf crown,
 * gilded corner volutes, and metallic gold astragal collars, pivoted at bottom-center (y = 0).
 */
export function buildColumnInstance(
  assets: SharedColumnAssets,
  totalHeight: number,
  materials: SanctuaryMaterials,
): THREE.Group {
  const group = new THREE.Group();
  const plinthH = totalHeight * 0.055;
  const baseH = totalHeight * 0.065;
  const capBellH = totalHeight * 0.095;
  const abacusH = totalHeight * 0.038;
  const shaftH = totalHeight - plinthH - baseH - capBellH - abacusH;
  const capStartY = plinthH + baseH + shaftH;

  const plinth = new THREE.Mesh(assets.plinthGeo, materials.marbleVeinedDark);
  plinth.position.y = plinthH / 2;
  group.add(plinth);

  const base = new THREE.Mesh(assets.baseGeo, materials.marbleTrim);
  base.position.y = plinthH;
  group.add(base);

  // Lower metallic gold astragal ring above Attic base
  const lowerGoldRing = new THREE.Mesh(assets.collarRingGeo, materials.gildedBronze);
  lowerGoldRing.scale.setScalar(1.16);
  lowerGoldRing.position.y = plinthH + baseH + 0.04;
  group.add(lowerGoldRing);

  // Fluted Corinthian marble shaft engraved with ascending golden filigree vines
  const shaft = new THREE.Mesh(assets.shaftGeo, materials.marbleFloralPillar);
  shaft.position.y = plinthH + baseH + shaftH / 2;
  group.add(shaft);

  // Gilded astragal necking ring at base of Corinthian capital
  const collar = new THREE.Mesh(assets.collarRingGeo, materials.gildedBronze);
  collar.position.y = capStartY + 0.03;
  group.add(collar);

  const capBell = new THREE.Mesh(assets.capBellGeo, materials.marblePrimary);
  capBell.position.y = capStartY;
  group.add(capBell);

  // Two staggered rings of carved Corinthian acanthus leaves (gilded upper ring, marble lower ring)
  const leafRadius = assets.collarRingGeo.parameters.radius;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lowLeaf = new THREE.Mesh(assets.acanthusLeafGeo, materials.marbleTrim);
    lowLeaf.position.set(Math.cos(a) * leafRadius * 1.05, capStartY + capBellH * 0.08, Math.sin(a) * leafRadius * 1.05);
    lowLeaf.rotation.set(0, -a + Math.PI / 2, 0);
    lowLeaf.rotateX(0.24);
    group.add(lowLeaf);

    const hiA = a + Math.PI / 8;
    const hiLeaf = new THREE.Mesh(assets.acanthusLeafGeo, materials.gildedBronze);
    hiLeaf.position.set(Math.cos(hiA) * leafRadius * 1.16, capStartY + capBellH * 0.36, Math.sin(hiA) * leafRadius * 1.16);
    hiLeaf.rotation.set(0, -hiA + Math.PI / 2, 0);
    hiLeaf.rotateX(0.32);
    hiLeaf.scale.setScalar(0.88);
    group.add(hiLeaf);
  }

  // 4 Metallic gold Corinthian corner volutes curling beneath the abacus corners
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const vol = new THREE.Mesh(assets.voluteGeo, materials.gildedBronze);
    vol.position.set(Math.cos(a) * leafRadius * 1.38, capStartY + capBellH * 0.84, Math.sin(a) * leafRadius * 1.38);
    vol.rotation.y = -a + Math.PI / 2;
    group.add(vol);
  }

  const abacus = new THREE.Mesh(assets.abacusGeo, materials.marblePrimary);
  abacus.position.y = capStartY + capBellH + abacusH * 0.325;
  group.add(abacus);

  const abacusCrown = new THREE.Mesh(assets.abacusCrownGeo, materials.gildedBronze);
  abacusCrown.position.y = capStartY + capBellH + abacusH * 0.825;
  group.add(abacusCrown);

  return group;
}

/**
 * Creates a recessed classical arched window with beveled marble surround,
 * bronze mullion tracery, marble sill, keystone, and warm luminous alabaster glass.
 */
export function createArchedWindowAssembly(
  width: number,
  height: number,
  depth: number,
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();
  const radius = width * 0.5;
  const rectH = Math.max(0.4, height - radius);
  const frameThick = Math.min(0.18, width * 0.14);

  // Outer arched marble frame with inner cutout
  const outerShape = new THREE.Shape();
  const ow = width * 0.5 + frameThick;
  outerShape.moveTo(-ow, 0);
  outerShape.lineTo(ow, 0);
  outerShape.lineTo(ow, rectH);
  outerShape.absarc(0, rectH, radius + frameThick, 0, Math.PI, false);
  outerShape.lineTo(-ow, 0);

  const innerHole = new THREE.Path();
  const iw = width * 0.5;
  innerHole.moveTo(-iw, 0.04);
  innerHole.lineTo(iw, 0.04);
  innerHole.lineTo(iw, rectH);
  innerHole.absarc(0, rectH, radius, 0, Math.PI, false);
  innerHole.lineTo(-iw, 0.04);
  outerShape.holes.push(innerHole);

  const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 16,
  });
  frameGeo.translate(0, 0, -depth * 0.5);
  disposables.push(frameGeo);

  const frameMesh = new THREE.Mesh(frameGeo, materials.marbleTrim);
  group.add(frameMesh);

  // Deep sculpted shadow jamb casing inside the marble arch for crisp AO architectural relief
  const recessShape = new THREE.Shape();
  recessShape.moveTo(-iw, 0.04);
  recessShape.lineTo(iw, 0.04);
  recessShape.lineTo(iw, rectH);
  recessShape.absarc(0, rectH, radius, 0, Math.PI, false);
  recessShape.lineTo(-iw, 0.04);

  const recessInner = new THREE.Path();
  const rw = Math.max(0.1, iw - 0.07);
  recessInner.moveTo(-rw, 0.08);
  recessInner.lineTo(rw, 0.08);
  recessInner.lineTo(rw, rectH);
  recessInner.absarc(0, rectH, Math.max(0.1, radius - 0.07), 0, Math.PI, false);
  recessInner.lineTo(-rw, 0.08);
  recessShape.holes.push(recessInner);

  const recessGeo = new THREE.ExtrudeGeometry(recessShape, {
    depth: depth * 0.78,
    bevelEnabled: false,
    curveSegments: 16,
  });
  recessGeo.translate(0, 0, -depth * 0.44);
  disposables.push(recessGeo);
  group.add(new THREE.Mesh(recessGeo, materials.marbleShadowRecess));

  // Warm amber glowing recessed interior glass pane
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-iw, 0.04);
  glassShape.lineTo(iw, 0.04);
  glassShape.lineTo(iw, rectH);
  glassShape.absarc(0, rectH, radius, 0, Math.PI, false);
  glassShape.lineTo(-iw, 0.04);

  const glassGeo = new THREE.ShapeGeometry(glassShape, 16);
  disposables.push(glassGeo);
  const glassMesh = new THREE.Mesh(glassGeo, materials.windowGlow);
  glassMesh.position.z = -depth * 0.28;
  group.add(glassMesh);

  // Projecting dark-veined marble sill with gilded trim underline
  const sillGeo = new THREE.BoxGeometry(width + frameThick * 2.8, 0.14, depth + 0.2);
  disposables.push(sillGeo);
  const sill = new THREE.Mesh(sillGeo, materials.marbleVeinedDark);
  sill.position.set(0, -0.05, 0.06);
  group.add(sill);

  // Carved gilded crown keystone
  const keyGeo = new THREE.BoxGeometry(frameThick * 1.45, frameThick * 1.75, depth + 0.14);
  disposables.push(keyGeo);
  const keystone = new THREE.Mesh(keyGeo, materials.gildedBronze);
  keystone.position.set(0, rectH + radius + frameThick * 0.45, 0.05);
  group.add(keystone);

  // Bronze transom & mullion tracery
  const barThickness = 0.045;
  const vMullionGeo = new THREE.BoxGeometry(barThickness, rectH + radius * 0.92, barThickness);
  const hTransomGeo = new THREE.BoxGeometry(width, barThickness, barThickness);
  const hMidGeo = new THREE.BoxGeometry(width, barThickness * 0.85, barThickness);
  disposables.push(vMullionGeo, hTransomGeo, hMidGeo);

  const vMullion = new THREE.Mesh(vMullionGeo, materials.bronze);
  vMullion.position.set(0, (rectH + radius * 0.92) * 0.5 + 0.04, -depth * 0.05);
  group.add(vMullion);

  const hTransom = new THREE.Mesh(hTransomGeo, materials.bronze);
  hTransom.position.set(0, rectH, -depth * 0.05);
  group.add(hTransom);

  const hMid = new THREE.Mesh(hMidGeo, materials.bronze);
  hMid.position.set(0, rectH * 0.5, -depth * 0.05);
  group.add(hMid);

  return group;
}

/**
 * Builds the classical triangular portico pediment with beveled raking cornices,
 * recessed tympanum, sculpted gilded solar-archive relief medallion, and acroteria.
 */
export function createPedimentAssembly(
  width: number,
  peakHeight: number,
  depth: number,
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();
  const halfW = width * 0.5;

  // Recessed triangular tympanum backing
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-halfW + 0.45, 0);
  tympShape.lineTo(halfW - 0.45, 0);
  tympShape.lineTo(0, peakHeight - 0.35);
  tympShape.closePath();

  const tympGeo = new THREE.ExtrudeGeometry(tympShape, {
    depth: depth - 0.5,
    bevelEnabled: false,
  });
  tympGeo.translate(0, 0, -(depth - 0.5) * 0.5);
  disposables.push(tympGeo);
  const tympMesh = new THREE.Mesh(tympGeo, materials.marbleFloralWall);
  group.add(tympMesh);

  // Outer stepped gable roof prism behind the front tympanum
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-halfW - 0.25, 0);
  roofShape.lineTo(halfW + 0.25, 0);
  roofShape.lineTo(0, peakHeight + 0.1);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -depth * 0.5 - 0.32);
  disposables.push(roofGeo);
  const roofMesh = new THREE.Mesh(roofGeo, materials.marblePrimary);
  group.add(roofMesh);

  // Projecting horizontal base cornice (geison)
  const baseCorniceGeo = new THREE.BoxGeometry(width + 0.9, 0.26, depth + 0.55);
  disposables.push(baseCorniceGeo);
  const baseCornice = new THREE.Mesh(baseCorniceGeo, materials.marbleTrim);
  baseCornice.position.set(0, 0.08, 0.06);
  group.add(baseCornice);

  // Left and Right beveled raking cornices with metallic gold filigree edge & dark AO soffit
  const slopeLen = Math.hypot(halfW + 0.55, peakHeight + 0.28);
  const slopeAngle = Math.atan2(peakHeight + 0.28, halfW + 0.55);
  const rakingGeo = new THREE.BoxGeometry(slopeLen, 0.3, depth + 0.68);
  const rakeGoldGeo = new THREE.BoxGeometry(slopeLen + 0.06, 0.08, depth + 0.74);
  const rakeShadowGeo = new THREE.BoxGeometry(slopeLen - 0.15, 0.1, depth + 0.45);
  disposables.push(rakingGeo, rakeGoldGeo, rakeShadowGeo);

  const leftRake = new THREE.Mesh(rakingGeo, materials.marbleTrim);
  leftRake.position.set(-(halfW + 0.25) * 0.5, (peakHeight + 0.12) * 0.5 + 0.08, 0.06);
  leftRake.rotation.z = slopeAngle;
  group.add(leftRake);

  const leftGold = new THREE.Mesh(rakeGoldGeo, materials.gildedBronze);
  leftGold.position.set(-(halfW + 0.25) * 0.5, (peakHeight + 0.12) * 0.5 + 0.24, 0.06);
  leftGold.rotation.z = slopeAngle;
  group.add(leftGold);

  const leftShadow = new THREE.Mesh(rakeShadowGeo, materials.marbleShadowRecess);
  leftShadow.position.set(-(halfW + 0.25) * 0.5, (peakHeight + 0.12) * 0.5 - 0.09, 0.06);
  leftShadow.rotation.z = slopeAngle;
  group.add(leftShadow);

  const rightRake = new THREE.Mesh(rakingGeo, materials.marbleTrim);
  rightRake.position.set((halfW + 0.25) * 0.5, (peakHeight + 0.12) * 0.5 + 0.08, 0.06);
  rightRake.rotation.z = -slopeAngle;
  group.add(rightRake);

  const rightGold = new THREE.Mesh(rakeGoldGeo, materials.gildedBronze);
  rightGold.position.set((halfW + 0.25) * 0.5, (peakHeight + 0.12) * 0.5 + 0.24, 0.06);
  rightGold.rotation.z = -slopeAngle;
  group.add(rightGold);

  const rightShadow = new THREE.Mesh(rakeShadowGeo, materials.marbleShadowRecess);
  rightShadow.position.set((halfW + 0.25) * 0.5, (peakHeight + 0.12) * 0.5 - 0.09, 0.06);
  rightShadow.rotation.z = -slopeAngle;
  group.add(rightShadow);

  // Central Tympanum Sculpted Archive Emblem (marble wreath ring + gilded sunburst)
  const emblemZ = depth * 0.5 - 0.16;
  const emblemY = peakHeight * 0.42;

  const ringGeo = new THREE.TorusGeometry(0.76, 0.1, 12, 32);
  const discGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24);
  discGeo.rotateX(Math.PI / 2);
  const bossGeo = new THREE.SphereGeometry(0.24, 16, 16);
  disposables.push(ringGeo, discGeo, bossGeo);

  const emblemRing = new THREE.Mesh(ringGeo, materials.marbleTrim);
  emblemRing.position.set(0, emblemY, emblemZ);
  group.add(emblemRing);

  const emblemDisc = new THREE.Mesh(discGeo, materials.bronze);
  emblemDisc.position.set(0, emblemY, emblemZ - 0.02);
  group.add(emblemDisc);

  const emblemBoss = new THREE.Mesh(bossGeo, materials.gildedBronze);
  emblemBoss.position.set(0, emblemY, emblemZ + 0.04);
  group.add(emblemBoss);

  // Radiating bronze relief rays inside the tympanum
  const rayGeo = new THREE.BoxGeometry(0.06, 0.62, 0.06);
  disposables.push(rayGeo);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ray = new THREE.Mesh(rayGeo, materials.gildedBronze);
    ray.position.set(
      Math.cos(a) * 0.96,
      emblemY + Math.sin(a) * 0.96 * 0.72,
      emblemZ - 0.03,
    );
    ray.rotation.z = a - Math.PI / 2;
    group.add(ray);
  }

  // Apex & Corner Acroteria ornaments (sculpted palmette finials)
  const apexPedGeo = new THREE.BoxGeometry(0.68, 0.42, 0.68);
  const apexFinialGeo = new THREE.OctahedronGeometry(0.36, 1);
  const cornerPedGeo = new THREE.BoxGeometry(0.46, 0.36, 0.46);
  disposables.push(apexPedGeo, apexFinialGeo, cornerPedGeo);

  const apexPed = new THREE.Mesh(apexPedGeo, materials.marbleTrim);
  apexPed.position.set(0, peakHeight + 0.38, 0.12);
  group.add(apexPed);

  const apexFinial = new THREE.Mesh(apexFinialGeo, materials.gildedBronze);
  apexFinial.scale.set(0.75, 1.45, 0.75);
  apexFinial.position.set(0, peakHeight + 0.95, 0.12);
  group.add(apexFinial);

  for (const side of [-1, 1]) {
    const cPed = new THREE.Mesh(cornerPedGeo, materials.marbleTrim);
    cPed.position.set(side * (halfW + 0.35), 0.36, 0.12);
    group.add(cPed);

    const cOrb = new THREE.Mesh(apexFinialGeo, materials.gildedBronze);
    cOrb.scale.set(0.48, 0.9, 0.48);
    cOrb.position.set(side * (halfW + 0.35), 0.78, 0.12);
    group.add(cOrb);
  }

  return group;
}

/**
 * Builds the monumental arched bronze sanctuary portal with recessed double doors,
 * coffered panels, bronze rings, warm fanlight transom, and carved marble surround.
 */
export function createBronzeSanctuaryDoors(
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();
  const doorW = 3.2;
  const doorH = 4.6;
  const archR = doorW * 0.5;

  // Carved stepped marble portal jambs & architrave
  const frameShape = new THREE.Shape();
  const ow = archR + 0.52;
  frameShape.moveTo(-ow, 0);
  frameShape.lineTo(ow, 0);
  frameShape.lineTo(ow, doorH);
  frameShape.absarc(0, doorH, archR + 0.52, 0, Math.PI, false);
  frameShape.lineTo(-ow, 0);

  const opening = new THREE.Path();
  opening.moveTo(-archR, 0);
  opening.lineTo(archR, 0);
  opening.lineTo(archR, doorH);
  opening.absarc(0, doorH, archR, 0, Math.PI, false);
  opening.lineTo(-archR, 0);
  frameShape.holes.push(opening);

  const portalFrameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 24,
  });
  portalFrameGeo.translate(0, 0, -0.36);
  disposables.push(portalFrameGeo);
  const portalFrame = new THREE.Mesh(portalFrameGeo, materials.marbleTrim);
  group.add(portalFrame);

  // Projecting marble pediment hood over doorway
  const hoodGeo = new THREE.BoxGeometry(doorW + 1.65, 0.28, 0.92);
  disposables.push(hoodGeo);
  const hood = new THREE.Mesh(hoodGeo, materials.marbleTrim);
  hood.position.set(0, doorH + archR + 0.62, 0.14);
  group.add(hood);

  // Double patinated bronze door leaves (slightly ajar by 6° to invite gaze inside)
  const leafW = doorW * 0.485;
  const leafGeo = new THREE.BoxGeometry(leafW, doorH, 0.16);
  const panelGeo = new THREE.BoxGeometry(leafW * 0.68, 0.95, 0.06);
  const ringGeo = new THREE.TorusGeometry(0.14, 0.03, 10, 20);
  const bossGeo = new THREE.SphereGeometry(0.08, 12, 12);
  disposables.push(leafGeo, panelGeo, ringGeo, bossGeo);

  for (const side of [-1, 1]) {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(side * archR, 0, -0.14);
    leafPivot.rotation.y = side * -0.14; // Slightly open inward

    const leaf = new THREE.Mesh(leafGeo, materials.bronze);
    leaf.position.set(-side * (leafW * 0.5), doorH * 0.5, 0);
    leafPivot.add(leaf);

    // 3 stacked coffered relief panels per door leaf
    [1.05, 2.35, 3.65].forEach((py) => {
      const panel = new THREE.Mesh(panelGeo, materials.gildedBronze);
      panel.position.set(-side * (leafW * 0.5), py, 0.09);
      leafPivot.add(panel);
    });

    // Bronze ring pull
    const boss = new THREE.Mesh(bossGeo, materials.gildedBronze);
    boss.position.set(-side * (leafW * 0.82), 1.95, 0.12);
    leafPivot.add(boss);

    const ring = new THREE.Mesh(ringGeo, materials.gildedBronze);
    ring.position.set(-side * (leafW * 0.82), 1.82, 0.14);
    leafPivot.add(ring);

    group.add(leafPivot);
  }

  // Semicircular luminous alabaster fanlight transom above doors
  const fanShape = new THREE.Shape();
  fanShape.moveTo(-archR, 0);
  fanShape.lineTo(archR, 0);
  fanShape.absarc(0, 0, archR, 0, Math.PI, false);
  const fanGeo = new THREE.ShapeGeometry(fanShape, 24);
  disposables.push(fanGeo);
  const fanMesh = new THREE.Mesh(fanGeo, materials.windowGlow);
  fanMesh.position.set(0, doorH, -0.12);
  group.add(fanMesh);

  // Horizontal bronze lintel bar & radiating fanlight spokes
  const lintelGeo = new THREE.BoxGeometry(doorW + 0.1, 0.16, 0.24);
  const spokeGeo = new THREE.BoxGeometry(0.05, archR, 0.06);
  disposables.push(lintelGeo, spokeGeo);
  const lintel = new THREE.Mesh(lintelGeo, materials.bronze);
  lintel.position.set(0, doorH, -0.04);
  group.add(lintel);

  for (let i = 1; i <= 5; i++) {
    const a = (i / 6) * Math.PI;
    const spoke = new THREE.Mesh(spokeGeo, materials.bronze);
    spoke.position.set(Math.cos(a) * (archR * 0.5), doorH + Math.sin(a) * (archR * 0.5), -0.05);
    spoke.rotation.z = a - Math.PI / 2;
    group.add(spoke);
  }

  return group;
}

/**
 * Builds the ribbed white marble sanctuary dome with stepped compression rings,
 * graceful Pantheon/Renaissance LatheGeometry curvature, and 16 sculpted marble meridian ribs.
 */
export function createRibbedDomeAssembly(
  baseRadius: number,
  domeHeight: number,
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();

  // 3 Stepped classical compression rings at dome springing
  for (let i = 0; i < 3; i++) {
    const r = baseRadius + 0.32 - i * 0.14;
    const ringGeo = new THREE.CylinderGeometry(r - 0.05, r, 0.28, 36);
    disposables.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, i === 1 ? materials.gildedBronze : materials.marbleTrim);
    ring.position.y = 0.14 + i * 0.26;
    group.add(ring);
  }

  const springY = 0.72;
  const oculusRadius = 1.25;
  const profilePoints: THREE.Vector2[] = [];
  const curveSteps = 22;

  for (let i = 0; i <= curveSteps; i++) {
    const t = i / curveSteps; // 0 = base, 1 = oculus collar
    const angle = t * (Math.PI * 0.44);
    // Graceful slightly pointed Renaissance-classical meridian curve
    const r = oculusRadius + (baseRadius - oculusRadius) * Math.pow(Math.cos(angle), 0.92);
    const y = springY + domeHeight * Math.pow(Math.sin(angle * 1.12), 0.95);
    profilePoints.push(new THREE.Vector2(r, y));
  }

  const domeGeo = new THREE.LatheGeometry(profilePoints, 48);
  domeGeo.computeVertexNormals();
  disposables.push(domeGeo);

  const domeShell = new THREE.Mesh(domeGeo, materials.marblePrimary);
  domeShell.material.side = THREE.DoubleSide;
  group.add(domeShell);

  // 16 Sculpted external meridian ribs with dual metallic gold filigree spines
  const ribPoints3D = profilePoints.map(
    (p) => new THREE.Vector3(p.x + 0.055, p.y + 0.02, 0),
  );
  const ribCurve = new THREE.CatmullRomCurve3(ribPoints3D);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 26, 0.13, 8, false);
  const goldSpinePts = profilePoints.map(
    (p) => new THREE.Vector3(p.x + 0.145, p.y + 0.04, 0),
  );
  const goldSpineGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(goldSpinePts), 26, 0.045, 6, false);
  const goldBandGeo = new THREE.TorusGeometry(baseRadius * 0.74, 0.06, 8, 48);
  goldBandGeo.rotateX(Math.PI / 2);
  disposables.push(ribGeo, goldSpineGeo, goldBandGeo);

  const ribCount = 16;
  for (let i = 0; i < ribCount; i++) {
    const angle = (i / ribCount) * Math.PI * 2;
    const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? materials.gildedBronze : materials.marbleTrim);
    rib.rotation.y = angle;
    group.add(rib);

    if (i % 2 === 1) {
      const spine = new THREE.Mesh(goldSpineGeo, materials.gildedBronze);
      spine.rotation.y = angle;
      group.add(spine);
    }
  }

  // Mid-dome gilded equatorial filigree belt
  const midGoldBelt = new THREE.Mesh(goldBandGeo, materials.gildedBronze);
  midGoldBelt.position.y = springY + domeHeight * 0.58;
  group.add(midGoldBelt);

  // Gilded bronze oculus compression ring at the top of the dome
  const topPoint = profilePoints[profilePoints.length - 1];
  const oculusTrimGeo = new THREE.TorusGeometry(topPoint.x + 0.06, 0.12, 10, 32);
  oculusTrimGeo.rotateX(Math.PI / 2);
  disposables.push(oculusTrimGeo);

  const oculusTrim = new THREE.Mesh(oculusTrimGeo, materials.gildedBronze);
  oculusTrim.position.y = topPoint.y + 0.04;
  group.add(oculusTrim);

  return group;
}

/**
 * Builds the crowning 8-column marble cupola lantern & gilded finial spire.
 */
export function createCupolaLantern(
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();

  // Molded octagonal/circular lantern plinth
  const baseGeo = new THREE.CylinderGeometry(1.42, 1.56, 0.36, 24);
  const innerGlowGeo = new THREE.CylinderGeometry(0.95, 0.95, 1.65, 16);
  const colGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.65, 12);
  const capRingGeo = new THREE.CylinderGeometry(1.48, 1.38, 0.32, 24);
  const spireConeGeo = new THREE.ConeGeometry(1.22, 1.15, 16);
  const finialOrbGeo = new THREE.SphereGeometry(0.2, 16, 16);
  const finialRodGeo = new THREE.CylinderGeometry(0.03, 0.06, 1.05, 8);
  disposables.push(
    baseGeo,
    innerGlowGeo,
    colGeo,
    capRingGeo,
    spireConeGeo,
    finialOrbGeo,
    finialRodGeo,
  );

  const base = new THREE.Mesh(baseGeo, materials.marbleTrim);
  base.position.y = 0.18;
  group.add(base);

  // Warm backlit oculus lantern core
  const glowCore = new THREE.Mesh(innerGlowGeo, materials.windowGlow);
  glowCore.position.y = 0.36 + 0.825;
  group.add(glowCore);

  // 8 Miniature lantern colonnettes
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(colGeo, materials.marbleTrim);
    col.position.set(Math.cos(a) * 1.2, 0.36 + 0.825, Math.sin(a) * 1.2);
    group.add(col);
  }

  const capRing = new THREE.Mesh(capRingGeo, materials.marblePrimary);
  capRing.position.y = 0.36 + 1.65 + 0.16;
  group.add(capRing);

  const spireCone = new THREE.Mesh(spireConeGeo, materials.gildedBronze);
  spireCone.position.y = 0.36 + 1.65 + 0.32 + 0.575;
  group.add(spireCone);

  const orb = new THREE.Mesh(finialOrbGeo, materials.gildedBronze);
  orb.position.y = 0.36 + 1.65 + 0.32 + 1.22;
  group.add(orb);

  const rod = new THREE.Mesh(finialRodGeo, materials.gildedBronze);
  rod.position.y = 0.36 + 1.65 + 0.32 + 1.78;
  group.add(rod);

  return group;
}

/**
 * Builds a ceremonial sanctuary bronze brazier on a fluted marble pedestal.
 */
export function createBrazierPedestal(
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();

  const plinthGeo = new THREE.BoxGeometry(1.15, 0.24, 1.15);
  const shaftGeo = new THREE.CylinderGeometry(0.36, 0.44, 1.35, 16);
  const capGeo = new THREE.BoxGeometry(1.02, 0.18, 1.02);
  const bowlPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.28, 0.05),
    new THREE.Vector2(0.56, 0.26),
    new THREE.Vector2(0.68, 0.48),
    new THREE.Vector2(0.62, 0.52),
    new THREE.Vector2(0.46, 0.28),
    new THREE.Vector2(0.01, 0.22),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlPts, 20);
  const emberGeo = new THREE.SphereGeometry(0.34, 14, 10);
  disposables.push(plinthGeo, shaftGeo, capGeo, bowlGeo, emberGeo);

  const plinth = new THREE.Mesh(plinthGeo, materials.marblePrimary);
  plinth.position.y = 0.12;
  group.add(plinth);

  const shaft = new THREE.Mesh(shaftGeo, materials.marbleTrim);
  shaft.position.y = 0.24 + 0.675;
  group.add(shaft);

  const cap = new THREE.Mesh(capGeo, materials.marbleTrim);
  cap.position.y = 0.24 + 1.35 + 0.09;
  group.add(cap);

  const bowl = new THREE.Mesh(bowlGeo, materials.bronze);
  bowl.position.y = 0.24 + 1.35 + 0.18;
  group.add(bowl);

  const ember = new THREE.Mesh(emberGeo, materials.brazierEmber);
  ember.scale.set(1, 0.55, 1);
  ember.position.y = 0.24 + 1.35 + 0.52;
  group.add(ember);

  return group;
}

/**
 * Builds the Interior Sanctuary Archive Core:
 * - Inlaid celestial marble medallion floor
 * - Curved 2-tier walnut manuscript galleries with instanced codex volumes
 * - Central stepped marble dais with a bronze Celestial Armillary Sphere
 */
export function createInteriorArchiveCore(
  floorY: number,
  rotundaRadius: number,
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): { group: THREE.Group; armillaryRings: THREE.Group } {
  const group = new THREE.Group();
  group.position.y = floorY;

  // Celestial inlaid marble floor disc (offset +0.03 above stylobate top to prevent Z-fighting)
  const floorGeo = new THREE.CylinderGeometry(rotundaRadius - 0.55, rotundaRadius - 0.55, 0.08, 40);
  disposables.push(floorGeo);
  const floorMesh = new THREE.Mesh(floorGeo, materials.medallionFloor);
  floorMesh.position.y = 0.05;
  group.add(floorMesh);

  // Curved two-tier archive manuscript bookcases lining the rear & side inner rotunda arc
  const bayCount = 10;
  const shelfRadius = rotundaRadius - 1.15;
  const bayGeo = new THREE.BoxGeometry(1.55, 2.75, 0.48);
  const corniceGeo = new THREE.BoxGeometry(1.66, 0.14, 0.58);
  const galleryDeckGeo = new THREE.TorusGeometry(rotundaRadius - 1.45, 0.36, 8, 32, Math.PI * 1.38);
  disposables.push(bayGeo, corniceGeo, galleryDeckGeo);

  // Upper mezzanine reading gallery walkway ring
  const galleryDeck = new THREE.Mesh(galleryDeckGeo, materials.marbleTrim);
  galleryDeck.rotation.x = Math.PI / 2;
  galleryDeck.rotation.z = Math.PI * 0.81;
  galleryDeck.position.y = 3.25;
  group.add(galleryDeck);

  // Place walnut archival cases + compute instanced codex transforms
  const bookGeo = new THREE.BoxGeometry(0.11, 0.34, 0.24);
  disposables.push(bookGeo);
  const booksPerBay = 16;
  const totalBooks = bayCount * 2 * booksPerBay;
  const bookInstances = new THREE.InstancedMesh(bookGeo, materials.bookSpineBase, totalBooks);
  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color('#8c4a3c'),
    new THREE.Color('#3f5866'),
    new THREE.Color('#b08d57'),
    new THREE.Color('#6b5a4e'),
    new THREE.Color('#d8ccb6'),
    new THREE.Color('#4c6352'),
  ];

  let bookIdx = 0;

  for (let tier = 0; tier < 2; tier++) {
    const tierBaseY = tier === 0 ? 0.1 : 3.55;
    for (let i = 0; i < bayCount; i++) {
      // Arrange along the rear & side 230° arc, keeping front entrance doorway clear
      const angle = Math.PI * 0.86 + (i / (bayCount - 1)) * Math.PI * 1.28;
      const bx = Math.cos(angle) * shelfRadius;
      const bz = Math.sin(angle) * shelfRadius;

      const bayGroup = new THREE.Group();
      bayGroup.position.set(bx, tierBaseY, bz);
      bayGroup.lookAt(0, tierBaseY, 0);

      const caseMesh = new THREE.Mesh(bayGeo, materials.walnutWood);
      caseMesh.position.y = 1.375;
      bayGroup.add(caseMesh);

      const topTrim = new THREE.Mesh(corniceGeo, materials.gildedBronze);
      topTrim.position.y = 2.82;
      bayGroup.add(topTrim);

      group.add(bayGroup);

      // Populate 2 rows of archival volumes per bay
      for (let b = 0; b < booksPerBay; b++) {
        const row = b < 8 ? 0 : 1;
        const col = b % 8;
        const localX = -0.56 + col * 0.16;
        const localY = 0.72 + row * 1.05;
        const localZ = 0.24;

        // Transform local book offset into rotunda coordinates
        const cosFacing = Math.cos(-angle + Math.PI / 2);
        const sinFacing = Math.sin(-angle + Math.PI / 2);

        const worldX = bx - Math.cos(angle) * localZ + localX * Math.sin(angle);
        const worldZ = bz - Math.sin(angle) * localZ - localX * Math.cos(angle);

        dummy.position.set(worldX, tierBaseY + localY, worldZ);
        dummy.rotation.set(0, Math.atan2(-bx, -bz), 0);
        const hVar = 0.85 + ((i * 7 + b * 13) % 5) * 0.08;
        dummy.scale.set(1, hVar, 1);
        dummy.updateMatrix();
        bookInstances.setMatrixAt(bookIdx, dummy.matrix);
        bookInstances.setColorAt(bookIdx, palette[(i * 3 + b + tier) % palette.length]);
        void cosFacing;
        void sinFacing;
        bookIdx++;
      }
    }
  }
  bookInstances.instanceMatrix.needsUpdate = true;
  if (bookInstances.instanceColor) bookInstances.instanceColor.needsUpdate = true;
  bookInstances.computeBoundingSphere();
  group.add(bookInstances);

  // Central Stepped Marble Dais + Celestial Armillary Sphere
  const dais1Geo = new THREE.CylinderGeometry(2.1, 2.25, 0.26, 32);
  const dais2Geo = new THREE.CylinderGeometry(1.55, 1.68, 0.24, 32);
  const pedestalGeo = new THREE.CylinderGeometry(0.46, 0.62, 1.45, 20);
  const ringOuterGeo = new THREE.TorusGeometry(1.08, 0.055, 12, 40);
  const ringMidGeo = new THREE.TorusGeometry(0.86, 0.045, 12, 36);
  const ringInnerGeo = new THREE.TorusGeometry(0.62, 0.04, 10, 32);
  const coreSunGeo = new THREE.SphereGeometry(0.24, 18, 18);
  disposables.push(
    dais1Geo,
    dais2Geo,
    pedestalGeo,
    ringOuterGeo,
    ringMidGeo,
    ringInnerGeo,
    coreSunGeo,
  );

  const dais1 = new THREE.Mesh(dais1Geo, materials.marblePrimary);
  dais1.position.y = 0.16;
  group.add(dais1);

  const dais2 = new THREE.Mesh(dais2Geo, materials.marbleTrim);
  dais2.position.y = 0.4;
  group.add(dais2);

  const ped = new THREE.Mesh(pedestalGeo, materials.marbleTrim);
  ped.position.y = 0.52 + 0.725;
  group.add(ped);

  const armillaryRings = new THREE.Group();
  armillaryRings.position.y = 0.52 + 1.45 + 1.15;

  const rOuter = new THREE.Mesh(ringOuterGeo, materials.gildedBronze);
  rOuter.rotation.x = Math.PI * 0.22;
  armillaryRings.add(rOuter);

  const rMid = new THREE.Mesh(ringMidGeo, materials.bronze);
  rMid.rotation.y = Math.PI * 0.35;
  rMid.rotation.x = -Math.PI * 0.18;
  armillaryRings.add(rMid);

  const rInner = new THREE.Mesh(ringInnerGeo, materials.gildedBronze);
  rInner.rotation.z = Math.PI * 0.4;
  rInner.rotation.x = Math.PI * 0.5;
  armillaryRings.add(rInner);

  const coreSun = new THREE.Mesh(coreSunGeo, materials.gildedBronze);
  armillaryRings.add(coreSun);

  group.add(armillaryRings);

  return { group, armillaryRings };
}
