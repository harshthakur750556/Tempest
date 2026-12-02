import * as THREE from 'three';
import type { SanctuaryMaterials } from './materials';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Builds an organic, smoothly tapering curved TubeGeometry with optional root flare at t = 0
 * and subtle bark organic undulation. Never straight cylinders.
 */
function createOrganicBranchGeometry(
  points: THREE.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  tubularSegments: number,
  radialSegments: number,
  rootFlare = 0,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1.0, radialSegments, false);
  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let ring = 0; ring <= tubularSegments; ring++) {
    const t = ring / tubularSegments;
    const baseR = radiusStart + (radiusEnd - radiusStart) * Math.pow(t, 0.82);
    const flare = rootFlare > 0 ? 1 + rootFlare * Math.exp(-t * 8.5) : 1;

    curve.getPointAt(t, center);
    for (let j = 0; j <= radialSegments; j++) {
      const idx = ring * (radialSegments + 1) + j;
      const angle = (j / radialSegments) * Math.PI * 2;
      // Fluted organic root buttresses at base fading smoothly into bark trunk
      const buttress = rootFlare > 0 ? 1 + 0.18 * Math.cos(angle * 5) * Math.exp(-t * 7.5) : 1;
      const r = baseR * flare * buttress;

      vertex.fromBufferAttribute(pos, idx);
      vertex.sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(idx, vertex.x, vertex.y, vertex.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom individual 5-petal cupped Japanese Sakura cherry blossom geometry (30 triangles).
 * Each petal has a soft outer notch & gentle upward cup curvature — never a sphere or blob.
 */
function createFivePetalSakuraGeometry(radius = 0.135): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const petals = 5;

  for (let p = 0; p < petals; p++) {
    const a = (p / petals) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const perpX = -sinA;
    const perpZ = cosA;

    const rMid = radius * 0.56;
    const rTip = radius;
    const wMid = radius * 0.34;
    const wTip = radius * 0.24;
    const cupMid = radius * 0.16;
    const cupTip = radius * 0.26;
    const notchR = radius * 0.86;

    const vBase: [number, number, number] = [cosA * radius * 0.08, 0.0, sinA * radius * 0.08];
    const vLeftMid: [number, number, number] = [
      cosA * rMid - perpX * wMid,
      cupMid,
      sinA * rMid - perpZ * wMid,
    ];
    const vRightMid: [number, number, number] = [
      cosA * rMid + perpX * wMid,
      cupMid,
      sinA * rMid + perpZ * wMid,
    ];
    const vLeftTip: [number, number, number] = [
      cosA * rTip - perpX * wTip,
      cupTip,
      sinA * rTip - perpZ * wTip,
    ];
    const vRightTip: [number, number, number] = [
      cosA * rTip + perpX * wTip,
      cupTip,
      sinA * rTip + perpZ * wTip,
    ];
    const vNotch: [number, number, number] = [
      cosA * notchR,
      cupTip * 0.92,
      sinA * notchR,
    ];

    // 4 crisp triangles forming a delicate notched sakura petal
    const tris: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [
      [vBase, vLeftMid, vRightMid],
      [vLeftMid, vLeftTip, vNotch],
      [vLeftMid, vNotch, vRightMid],
      [vRightMid, vNotch, vRightTip],
    ];

    for (const [a3, b3, c3] of tris) {
      positions.push(a3[0], a3[1], a3[2], b3[0], b3[1], b3[2], c3[0], c3[1], c3[2]);
      uvs.push(0.5, 0.0, 0.0, 1.0, 1.0, 1.0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom small serrated arched leaf geometry (6 triangles) for Sakura & Wisteria foliage.
 */
function createSerratedLeafGeometry(length = 0.22, width = 0.095): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  const vBase: [number, number, number] = [0, 0, 0];
  const vL1: [number, number, number] = [-width * 0.85, 0.02, length * 0.3];
  const vR1: [number, number, number] = [width * 0.85, 0.02, length * 0.3];
  const vMid: [number, number, number] = [0, 0.035, length * 0.48];
  const vL2: [number, number, number] = [-width * 0.65, 0.012, length * 0.68];
  const vR2: [number, number, number] = [width * 0.65, 0.012, length * 0.68];
  const vTip: [number, number, number] = [0, -0.025, length];

  const tris: Array<[[number, number, number], [number, number, number], [number, number, number]]> = [
    [vBase, vL1, vMid],
    [vBase, vMid, vR1],
    [vL1, vL2, vMid],
    [vMid, vR2, vR1],
    [vL2, vTip, vMid],
    [vMid, vTip, vR2],
  ];

  for (const [a3, b3, c3] of tris) {
    positions.push(a3[0], a3[1], a3[2], b3[0], b3[1], b3[2], c3[0], c3[1], c3[2]);
    uvs.push(0.5, 0, 0, 0.5, 1, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Single cupped notched sakura petal geometry for gently drifting falling petals.
 */
function createSinglePetalGeometry(len = 0.095, width = 0.06): THREE.BufferGeometry {
  const positions = new Float32Array([
    0, 0, 0,
    -width * 0.5, 0.014, len * 0.55,
    width * 0.5, 0.014, len * 0.55,

    -width * 0.5, 0.014, len * 0.55,
    -width * 0.34, 0.024, len,
    0, 0.02, len * 0.84,

    -width * 0.5, 0.014, len * 0.55,
    0, 0.02, len * 0.84,
    width * 0.5, 0.014, len * 0.55,

    width * 0.5, 0.014, len * 0.55,
    0, 0.02, len * 0.84,
    width * 0.34, 0.024, len,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom individual cupped Wisteria floret geometry (3 delicate drooping petals, 6 triangles).
 */
function createWisteriaFloretGeometry(size = 0.115): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];

  // 3 graceful overlapping banner & wing petals arranged radially drooping slightly downward
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const cx = Math.cos(a);
    const cz = Math.sin(a);
    const px = -cz;
    const pz = cx;

    const top: [number, number, number] = [0, size * 0.3, 0];
    const left: [number, number, number] = [cx * size * 0.55 - px * size * 0.36, -size * 0.15, cz * size * 0.55 - pz * size * 0.36];
    const right: [number, number, number] = [cx * size * 0.55 + px * size * 0.36, -size * 0.15, cz * size * 0.55 + pz * size * 0.36];
    const tip: [number, number, number] = [cx * size * 0.72, -size * 0.72, cz * size * 0.72];

    positions.push(
      top[0], top[1], top[2], left[0], left[1], left[2], right[0], right[1], right[2],
      left[0], left[1], left[2], tip[0], tip[1], tip[2], right[0], right[1], right[2],
    );
    uvs.push(0.5, 0, 0, 0.5, 1, 0.5, 0, 0.5, 0.5, 1, 1, 0.5);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export interface SakuraTreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  seed: number;
}

/**
 * Builds the entire Sakura grove with organic, tapering, multi-branching trees (root flares,
 * curved gnarled trunks, primary/secondary boughs, outer twigs) and airy canopies built
 * exclusively from thousands of instanced 5-petal sakura blossoms & small serrated green leaves.
 */
export function createSakuraGrove(
  placements: SakuraTreePlacement[],
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const grove = new THREE.Group();

  interface TwigAnchor {
    pos: THREE.Vector3;
    dir: THREE.Vector3;
    radius: number;
    scale: number;
  }
  const twigAnchors: TwigAnchor[] = [];
  const fallenAnchorCenters: Array<{ x: number; y: number; z: number; scale: number }> = [];

  for (const spec of placements) {
    const rand = seededRand(spec.seed);
    const s = spec.scale;
    const treeGroup = new THREE.Group();
    treeGroup.position.set(spec.x, spec.y, spec.z);
    grove.add(treeGroup);

    fallenAnchorCenters.push({ x: spec.x, y: spec.y, z: spec.z, scale: s });

    // Surface spreading root flares gripping the mossy ground/planter
    for (let r = 0; r < 5; r++) {
      const ra = (r / 5) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const rootLen = (1.1 + rand() * 0.55) * s;
      const rootPts = [
        new THREE.Vector3(Math.cos(ra) * 0.18 * s, 0.45 * s, Math.sin(ra) * 0.18 * s),
        new THREE.Vector3(Math.cos(ra) * rootLen * 0.52, 0.18 * s, Math.sin(ra) * rootLen * 0.52),
        new THREE.Vector3(Math.cos(ra) * rootLen, -0.06, Math.sin(ra) * rootLen),
      ];
      const rootGeo = createOrganicBranchGeometry(rootPts, 0.19 * s, 0.045 * s, 7, 6);
      disposables.push(rootGeo);
      treeGroup.add(new THREE.Mesh(rootGeo, materials.treeBarkSakura));
    }

    // Main curved, gnarled organic trunk with flared base
    const leanX = (rand() - 0.5) * 1.15 * s;
    const leanZ = (rand() - 0.5) * 1.15 * s;
    const trunkH = (3.4 + rand() * 0.45) * s;
    const trunkTop = new THREE.Vector3(leanX, trunkH, leanZ);
    const trunkPts = [
      new THREE.Vector3(0, -0.05, 0),
      new THREE.Vector3(leanX * 0.28 + (rand() - 0.5) * 0.25 * s, trunkH * 0.34, leanZ * 0.24),
      new THREE.Vector3(leanX * 0.72, trunkH * 0.7, leanZ * 0.68 + (rand() - 0.5) * 0.25 * s),
      trunkTop,
    ];
    const trunkGeo = createOrganicBranchGeometry(trunkPts, 0.38 * s, 0.22 * s, 14, 9, 0.52);
    disposables.push(trunkGeo);
    treeGroup.add(new THREE.Mesh(trunkGeo, materials.treeBarkSakura));

    // 5 Primary spreading boughs -> 2-3 secondary limbs -> fine outer twigs
    const primaryCount = 5;
    for (let i = 0; i < primaryCount; i++) {
      const baseAngle = (i / primaryCount) * Math.PI * 2 + (rand() - 0.5) * 0.38;
      const reach = (2.8 + rand() * 1.15) * s;
      const rise = (2.1 + rand() * 1.25) * s;

      const pStart = trunkTop.clone().add(new THREE.Vector3(0, -0.25 * s, 0));
      const pMid = new THREE.Vector3(
        trunkTop.x + Math.cos(baseAngle) * reach * 0.52,
        trunkTop.y + rise * 0.68,
        trunkTop.z + Math.sin(baseAngle) * reach * 0.52,
      );
      const pEnd = new THREE.Vector3(
        trunkTop.x + Math.cos(baseAngle) * reach,
        trunkTop.y + rise,
        trunkTop.z + Math.sin(baseAngle) * reach,
      );

      const boughGeo = createOrganicBranchGeometry([pStart, pMid, pEnd], 0.19 * s, 0.075 * s, 10, 7);
      disposables.push(boughGeo);
      treeGroup.add(new THREE.Mesh(boughGeo, materials.treeBarkSakura));

      const worldEnd = pEnd.clone().add(treeGroup.position);
      twigAnchors.push({
        pos: worldEnd,
        dir: pEnd.clone().sub(pMid).normalize(),
        radius: 1.05 * s,
        scale: s,
      });

      // 3 Secondary limbs fanning out organically
      for (let j = 0; j < 3; j++) {
        const subAngle = baseAngle + (j - 1) * 0.58 + (rand() - 0.5) * 0.22;
        const subStart = pMid.clone().lerp(pEnd, 0.2 + j * 0.3);
        const subLen = (1.35 + rand() * 0.72) * s;
        const subMid = new THREE.Vector3(
          subStart.x + Math.cos(subAngle) * subLen * 0.52,
          subStart.y + (0.48 + rand() * 0.45) * s,
          subStart.z + Math.sin(subAngle) * subLen * 0.52,
        );
        const subEnd = new THREE.Vector3(
          subStart.x + Math.cos(subAngle) * subLen,
          subStart.y + (0.62 + rand() * 0.65) * s,
          subStart.z + Math.sin(subAngle) * subLen,
        );
        const subGeo = createOrganicBranchGeometry([subStart, subMid, subEnd], 0.085 * s, 0.028 * s, 7, 5);
        disposables.push(subGeo);
        treeGroup.add(new THREE.Mesh(subGeo, materials.treeBarkSakura));

        twigAnchors.push({
          pos: subEnd.clone().add(treeGroup.position),
          dir: subEnd.clone().sub(subMid).normalize(),
          radius: 0.92 * s,
          scale: s,
        });

        // 2 Fine tertiary outer twigs per secondary limb
        for (let t = 0; t < 2; t++) {
          const twigAngle = subAngle + (t === 0 ? -0.45 : 0.45) + (rand() - 0.5) * 0.25;
          const twigStart = subMid.clone().lerp(subEnd, 0.45 + t * 0.35);
          const twigLen = (0.75 + rand() * 0.48) * s;
          const twigEnd = new THREE.Vector3(
            twigStart.x + Math.cos(twigAngle) * twigLen,
            twigStart.y + (0.28 + rand() * 0.42) * s,
            twigStart.z + Math.sin(twigAngle) * twigLen,
          );
          const twigGeo = createOrganicBranchGeometry(
            [twigStart, twigStart.clone().lerp(twigEnd, 0.5).add(new THREE.Vector3(0, 0.14 * s, 0)), twigEnd],
            0.034 * s,
            0.012 * s,
            5,
            4,
          );
          disposables.push(twigGeo);
          treeGroup.add(new THREE.Mesh(twigGeo, materials.treeBarkSakura));

          twigAnchors.push({
            pos: twigEnd.clone().add(treeGroup.position),
            dir: twigEnd.clone().sub(twigStart).normalize(),
            radius: 0.78 * s,
            scale: s,
          });
        }
      }
    }

    // Upper central crown spire limb
    const crownEnd = new THREE.Vector3(
      trunkTop.x + (rand() - 0.5) * 0.5 * s,
      trunkTop.y + 2.85 * s,
      trunkTop.z + (rand() - 0.5) * 0.5 * s,
    );
    const crownGeo = createOrganicBranchGeometry(
      [trunkTop, trunkTop.clone().lerp(crownEnd, 0.5).add(new THREE.Vector3(0.25 * s, 0, -0.2 * s)), crownEnd],
      0.14 * s,
      0.04 * s,
      8,
      6,
    );
    disposables.push(crownGeo);
    treeGroup.add(new THREE.Mesh(crownGeo, materials.treeBarkSakura));
    twigAnchors.push({
      pos: crownEnd.clone().add(treeGroup.position),
      dir: new THREE.Vector3(0, 1, 0),
      radius: 1.15 * s,
      scale: s,
    });
  }

  // Build thousands of individual 5-petal sakura blossoms & serrated green leaves via InstancedMesh
  const blossomGeo = createFivePetalSakuraGeometry(0.21);
  const leafGeo = createSerratedLeafGeometry(0.28, 0.115);
  disposables.push(blossomGeo, leafGeo);

  const blossomsPerTwig = 18;
  const leavesPerTwig = 6;
  const groundScatteredBlossoms = placements.length * 30;
  const totalBlossoms = twigAnchors.length * blossomsPerTwig + groundScatteredBlossoms;
  const totalLeaves = twigAnchors.length * leavesPerTwig;

  const blossomInstanced = new THREE.InstancedMesh(
    blossomGeo,
    materials.sakuraBlossom,
    totalBlossoms,
  );
  const leafInstanced = new THREE.InstancedMesh(
    leafGeo,
    materials.sakuraLeaf,
    totalLeaves,
  );

  // Authentic Sakura blossom tints from lush blush cherry pink to delicate ivory white
  const blossomPalette = [
    new THREE.Color('#fff5f7'), // ivory blossom white
    new THREE.Color('#ffe0ec'), // soft pearl blush
    new THREE.Color('#ffc4dc'), // pale blush pink
    new THREE.Color('#ffa8cc'), // sakura rose blush
    new THREE.Color('#ff8eb9'), // warm cherry petal pink
    new THREE.Color('#ffd3e4'), // sunlit blossom cream
  ];
  const leafPalette = [
    new THREE.Color('#3f7340'),
    new THREE.Color('#4f8749'),
    new THREE.Color('#325f36'),
    new THREE.Color('#5e9652'),
  ];

  const rand = seededRand(5151);
  const dummy = new THREE.Object3D();
  let bIdx = 0;
  let lIdx = 0;

  for (const anchor of twigAnchors) {
    // Cluster individual 5-petal blossoms in airy, open sprays around each twig tip
    for (let k = 0; k < blossomsPerTwig; k++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      // Hollow airy shell distribution (leaves negative space so dark bark limbs remain visible!)
      const radial = anchor.radius * (0.28 + Math.pow(rand(), 0.55) * 0.78);
      const dx = Math.sin(phi) * Math.cos(theta) * radial;
      const dy = Math.cos(phi) * radial * 0.62;
      const dz = Math.sin(phi) * Math.sin(theta) * radial;

      dummy.position.set(anchor.pos.x + dx, anchor.pos.y + dy, anchor.pos.z + dz);
      dummy.rotation.set(
        (rand() - 0.5) * Math.PI * 1.4,
        rand() * Math.PI * 2,
        (rand() - 0.5) * Math.PI * 1.4,
      );
      const sc = (0.78 + rand() * 0.72) * anchor.scale;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      blossomInstanced.setMatrixAt(bIdx, dummy.matrix);
      blossomInstanced.setColorAt(bIdx, blossomPalette[Math.floor(rand() * blossomPalette.length)]);
      bIdx++;
    }

    // Interleave small serrated green leaves near the twig nodes
    for (let k = 0; k < leavesPerTwig; k++) {
      const theta = rand() * Math.PI * 2;
      const radial = anchor.radius * (0.15 + rand() * 0.68);
      dummy.position.set(
        anchor.pos.x + Math.cos(theta) * radial,
        anchor.pos.y + (rand() - 0.55) * anchor.radius * 0.52,
        anchor.pos.z + Math.sin(theta) * radial,
      );
      dummy.rotation.set(
        (rand() - 0.5) * 1.2,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 1.0,
      );
      const sc = (0.85 + rand() * 0.55) * anchor.scale;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      leafInstanced.setMatrixAt(lIdx, dummy.matrix);
      leafInstanced.setColorAt(lIdx, leafPalette[Math.floor(rand() * leafPalette.length)]);
      lIdx++;
    }
  }

  // Scattered fallen blossoms resting naturally on the grass/marble around tree roots
  for (const center of fallenAnchorCenters) {
    for (let p = 0; p < 30; p++) {
      const a = rand() * Math.PI * 2;
      const dist = (0.9 + rand() * 3.4) * center.scale;
      dummy.position.set(
        center.x + Math.cos(a) * dist,
        center.y + 0.04,
        center.z + Math.sin(a) * dist,
      );
      dummy.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI * 2, (rand() - 0.5) * 0.2);
      dummy.scale.setScalar(0.55 + rand() * 0.45);
      dummy.updateMatrix();
      blossomInstanced.setMatrixAt(bIdx, dummy.matrix);
      blossomInstanced.setColorAt(bIdx, blossomPalette[Math.floor(rand() * blossomPalette.length)]);
      bIdx++;
    }
  }

  blossomInstanced.instanceMatrix.needsUpdate = true;
  if (blossomInstanced.instanceColor) blossomInstanced.instanceColor.needsUpdate = true;
  blossomInstanced.computeBoundingSphere();

  leafInstanced.instanceMatrix.needsUpdate = true;
  if (leafInstanced.instanceColor) leafInstanced.instanceColor.needsUpdate = true;
  leafInstanced.computeBoundingSphere();

  grove.add(blossomInstanced, leafInstanced);
  return grove;
}

export interface WisteriaTreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  seed: number;
}

export interface WisteriaPergolaPlacement {
  x: number;
  y: number;
  z: number;
  width: number;
  length: number;
  height: number;
  rotationY: number;
  seed: number;
}

/**
 * Builds detailed multi-trunk weeping Wisteria trees AND traditional Japanese hanging
 * wisteria pergolas draped in cascading tapered racemes made of thousands of instanced
 * lavender, royal purple, and soft white florets mixed with delicate green foliage.
 */
export function createWisteriaGroveAndPergolas(
  trees: WisteriaTreePlacement[],
  pergolas: WisteriaPergolaPlacement[],
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): THREE.Group {
  const root = new THREE.Group();

  interface RacemeSpec {
    x: number;
    y: number;
    z: number;
    length: number;
    scale: number;
    seed: number;
  }
  const racemes: RacemeSpec[] = [];
  const leafSpots: Array<{ pos: THREE.Vector3; scale: number }> = [];

  // 1. Gnarled intertwined multi-stem Wisteria Trees
  for (const spec of trees) {
    const rand = seededRand(spec.seed);
    const s = spec.scale;
    const tGroup = new THREE.Group();
    tGroup.position.set(spec.x, spec.y, spec.z);
    root.add(tGroup);

    const trunkH = 3.9 * s;
    const trunkTop = new THREE.Vector3((rand() - 0.5) * 0.7 * s, trunkH, (rand() - 0.5) * 0.7 * s);

    // Flared creeping roots
    for (let r = 0; r < 4; r++) {
      const ra = (r / 4) * Math.PI * 2 + rand() * 0.6;
      const rLen = (1.1 + rand() * 0.4) * s;
      const rGeo = createOrganicBranchGeometry(
        [
          new THREE.Vector3(Math.cos(ra) * 0.16 * s, 0.42 * s, Math.sin(ra) * 0.16 * s),
          new THREE.Vector3(Math.cos(ra) * rLen * 0.55, 0.16 * s, Math.sin(ra) * rLen * 0.55),
          new THREE.Vector3(Math.cos(ra) * rLen, -0.05, Math.sin(ra) * rLen),
        ],
        0.16 * s,
        0.04 * s,
        6,
        5,
      );
      disposables.push(rGeo);
      tGroup.add(new THREE.Mesh(rGeo, materials.treeBarkWisteria));
    }

    // Two intertwined spiraling woody wisteria vines forming the gnarled trunk
    for (let strand = 0; strand < 2; strand++) {
      const phase = strand * Math.PI;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const spiralR = 0.24 * (1 - t * 0.4) * s;
        const a = t * Math.PI * 2.4 + phase;
        pts.push(
          new THREE.Vector3(
            trunkTop.x * t + Math.cos(a) * spiralR,
            -0.05 + t * (trunkH + 0.05),
            trunkTop.z * t + Math.sin(a) * spiralR,
          ),
        );
      }
      const stemGeo = createOrganicBranchGeometry(pts, 0.25 * s, 0.14 * s, 14, 7, 0.4);
      disposables.push(stemGeo);
      tGroup.add(new THREE.Mesh(stemGeo, materials.treeBarkWisteria));
    }

    // 6 Wide overarching umbrella boughs supporting cascading floral curtains
    const boughCount = 6;
    for (let i = 0; i < boughCount; i++) {
      const angle = (i / boughCount) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const reach = (3.4 + rand() * 1.1) * s;
      const archY = trunkH + (1.35 + rand() * 0.6) * s;
      const tipY = trunkH + (0.55 + rand() * 0.55) * s;

      const p1 = new THREE.Vector3(
        trunkTop.x + Math.cos(angle) * reach * 0.48,
        archY,
        trunkTop.z + Math.sin(angle) * reach * 0.48,
      );
      const p2 = new THREE.Vector3(
        trunkTop.x + Math.cos(angle) * reach,
        tipY,
        trunkTop.z + Math.sin(angle) * reach,
      );
      const boughPts = [trunkTop.clone().add(new THREE.Vector3(0, -0.2 * s, 0)), p1, p2];
      const boughGeo = createOrganicBranchGeometry(boughPts, 0.16 * s, 0.045 * s, 10, 6);
      disposables.push(boughGeo);
      tGroup.add(new THREE.Mesh(boughGeo, materials.treeBarkWisteria));

      const curve = new THREE.CatmullRomCurve3(boughPts);
      for (let r = 0; r < 6; r++) {
        const t = 0.25 + (r / 5) * 0.75;
        const pt = curve.getPointAt(t);
        const lateral = (rand() - 0.5) * 1.35 * s;
        const wx = spec.x + pt.x - Math.sin(angle) * lateral;
        const wy = spec.y + pt.y;
        const wz = spec.z + pt.z + Math.cos(angle) * lateral;

        racemes.push({
          x: wx,
          y: wy,
          z: wz,
          length: (1.6 + rand() * 1.4) * s,
          scale: s,
          seed: Math.floor(rand() * 99999),
        });
        leafSpots.push({ pos: new THREE.Vector3(wx, wy + 0.24 * s, wz), scale: s });
      }
    }
  }

  // 2. Ornate Hanging Japanese Wisteria Pergolas flanking the courtyard walks & ponds
  for (const p of pergolas) {
    const rand = seededRand(p.seed);
    const pGroup = new THREE.Group();
    pGroup.position.set(p.x, p.y, p.z);
    pGroup.rotation.y = p.rotationY;
    root.add(pGroup);

    const halfW = p.width * 0.5;
    const halfL = p.length * 0.5;
    const postGeo = new THREE.CylinderGeometry(0.11, 0.13, p.height, 12);
    const baseStoneGeo = new THREE.BoxGeometry(0.42, 0.34, 0.42);
    const collarGeo = new THREE.TorusGeometry(0.13, 0.025, 8, 16);
    collarGeo.rotateX(Math.PI / 2);
    const beamLongGeo = new THREE.BoxGeometry(0.18, 0.22, p.length + 0.9);
    const rafterGeo = new THREE.BoxGeometry(p.width + 1.0, 0.14, 0.14);
    const purlinGeo = new THREE.BoxGeometry(0.08, 0.08, p.length + 0.6);
    disposables.push(postGeo, baseStoneGeo, collarGeo, beamLongGeo, rafterGeo, purlinGeo);

    // 4 Corner posts with dark granite bases & gilded collar rings
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * halfW;
        const pz = sz * halfL;

        const stone = new THREE.Mesh(baseStoneGeo, materials.toriiDarkStone);
        stone.position.set(px, 0.17, pz);
        pGroup.add(stone);

        const post = new THREE.Mesh(postGeo, materials.pergolaTimber);
        post.position.set(px, p.height * 0.5, pz);
        pGroup.add(post);

        const ringBot = new THREE.Mesh(collarGeo, materials.gildedBronze);
        ringBot.position.set(px, 0.36, pz);
        pGroup.add(ringBot);

        const ringTop = new THREE.Mesh(collarGeo, materials.gildedBronze);
        ringTop.position.set(px, p.height - 0.16, pz);
        pGroup.add(ringTop);
      }

      // Main longitudinal header beams
      const longBeam = new THREE.Mesh(beamLongGeo, materials.pergolaTimber);
      longBeam.position.set(sx * halfW, p.height + 0.08, 0);
      pGroup.add(longBeam);
    }

    // Overhead cross rafters & delicate lattice purlins
    const rafterCount = 7;
    for (let i = 0; i < rafterCount; i++) {
      const zOff = -halfL - 0.2 + (i / (rafterCount - 1)) * (p.length + 0.4);
      const rafter = new THREE.Mesh(rafterGeo, materials.pergolaTimber);
      rafter.position.set(0, p.height + 0.24, zOff);
      pGroup.add(rafter);
    }
    for (let j = 0; j < 5; j++) {
      const xOff = -halfW + (j / 4) * p.width;
      const purlin = new THREE.Mesh(purlinGeo, materials.pergolaTimber);
      purlin.position.set(xOff, p.height + 0.34, 0);
      pGroup.add(purlin);
    }

    // Winding woody wisteria vine climbing one pergola post and spreading across the lattice
    const vinePts = [
      new THREE.Vector3(-halfW + 0.12, 0.2, -halfL + 0.12),
      new THREE.Vector3(-halfW - 0.16, p.height * 0.38, -halfL + 0.18),
      new THREE.Vector3(-halfW + 0.16, p.height * 0.72, -halfL - 0.14),
      new THREE.Vector3(-halfW + 0.2, p.height + 0.26, -halfL * 0.4),
      new THREE.Vector3(0.15, p.height + 0.32, 0),
      new THREE.Vector3(halfW * 0.65, p.height + 0.28, halfL * 0.7),
    ];
    const vineGeo = createOrganicBranchGeometry(vinePts, 0.14, 0.05, 16, 6);
    disposables.push(vineGeo);
    pGroup.add(new THREE.Mesh(vineGeo, materials.treeBarkWisteria));

    // Populate lush cascading wisteria racemes across the entire pergola ceiling
    const cosY = Math.cos(p.rotationY);
    const sinY = Math.sin(p.rotationY);
    const racemeRows = 5;
    const racemeCols = 10;
    for (let rx = 0; rx < racemeRows; rx++) {
      for (let rz = 0; rz < racemeCols; rz++) {
        const lx = -halfW * 0.94 + (rx / (racemeRows - 1)) * p.width * 0.94 + (rand() - 0.5) * 0.36;
        const lz = -halfL * 0.96 + (rz / (racemeCols - 1)) * p.length * 0.96 + (rand() - 0.5) * 0.36;
        const wx = p.x + lx * cosY + lz * sinY;
        const wz = p.z - lx * sinY + lz * cosY;
        const wy = p.y + p.height + 0.2;

        // Long dramatic cascading curtains along edges, lush canopy clearance over center walk
        const edgeFactor = Math.abs(lx) / Math.max(halfW, 0.5);
        const len = 1.45 + edgeFactor * 1.15 + rand() * 0.65;

        racemes.push({
          x: wx,
          y: wy,
          z: wz,
          length: len,
          scale: 1.08,
          seed: Math.floor(rand() * 99999),
        });
        leafSpots.push({ pos: new THREE.Vector3(wx, wy + 0.26, wz), scale: 1.15 });
      }
    }
  }

  // 3. Batch ALL cascading wisteria florets & delicate green foliage into 2 InstancedMeshes
  const floretGeo = createWisteriaFloretGeometry(0.195);
  const wLeafGeo = createSerratedLeafGeometry(0.32, 0.115);
  disposables.push(floretGeo, wLeafGeo);

  const floretsPerRaceme = 18;
  const leavesPerSpot = 6;
  const totalFlorets = racemes.length * floretsPerRaceme;
  const totalLeaves = leafSpots.length * leavesPerSpot;

  const floretInstanced = new THREE.InstancedMesh(
    floretGeo,
    materials.wisteriaBlossom,
    totalFlorets,
  );
  const wLeafInstanced = new THREE.InstancedMesh(
    wLeafGeo,
    materials.wisteriaLeaf,
    totalLeaves,
  );

  // Authentic cascading color gradient: deep royal purple top -> electric lavender mid -> soft white tip
  const colRoyal = new THREE.Color('#6b2ee6');
  const colLavender = new THREE.Color('#9f68ff');
  const colLilac = new THREE.Color('#d2b0ff');
  const colWhite = new THREE.Color('#faf2ff');
  const tmpColor = new THREE.Color();

  const leafColors = [
    new THREE.Color('#35693a'),
    new THREE.Color('#467e46'),
    new THREE.Color('#54904d'),
    new THREE.Color('#2a5631'),
  ];

  const dummy = new THREE.Object3D();
  const rand = seededRand(9021);
  let fIdx = 0;

  for (const raceme of racemes) {
    const swayDriftX = (rand() - 0.5) * 0.16;
    const swayDriftZ = (rand() - 0.5) * 0.16;
    for (let step = 0; step < floretsPerRaceme; step++) {
      const frac = step / (floretsPerRaceme - 1); // 0 = top near beam/bough, 1 = delicate tip
      const spiralA = step * 2.15 + raceme.seed;
      const clusterRadius = (1 - frac * 0.78) * 0.21 * raceme.scale;
      const dropY = raceme.y - frac * raceme.length;

      dummy.position.set(
        raceme.x + Math.cos(spiralA) * clusterRadius + swayDriftX * frac,
        dropY,
        raceme.z + Math.sin(spiralA) * clusterRadius + swayDriftZ * frac,
      );
      dummy.rotation.set(
        (rand() - 0.5) * 0.55,
        spiralA + rand() * 0.5,
        (rand() - 0.5) * 0.55,
      );
      // Gracefully tapered silhouette from lush upper florets to tiny bud tip
      const taper = (1.18 - frac * 0.62) * raceme.scale * (0.85 + rand() * 0.3);
      dummy.scale.set(taper, taper * 1.18, taper);
      dummy.updateMatrix();
      floretInstanced.setMatrixAt(fIdx, dummy.matrix);

      if (frac < 0.38) {
        tmpColor.copy(colRoyal).lerp(colLavender, frac / 0.38);
      } else if (frac < 0.75) {
        tmpColor.copy(colLavender).lerp(colLilac, (frac - 0.38) / 0.37);
      } else {
        tmpColor.copy(colLilac).lerp(colWhite, (frac - 0.75) / 0.25);
      }
      floretInstanced.setColorAt(fIdx, tmpColor);
      fIdx++;
    }
  }

  let lIdx = 0;
  for (const spot of leafSpots) {
    for (let k = 0; k < leavesPerSpot; k++) {
      const a = (k / leavesPerSpot) * Math.PI * 2 + rand() * 0.6;
      const r = (0.12 + rand() * 0.55) * spot.scale;
      dummy.position.set(
        spot.pos.x + Math.cos(a) * r,
        spot.pos.y + (rand() - 0.4) * 0.35,
        spot.pos.z + Math.sin(a) * r,
      );
      dummy.rotation.set(
        0.15 + (rand() - 0.5) * 0.7,
        a,
        (rand() - 0.5) * 0.5,
      );
      dummy.scale.setScalar((0.85 + rand() * 0.55) * spot.scale);
      dummy.updateMatrix();
      wLeafInstanced.setMatrixAt(lIdx, dummy.matrix);
      wLeafInstanced.setColorAt(lIdx, leafColors[Math.floor(rand() * leafColors.length)]);
      lIdx++;
    }
  }

  floretInstanced.instanceMatrix.needsUpdate = true;
  if (floretInstanced.instanceColor) floretInstanced.instanceColor.needsUpdate = true;
  floretInstanced.computeBoundingSphere();

  wLeafInstanced.instanceMatrix.needsUpdate = true;
  if (wLeafInstanced.instanceColor) wLeafInstanced.instanceColor.needsUpdate = true;
  wLeafInstanced.computeBoundingSphere();

  root.add(floretInstanced, wLeafInstanced);
  return root;
}

export interface FallingPetalsRig {
  mesh: THREE.InstancedMesh;
  update: (time: number, dt: number) => void;
}

interface PetalParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  spinSpeed: number;
  scale: number;
}

// Pre-allocated module-scope dummy for zero-GC animation updates
const _petalDummy = new THREE.Object3D();

/**
 * Gently drifting falling sakura petals floating across the entire Torii courtyard & ponds.
 */
export function createFallingSakuraPetals(
  count: number,
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): FallingPetalsRig {
  const petalGeo = createSinglePetalGeometry(0.11, 0.072);
  disposables.push(petalGeo);

  const mesh = new THREE.InstancedMesh(petalGeo, materials.fallingPetal, count);
  mesh.frustumCulled = false;

  const rand = seededRand(4411);
  const particles: PetalParticle[] = [];
  const colors = [
    new THREE.Color('#fff7f9'),
    new THREE.Color('#ffd6e5'),
    new THREE.Color('#ffb8d2'),
    new THREE.Color('#ffe5ee'),
  ];

  for (let i = 0; i < count; i++) {
    const p: PetalParticle = {
      x: (rand() - 0.5) * 46,
      y: 0.4 + rand() * 11.5,
      z: -16 + rand() * 54,
      vx: 0.32 + rand() * 0.35,
      vy: -(0.34 + rand() * 0.28),
      vz: 0.14 + (rand() - 0.5) * 0.35,
      phase: rand() * Math.PI * 2,
      spinSpeed: 1.2 + rand() * 1.8,
      scale: 0.8 + rand() * 0.75,
    };
    particles.push(p);
    mesh.setColorAt(i, colors[Math.floor(rand() * colors.length)]);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const update = (time: number, dt: number) => {
    const safeDt = Math.min(0.08, Math.max(0.001, dt));
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += (p.vx + Math.sin(time * 0.85 + p.phase) * 0.45) * safeDt;
      p.y += p.vy * safeDt;
      p.z += (p.vz + Math.cos(time * 0.72 + p.phase * 1.3) * 0.38) * safeDt;

      // Wrap seamlessly back up into the canopy breeze when reaching ground/water
      if (p.y < 0.15) {
        p.y = 9.5 + (i % 7) * 0.45;
        p.x = ((i * 19.3) % 44) - 22;
        p.z = ((i * 23.7) % 52) - 16;
      }
      if (p.x > 25) p.x -= 50;
      if (p.z > 40) p.z -= 56;

      _petalDummy.position.set(p.x, p.y, p.z);
      _petalDummy.rotation.set(
        time * p.spinSpeed + p.phase,
        time * p.spinSpeed * 0.65 + p.phase,
        Math.sin(time * 1.6 + p.phase) * 0.85,
      );
      _petalDummy.scale.setScalar(p.scale);
      _petalDummy.updateMatrix();
      mesh.setMatrixAt(i, _petalDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };

  // Seed initial matrices immediately so frame 0 looks alive
  update(0, 0.016);

  return { mesh, update };
}
