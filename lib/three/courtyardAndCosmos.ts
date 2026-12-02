import * as THREE from 'three';
import type { SanctuaryMaterials } from './materials';

/**
 * Builds an ornate Imperial Myōjin-style sacred Torii gate:
 * - Curved double-tiered obsidian-black & gold kasagi roof with upturned sweeping ends
 * - Gilded bronze end-caps, ridge crest, and pillar collar rings
 * - Glossy vermilion lacquer inward-canted pillars seated on carved black granite nemaki bases
 * - Carved center gakuzuka plaque with a glowing golden Aurelian sunburst emblem
 * Pivoted cleanly at bottom-center (y = 0).
 */
export function createImperialToriiGate(
  scale: number,
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();
  const halfSpan = 3.9 * scale;
  const pillarH = 7.6 * scale;
  const pillarR = 0.36 * scale;

  // 1. Carved dark granite Nemaki pedestal bases (LatheGeometry + octagonal plinth)
  const plinthGeo = new THREE.CylinderGeometry(pillarR * 2.05, pillarR * 2.25, 0.36 * scale, 8);
  const nemakiPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(pillarR * 1.78, 0),
    new THREE.Vector2(pillarR * 1.64, 0.35 * scale),
    new THREE.Vector2(pillarR * 1.44, 0.98 * scale),
    new THREE.Vector2(pillarR * 1.28, 1.42 * scale),
    new THREE.Vector2(pillarR * 1.08, 1.58 * scale),
    new THREE.Vector2(0.01, 1.58 * scale),
  ];
  const nemakiGeo = new THREE.LatheGeometry(nemakiPts, 20);
  const pillarGeo = new THREE.CylinderGeometry(pillarR * 0.9, pillarR * 1.07, pillarH, 24);
  const collarGeo = new THREE.TorusGeometry(pillarR * 1.06, pillarR * 0.14, 10, 28);
  collarGeo.rotateX(Math.PI / 2);
  const collarSmallGeo = new THREE.TorusGeometry(pillarR * 0.98, pillarR * 0.085, 8, 24);
  collarSmallGeo.rotateX(Math.PI / 2);
  const daiwaGeo = new THREE.CylinderGeometry(pillarR * 1.26, pillarR * 1.14, 0.28 * scale, 24);
  const daiwaGoldGeo = new THREE.CylinderGeometry(pillarR * 1.32, pillarR * 1.32, 0.08 * scale, 24);
  disposables.push(plinthGeo, nemakiGeo, pillarGeo, collarGeo, collarSmallGeo, daiwaGeo, daiwaGoldGeo);

  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(plinthGeo, materials.toriiDarkStone);
    plinth.position.set(side * halfSpan, 0.18 * scale, 0);
    group.add(plinth);

    const base = new THREE.Mesh(nemakiGeo, materials.toriiDarkStone);
    base.position.set(side * halfSpan, 0.3 * scale, 0);
    group.add(base);

    // Traditional graceful inward cant (~2.3 degrees)
    const pillar = new THREE.Mesh(pillarGeo, materials.toriiVermilion);
    pillar.position.set(side * (halfSpan - 0.12 * scale), pillarH * 0.5 + 0.24 * scale, 0);
    pillar.rotation.z = side * 0.036;
    group.add(pillar);

    // Multiple metallic gold collar rings at nemaki junction, mid-shaft & upper capital
    const lowRing = new THREE.Mesh(collarGeo, materials.gildedBronze);
    lowRing.position.set(side * (halfSpan - 0.04 * scale), 1.85 * scale, 0);
    group.add(lowRing);

    const lowAccent = new THREE.Mesh(collarSmallGeo, materials.gildedBronze);
    lowAccent.position.set(side * (halfSpan - 0.06 * scale), 2.18 * scale, 0);
    group.add(lowAccent);

    const daiwa = new THREE.Mesh(daiwaGeo, materials.toriiBlackLacquer);
    daiwa.position.set(side * (halfSpan - 0.24 * scale), pillarH + 0.04 * scale, 0);
    group.add(daiwa);

    const daiwaGold = new THREE.Mesh(daiwaGoldGeo, materials.gildedBronze);
    daiwaGold.position.set(side * (halfSpan - 0.24 * scale), pillarH - 0.08 * scale, 0);
    group.add(daiwaGold);

    const topGoldRing = new THREE.Mesh(collarGeo, materials.gildedBronze);
    topGoldRing.position.set(side * (halfSpan - 0.24 * scale), pillarH - 0.28 * scale, 0);
    group.add(topGoldRing);
  }

  // 2. Curved Double-Tiered Black-and-Gold Kasagi Roof with Upturned Ends
  const kasagiSpan = halfSpan * 1.56;
  const segments = 28;
  const beamThick = 0.52 * scale;
  const liftAtTip = 0.98 * scale;

  // Lower tier: Curved vermilion Shimaki under-beam
  const shimakiShape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * 2 - 1;
    const x = t * kasagiSpan;
    const y = Math.pow(Math.abs(t), 2.3) * liftAtTip;
    if (i === 0) shimakiShape.moveTo(x, y);
    else shimakiShape.lineTo(x, y);
  }
  for (let i = segments; i >= 0; i--) {
    const t = (i / segments) * 2 - 1;
    const x = t * (kasagiSpan + 0.28 * scale);
    const y = beamThick + Math.pow(Math.abs(t), 2.1) * (liftAtTip + 0.26 * scale);
    shimakiShape.lineTo(x, y);
  }
  shimakiShape.closePath();

  const shimakiDepth = 0.74 * scale;
  const shimakiGeo = new THREE.ExtrudeGeometry(shimakiShape, {
    depth: shimakiDepth,
    bevelEnabled: true,
    bevelThickness: 0.045 * scale,
    bevelSize: 0.035 * scale,
    bevelSegments: 2,
  });
  shimakiGeo.translate(0, 0, -shimakiDepth * 0.5);
  disposables.push(shimakiGeo);

  const shimakiMesh = new THREE.Mesh(shimakiGeo, materials.toriiVermilion);
  shimakiMesh.position.y = pillarH + 0.14 * scale;
  group.add(shimakiMesh);

  // Middle tier: Gleaming metallic gold fascia band tucked between Shimaki and Upper Kasagi
  const goldBandShape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * 2 - 1;
    const x = t * (kasagiSpan + 0.26 * scale);
    const y = beamThick - 0.04 * scale + Math.pow(Math.abs(t), 2.1) * (liftAtTip + 0.25 * scale);
    if (i === 0) goldBandShape.moveTo(x, y);
    else goldBandShape.lineTo(x, y);
  }
  for (let i = segments; i >= 0; i--) {
    const t = (i / segments) * 2 - 1;
    const x = t * (kasagiSpan + 0.4 * scale);
    const y = beamThick + 0.16 * scale + Math.pow(Math.abs(t), 2.02) * (liftAtTip + 0.34 * scale);
    goldBandShape.lineTo(x, y);
  }
  goldBandShape.closePath();

  const goldBandDepth = 0.88 * scale;
  const goldBandGeo = new THREE.ExtrudeGeometry(goldBandShape, {
    depth: goldBandDepth,
    bevelEnabled: false,
  });
  goldBandGeo.translate(0, 0, -goldBandDepth * 0.5);
  disposables.push(goldBandGeo);

  const goldBandMesh = new THREE.Mesh(goldBandGeo, materials.gildedBronze);
  goldBandMesh.position.y = pillarH + 0.14 * scale;
  group.add(goldBandMesh);

  // Upper Tier 1: Sweeping obsidian black lacquer Kasagi eaves
  const upperRoofShape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * 2 - 1;
    const x = t * (kasagiSpan + 0.38 * scale);
    const y = beamThick + 0.12 * scale + Math.pow(Math.abs(t), 2.02) * (liftAtTip + 0.34 * scale);
    if (i === 0) upperRoofShape.moveTo(x, y);
    else upperRoofShape.lineTo(x, y);
  }
  for (let i = segments; i >= 0; i--) {
    const t = (i / segments) * 2 - 1;
    const x = t * (kasagiSpan + 0.62 * scale);
    const y = beamThick + 0.52 * scale + Math.pow(Math.abs(t), 1.92) * (liftAtTip + 0.54 * scale);
    upperRoofShape.lineTo(x, y);
  }
  upperRoofShape.closePath();

  const upperRoofDepth = 1.18 * scale;
  const upperRoofGeo = new THREE.ExtrudeGeometry(upperRoofShape, {
    depth: upperRoofDepth,
    bevelEnabled: true,
    bevelThickness: 0.05 * scale,
    bevelSize: 0.04 * scale,
    bevelSegments: 2,
  });
  upperRoofGeo.translate(0, 0, -upperRoofDepth * 0.5);
  disposables.push(upperRoofGeo);

  const upperRoofMesh = new THREE.Mesh(upperRoofGeo, materials.toriiBlackLacquer);
  upperRoofMesh.position.y = pillarH + 0.14 * scale;
  group.add(upperRoofMesh);

  // Upper Tier 2: Raised Imperial double-tiered ridge cap crowned with metallic gold cresting!
  const ridgeCapShape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * 2 - 1;
    const x = t * (kasagiSpan + 0.44 * scale);
    const y = beamThick + 0.48 * scale + Math.pow(Math.abs(t), 1.95) * (liftAtTip + 0.5 * scale);
    if (i === 0) ridgeCapShape.moveTo(x, y);
    else ridgeCapShape.lineTo(x, y);
  }
  for (let i = segments; i >= 0; i--) {
    const t = (i / segments) * 2 - 1;
    const x = t * (kasagiSpan + 0.54 * scale);
    const y = beamThick + 0.78 * scale + Math.pow(Math.abs(t), 1.88) * (liftAtTip + 0.62 * scale);
    ridgeCapShape.lineTo(x, y);
  }
  ridgeCapShape.closePath();

  const ridgeCapDepth = 0.56 * scale;
  const ridgeCapGeo = new THREE.ExtrudeGeometry(ridgeCapShape, {
    depth: ridgeCapDepth,
    bevelEnabled: true,
    bevelThickness: 0.03 * scale,
    bevelSize: 0.03 * scale,
    bevelSegments: 2,
  });
  ridgeCapGeo.translate(0, 0, -ridgeCapDepth * 0.5);
  disposables.push(ridgeCapGeo);

  const ridgeCapMesh = new THREE.Mesh(ridgeCapGeo, materials.toriiBlackLacquer);
  ridgeCapMesh.position.y = pillarH + 0.14 * scale;
  group.add(ridgeCapMesh);

  // Gilded bronze crowning ridge spline + upturned golden end-cap ornaments
  const crestPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = (i / 18) * 2 - 1;
    const x = t * (kasagiSpan + 0.55 * scale);
    const y = pillarH + 0.14 * scale + beamThick + 0.8 * scale + Math.pow(Math.abs(t), 1.88) * (liftAtTip + 0.63 * scale);
    crestPts.push(new THREE.Vector3(x, y, 0));
  }
  const crestGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crestPts), 32, 0.08 * scale, 8, false);
  const kasagiEndCapGeo = new THREE.BoxGeometry(0.18 * scale, 0.64 * scale, 1.24 * scale);
  const tipFinialGeo = new THREE.ConeGeometry(0.14 * scale, 0.42 * scale, 6);
  disposables.push(crestGeo, kasagiEndCapGeo, tipFinialGeo);

  group.add(new THREE.Mesh(crestGeo, materials.gildedBronze));

  for (const side of [-1, 1]) {
    const tipX = side * (kasagiSpan + 0.54 * scale);
    const tipY = pillarH + 0.14 * scale + beamThick + 0.48 * scale + liftAtTip + 0.48 * scale;

    const endCap = new THREE.Mesh(kasagiEndCapGeo, materials.gildedBronze);
    endCap.position.set(tipX, tipY, 0);
    endCap.rotation.z = side * -0.34;
    group.add(endCap);

    const tipFinial = new THREE.Mesh(tipFinialGeo, materials.gildedBronze);
    tipFinial.position.set(tipX + side * 0.08 * scale, tipY + 0.42 * scale, 0);
    tipFinial.rotation.z = side * -0.42;
    group.add(tipFinial);
  }

  // 3. Lower Horizontal Nuki Tie-Beam Piercing Both Pillars + Gilded End-Caps & Kusabi Wedges
  const nukiY = pillarH - 1.32 * scale;
  const nukiGeo = new THREE.BoxGeometry(halfSpan * 2.66, 0.46 * scale, 0.36 * scale);
  const nukiGoldCapGeo = new THREE.BoxGeometry(0.22 * scale, 0.52 * scale, 0.42 * scale);
  const wedgeGeo = new THREE.BoxGeometry(1.08 * scale, 0.2 * scale, 0.5 * scale);
  disposables.push(nukiGeo, nukiGoldCapGeo, wedgeGeo);

  const nuki = new THREE.Mesh(nukiGeo, materials.toriiVermilion);
  nuki.position.y = nukiY;
  group.add(nuki);

  for (const side of [-1, 1]) {
    const endCap = new THREE.Mesh(nukiGoldCapGeo, materials.gildedBronze);
    endCap.position.set(side * (halfSpan * 1.33), nukiY, 0);
    group.add(endCap);

    const wedge = new THREE.Mesh(wedgeGeo, materials.toriiBlackLacquer);
    wedge.position.set(side * (halfSpan - 0.18 * scale), nukiY + 0.24 * scale, 0);
    group.add(wedge);
  }

  // 4. Ornate Carved Center Gakuzuka Plaque with Glowing Golden Aurelian Emblem
  const strutH = pillarH + 0.14 * scale - nukiY;
  const plaqueY = nukiY + strutH * 0.52;
  const plaqueFrameGeo = new THREE.BoxGeometry(1.12 * scale, strutH * 0.92, 0.34 * scale);
  const plaqueCoreGeo = new THREE.BoxGeometry(0.84 * scale, strutH * 0.74, 0.38 * scale);
  const emblemRingGeo = new THREE.TorusGeometry(0.26 * scale, 0.036 * scale, 10, 28);
  const emblemCoreGeo = new THREE.OctahedronGeometry(0.14 * scale, 0);
  const emblemRayGeo = new THREE.BoxGeometry(0.036 * scale, 0.18 * scale, 0.04 * scale);
  disposables.push(plaqueFrameGeo, plaqueCoreGeo, emblemRingGeo, emblemCoreGeo, emblemRayGeo);

  const plaqueFrame = new THREE.Mesh(plaqueFrameGeo, materials.gildedBronze);
  plaqueFrame.position.set(0, plaqueY, 0);
  group.add(plaqueFrame);

  const plaqueCore = new THREE.Mesh(plaqueCoreGeo, materials.toriiDarkStone);
  plaqueCore.position.set(0, plaqueY, 0);
  group.add(plaqueCore);

  // Glowing Aurelian sunburst emblem mounted on both front & rear faces of the plaque
  for (const faceZ of [-0.21 * scale, 0.21 * scale]) {
    const ring = new THREE.Mesh(emblemRingGeo, materials.toriiEmblemGlow);
    ring.position.set(0, plaqueY, faceZ);
    group.add(ring);

    const core = new THREE.Mesh(emblemCoreGeo, materials.toriiEmblemGlow);
    core.position.set(0, plaqueY, faceZ);
    group.add(core);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(emblemRayGeo, materials.toriiEmblemGlow);
      ray.position.set(
        Math.cos(a) * 0.31 * scale,
        plaqueY + Math.sin(a) * 0.31 * scale,
        faceZ,
      );
      ray.rotation.z = a - Math.PI / 2;
      group.add(ray);
    }
  }

  return group;
}

export interface StoneLanternResult {
  group: THREE.Group;
  pointLight?: THREE.PointLight;
  flameMesh: THREE.Mesh;
}

/**
 * Builds an ornate carved granite Tōrō Japanese stone lantern with upturned hexagonal pagoda
 * roof (kasa), carved lotus platform (chūdai), gilded finial (hōju), glowing flame core,
 * and optional warm flickering PointLight.
 */
export function createOrnateStoneLantern(
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
  withPointLight = false,
): StoneLanternResult {
  const group = new THREE.Group();

  const kisoGeo = new THREE.CylinderGeometry(0.5, 0.64, 0.32, 6);
  const shaftGeo = new THREE.CylinderGeometry(0.17, 0.24, 1.38, 12);
  const shaftRingGeo = new THREE.TorusGeometry(0.21, 0.04, 8, 18);
  shaftRingGeo.rotateX(Math.PI / 2);
  const chudaiGeo = new THREE.CylinderGeometry(0.56, 0.26, 0.3, 6);
  const fireCoreGeo = new THREE.CylinderGeometry(0.21, 0.23, 0.5, 6);
  const latticePostGeo = new THREE.BoxGeometry(0.065, 0.58, 0.065);
  const kasaPts = [
    new THREE.Vector2(0.01, 0.56),
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.56, 0.22),
    new THREE.Vector2(0.86, 0.04),
    new THREE.Vector2(0.92, 0.12), // graceful upturned eaves
    new THREE.Vector2(0.76, 0.0),
    new THREE.Vector2(0.01, 0.0),
  ];
  const kasaGeo = new THREE.LatheGeometry(kasaPts, 6);
  const hojuPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.14, 0.06),
    new THREE.Vector2(0.16, 0.16),
    new THREE.Vector2(0.08, 0.28),
    new THREE.Vector2(0.01, 0.38),
  ];
  const hojuGeo = new THREE.LatheGeometry(hojuPts, 12);
  disposables.push(
    kisoGeo,
    shaftGeo,
    shaftRingGeo,
    chudaiGeo,
    fireCoreGeo,
    latticePostGeo,
    kasaGeo,
    hojuGeo,
  );

  const kiso = new THREE.Mesh(kisoGeo, materials.stoneLantern);
  kiso.position.y = 0.16;
  group.add(kiso);

  const shaft = new THREE.Mesh(shaftGeo, materials.stoneLantern);
  shaft.position.y = 0.32 + 0.69;
  group.add(shaft);

  const midRing = new THREE.Mesh(shaftRingGeo, materials.stoneLantern);
  midRing.position.y = 0.32 + 0.69;
  group.add(midRing);

  const chudai = new THREE.Mesh(chudaiGeo, materials.stoneLantern);
  chudai.position.y = 1.7 + 0.15;
  group.add(chudai);

  const flameMesh = new THREE.Mesh(fireCoreGeo, materials.lanternFlame);
  flameMesh.position.y = 2.0 + 0.28;
  group.add(flameMesh);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(latticePostGeo, materials.stoneLantern);
    post.position.set(Math.cos(a) * 0.35, 2.0 + 0.29, Math.sin(a) * 0.35);
    group.add(post);
  }

  const kasa = new THREE.Mesh(kasaGeo, materials.stoneLantern);
  kasa.position.y = 2.58;
  group.add(kasa);

  const hoju = new THREE.Mesh(hojuGeo, materials.gildedBronze);
  hoju.position.y = 3.12;
  group.add(hoju);

  let pointLight: THREE.PointLight | undefined;
  if (withPointLight) {
    pointLight = new THREE.PointLight(0xffa742, 4.6, 15.5, 1.7);
    pointLight.position.set(0, 2.32, 0);
    group.add(pointLight);
  }

  return { group, pointLight, flameMesh };
}

/**
 * Builds a carved low classical white-marble courtyard balustrade segment with molded plinth,
 * lathe-turned balusters, dark shadow reveal rail, molded handrail, and gilded corner pier finials.
 */
export function createCourtyardBalustradeSegment(
  length: number,
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const group = new THREE.Group();
  const railH = 0.92;

  const plinthGeo = new THREE.BoxGeometry(length, 0.18, 0.34);
  const railGeo = new THREE.BoxGeometry(length, 0.12, 0.38);
  const goldInlayGeo = new THREE.BoxGeometry(length - 0.2, 0.035, 0.4);
  const pierGeo = new THREE.BoxGeometry(0.42, railH + 0.12, 0.42);
  const pierCapGeo = new THREE.BoxGeometry(0.5, 0.08, 0.5);
  const finialGeo = new THREE.SphereGeometry(0.11, 12, 10);

  const balusterPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.095, 0),
    new THREE.Vector2(0.06, 0.14),
    new THREE.Vector2(0.1, 0.32),
    new THREE.Vector2(0.055, 0.52),
    new THREE.Vector2(0.088, 0.62),
    new THREE.Vector2(0.01, 0.62),
  ];
  const balusterGeo = new THREE.LatheGeometry(balusterPts, 10);
  disposables.push(plinthGeo, railGeo, goldInlayGeo, pierGeo, pierCapGeo, finialGeo, balusterGeo);

  const plinth = new THREE.Mesh(plinthGeo, materials.marbleVeinedDark);
  plinth.position.y = 0.09;
  group.add(plinth);

  const handrail = new THREE.Mesh(railGeo, materials.marbleTrim);
  handrail.position.y = railH - 0.06;
  group.add(handrail);

  const goldInlay = new THREE.Mesh(goldInlayGeo, materials.gildedBronze);
  goldInlay.position.y = railH - 0.13;
  group.add(goldInlay);

  const balCount = Math.max(3, Math.floor((length - 0.7) / 0.48));
  const balInst = new THREE.InstancedMesh(balusterGeo, materials.marblePrimary, balCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < balCount; i++) {
    const t = balCount === 1 ? 0.5 : i / (balCount - 1);
    const bx = -(length - 0.9) * 0.5 + t * (length - 0.9);
    dummy.position.set(bx, 0.18, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    balInst.setMatrixAt(i, dummy.matrix);
  }
  balInst.instanceMatrix.needsUpdate = true;
  balInst.computeBoundingSphere();
  group.add(balInst);

  for (const side of [-1, 1]) {
    const px = side * (length * 0.5);
    const pier = new THREE.Mesh(pierGeo, materials.marblePrimary);
    pier.position.set(px, (railH + 0.12) * 0.5, 0);
    group.add(pier);

    const cap = new THREE.Mesh(pierCapGeo, materials.marbleTrim);
    cap.position.set(px, railH + 0.16, 0);
    group.add(cap);

    const finial = new THREE.Mesh(finialGeo, materials.gildedBronze);
    finial.position.set(px, railH + 0.3, 0);
    group.add(finial);
  }

  return group;
}
