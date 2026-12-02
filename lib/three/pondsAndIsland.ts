import * as THREE from 'three';
import {
  SANCTUARY_DIMS,
  computeIslandRimRadius,
  computeIslandUndersideTaper,
} from '@/lib/architectureConfig';
import type { SanctuaryMaterials } from './materials';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface FloatingIslandRig {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

interface FloatingShardRecord {
  mesh: THREE.Mesh;
  baseY: number;
  bobAmp: number;
  bobSpeed: number;
  phase: number;
  rotSpeedX: number;
  rotSpeedY: number;
}

/**
 * Builds the dramatic Floating Cosmic Island suspended in deep space:
 * - Craggy, tapered dark basalt & granite cliff underside with layered rock strata & vertex AO
 * - Mossy cliff ledges, hanging twisted roots dangling into space
 * - 18 smaller detached rock shards slowly floating & bobbing beneath and around the island
 * - Terraced grass rim, 2 serene raked Japanese Zen stone gardens with mossy rock triads
 * - 2 animated misty waterfalls spilling off the island edge into the cosmic void
 */
export function createFloatingCosmicIsland(
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): FloatingIslandRig {
  const group = new THREE.Group();
  const extraMaterials: THREE.Material[] = [];
  const rand = seededRand(7123);

  // ============================================================================
  // 1. CRAGGY TAPERED BASALT & GRANITE CLIFF UNDERSIDE (LAYERED STRATA + AO)
  // ============================================================================
  const radialSegs = 64;
  const depthSegs = 22;
  const maxDepth = SANCTUARY_DIMS.islandDepth;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let row = 0; row <= depthSegs; row++) {
    const v = row / depthSegs; // 0 = upper rocky cliff rim, 1 = deep spire tip in void
    // Non-linear vertical drop creates dramatic sheer upper cliffs tapering into craggy spire
    const y = -0.25 - Math.pow(v, 1.18) * maxDepth;

    for (let col = 0; col <= radialSegs; col++) {
      const u = col / radialSegs;
      const theta = u * Math.PI * 2;
      const rimR = computeIslandRimRadius(theta);
      const taper = computeIslandUndersideTaper(v, theta);
      const strataJut = Math.sin(v * Math.PI * 11 + Math.cos(theta * 5) * 0.9) * 1.15 * (1 - v);
      const r = Math.max(0.4, rimR * taper + strataJut);

      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      positions.push(x, y, z);
      uvs.push(u * 4, v * 3);

      // Vertex-color AO: upper basalt strata lighter slate with subtle violet cosmic bounce,
      // crevices and deep tip darker obsidian basalt
      const strataLit = 0.5 + 0.5 * Math.sin(v * Math.PI * 11 + Math.cos(theta * 5) * 0.9);
      const depthShade = 0.34 + (1 - v) * 0.52;
      const shade = depthShade * (0.72 + strataLit * 0.35);
      // Slight mossy tint near top rim, faint violet shadow in deep crevices
      const mossMix = Math.max(0, 1 - v * 5.2) * 0.28;
      colors.push(
        Math.min(1, shade * (0.94 - mossMix * 0.2)),
        Math.min(1, shade * (0.95 + mossMix * 0.32)),
        Math.min(1, shade * (1.06 - mossMix * 0.15)),
      );
    }
  }

  for (let row = 0; row < depthSegs; row++) {
    for (let col = 0; col < radialSegs; col++) {
      const a = row * (radialSegs + 1) + col;
      const b = a + 1;
      const c = a + (radialSegs + 1);
      const d = c + 1;
      // Outward-facing winding
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const cliffGeo = new THREE.BufferGeometry();
  cliffGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  cliffGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  cliffGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cliffGeo.setIndex(indices);
  cliffGeo.computeVertexNormals();
  disposables.push(cliffGeo);

  const cliffMesh = new THREE.Mesh(cliffGeo, materials.basaltCliff);
  cliffMesh.receiveShadow = true;
  cliffMesh.castShadow = true;
  group.add(cliffMesh);

  // ============================================================================
  // 2. TERRACED ISLAND GRASS RIM BLENDING COURTYARD INTO CRAGGY CLIFF EDGE
  // ============================================================================
  const topShape = new THREE.Shape();
  for (let i = 0; i <= 64; i++) {
    const theta = (i / 64) * Math.PI * 2;
    const r = computeIslandRimRadius(theta) - 0.35;
    const px = Math.cos(theta) * r;
    const py = Math.sin(theta) * r;
    if (i === 0) topShape.moveTo(px, py);
    else topShape.lineTo(px, py);
  }
  topShape.closePath();

  // Cut clean recessed lagoon opening in the top grass slab so the sunken pond basin,
  // river pebbles, and swimming koi are never occluded by terrain!
  const pondCutout = new THREE.Path();
  const cutoutZ = 20.4;
  for (let i = 0; i <= 56; i++) {
    const a = (i / 56) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const hx = cosA * 15.65;
    const waist = 0.56 + 0.44 * Math.pow(Math.abs(cosA), 1.35);
    const lobeBulge = 1.0 + 0.14 * Math.sin(a * 3 + 0.4);
    const hz = cutoutZ + sinA * 6.65 * waist * lobeBulge;
    if (i === 0) pondCutout.moveTo(hx, hz);
    else pondCutout.lineTo(hx, hz);
  }
  pondCutout.closePath();
  topShape.holes.push(pondCutout);

  const islandTopGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.25,
    bevelSegments: 2,
  });
  islandTopGeo.rotateX(Math.PI / 2);
  // Compute clean planar world UVs for lush grass tiling
  const topPos = islandTopGeo.attributes.position;
  const topUv = new Float32Array(topPos.count * 2);
  for (let i = 0; i < topPos.count; i++) {
    topUv[i * 2] = topPos.getX(i) * 0.045;
    topUv[i * 2 + 1] = topPos.getZ(i) * 0.045;
  }
  islandTopGeo.setAttribute('uv', new THREE.BufferAttribute(topUv, 2));
  islandTopGeo.computeVertexNormals();
  disposables.push(islandTopGeo);

  const islandTopMesh = new THREE.Mesh(islandTopGeo, materials.islandGrass);
  islandTopMesh.position.y = -0.14;
  islandTopMesh.receiveShadow = true;
  group.add(islandTopMesh);

  // ============================================================================
  // 3. TWO SERENE RAKED JAPANESE ZEN STONE GARDENS ON EAST & WEST TERRACES
  // ============================================================================
  const zenBedGeo = new THREE.CylinderGeometry(8.6, 8.9, 0.22, 28);
  const zenCurbGeo = new THREE.TorusGeometry(8.75, 0.2, 8, 36);
  zenCurbGeo.rotateX(Math.PI / 2);
  const zenRockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  // Sculpt zen rock facets organically
  const zrPos = zenRockGeo.attributes.position;
  for (let i = 0; i < zrPos.count; i++) {
    const x = zrPos.getX(i);
    const y = zrPos.getY(i);
    const z = zrPos.getZ(i);
    const warp = 1 + Math.sin(x * 3.1 + y * 2.4) * 0.22 + Math.cos(z * 3.7) * 0.16;
    zrPos.setXYZ(i, x * warp, y * 0.72 * warp, z * warp);
  }
  zenRockGeo.computeVertexNormals();
  disposables.push(zenBedGeo, zenCurbGeo, zenRockGeo);

  for (const side of [-1, 1]) {
    const zenGroup = new THREE.Group();
    zenGroup.position.set(side * 28.5, -0.04, 1.5);

    const gravel = new THREE.Mesh(zenBedGeo, materials.zenGravel);
    gravel.scale.set(0.85, 1, 1.38);
    gravel.receiveShadow = true;
    zenGroup.add(gravel);

    const curb = new THREE.Mesh(zenCurbGeo, materials.toriiDarkStone);
    curb.scale.set(0.85, 1, 1.38);
    curb.position.y = 0.08;
    zenGroup.add(curb);

    // Traditional Sanzon-seki (3-stone mossy zen triad arrangement)
    const rockSpecs = [
      { x: 0, z: -1.4, sx: 1.55, sy: 1.9, sz: 1.25 },
      { x: side * 1.85, z: 0.4, sx: 1.1, sy: 1.15, sz: 0.95 },
      { x: -side * 1.45, z: 1.85, sx: 0.95, sy: 0.85, sz: 1.1 },
      { x: side * 0.65, z: 4.8, sx: 1.2, sy: 0.9, sz: 1.0 },
    ];
    rockSpecs.forEach((rs) => {
      const rock = new THREE.Mesh(zenRockGeo, materials.mossyRock);
      rock.position.set(rs.x, rs.sy * 0.38, rs.z);
      rock.scale.set(rs.sx, rs.sy, rs.sz);
      rock.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
      rock.castShadow = true;
      rock.receiveShadow = true;
      zenGroup.add(rock);
    });

    group.add(zenGroup);
  }

  // ============================================================================
  // 4. RUGGED CLIFF-RIM MOSSY BOULDERS & HANGING TWISTED ROOTS
  // ============================================================================
  const boulderCount = 46;
  const boulderInst = new THREE.InstancedMesh(zenRockGeo, materials.mossyRock, boulderCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < boulderCount; i++) {
    const theta = (i / boulderCount) * Math.PI * 2 + (rand() - 0.5) * 0.1;
    // Leave clean opening right in front of the Torii ceremonial promontory
    if (Math.abs(theta - Math.PI * 0.5) < 0.22) {
      dummy.position.set(0, -100, 0);
      dummy.scale.setScalar(0.01);
      dummy.updateMatrix();
      boulderInst.setMatrixAt(i, dummy.matrix);
      continue;
    }
    const r = computeIslandRimRadius(theta) - (1.0 + rand() * 2.2);
    const bx = Math.cos(theta) * r;
    const bz = Math.sin(theta) * r;
    const sx = 1.4 + rand() * 2.2;
    const sy = 0.8 + rand() * 1.6;
    const sz = 1.3 + rand() * 2.0;

    dummy.position.set(bx, -0.35 + sy * 0.36, bz);
    dummy.rotation.set(rand() * 0.5, rand() * Math.PI * 2, rand() * 0.5);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(i, dummy.matrix);
  }
  boulderInst.instanceMatrix.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  group.add(boulderInst);

  // Hanging twisted woody roots dangling off the overhanging basalt cliffs into deep space
  for (let i = 0; i < 16; i++) {
    const theta = (i / 16) * Math.PI * 2 + rand() * 0.3;
    const rimR = computeIslandRimRadius(theta);
    const startR = rimR * (0.86 + rand() * 0.12);
    const sx = Math.cos(theta) * startR;
    const sz = Math.sin(theta) * startR;
    const dropLen = 6.5 + rand() * 10.5;

    const pts = [
      new THREE.Vector3(sx, -1.2, sz),
      new THREE.Vector3(sx * 0.98 + (rand() - 0.5) * 1.6, -1.2 - dropLen * 0.35, sz * 0.98 + (rand() - 0.5) * 1.6),
      new THREE.Vector3(sx * 0.95 + (rand() - 0.5) * 2.2, -1.2 - dropLen * 0.72, sz * 0.95 + (rand() - 0.5) * 2.2),
      new THREE.Vector3(sx * 0.94 + (rand() - 0.5) * 1.8, -1.2 - dropLen, sz * 0.94 + (rand() - 0.5) * 1.8),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const rootGeo = new THREE.TubeGeometry(curve, 12, 0.16, 5, false);
    // Taper root smoothly to wispy tip
    const rPos = rootGeo.attributes.position;
    const ctr = new THREE.Vector3();
    const vtx = new THREE.Vector3();
    for (let ring = 0; ring <= 12; ring++) {
      const t = ring / 12;
      const sc = 1.0 - t * 0.85;
      curve.getPointAt(t, ctr);
      for (let j = 0; j <= 5; j++) {
        const idx = ring * 6 + j;
        vtx.fromBufferAttribute(rPos, idx);
        vtx.sub(ctr).multiplyScalar(sc).add(ctr);
        rPos.setXYZ(idx, vtx.x, vtx.y, vtx.z);
      }
    }
    rootGeo.computeVertexNormals();
    disposables.push(rootGeo);
    group.add(new THREE.Mesh(rootGeo, materials.treeBarkSakura));
  }

  // ============================================================================
  // 5. DETACHED FLOATING BASALT ROCK SHARDS SLOWLY BOBBING IN SPACE
  // ============================================================================
  const shardGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const sPos = shardGeo.attributes.position;
  const sCols = new Float32Array(sPos.count * 3);
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    // Sculpt jagged inverted-spire shard silhouette
    const sharpen = y < 0 ? 1.0 + Math.abs(y) * 0.85 : 0.75;
    const crag = 1 + Math.sin(x * 4.5 + z * 3.2) * 0.22;
    sPos.setXYZ(i, x * crag, y * sharpen, z * crag);
    const shade = 0.42 + (y + 1) * 0.28;
    sCols[i * 3] = shade * 0.92;
    sCols[i * 3 + 1] = shade * 0.94;
    sCols[i * 3 + 2] = shade * 1.1;
  }
  shardGeo.setAttribute('color', new THREE.BufferAttribute(sCols, 3));
  shardGeo.computeVertexNormals();
  disposables.push(shardGeo);

  const shards: FloatingShardRecord[] = [];
  for (let i = 0; i < 18; i++) {
    const theta = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const isUnder = i % 3 === 0;
    const dist = isUnder
      ? 10 + rand() * 24
      : computeIslandRimRadius(theta) + 6 + rand() * 16;
    const baseY = isUnder ? -34 - rand() * 18 : -6 - rand() * 26;

    const shard = new THREE.Mesh(shardGeo, materials.basaltCliff);
    shard.position.set(Math.cos(theta) * dist, baseY, Math.sin(theta) * dist);
    const sx = 1.4 + rand() * 3.1;
    const sy = 2.0 + rand() * 4.6;
    const sz = 1.4 + rand() * 3.0;
    shard.scale.set(sx, sy, sz);
    shard.rotation.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.6);
    group.add(shard);

    shards.push({
      mesh: shard,
      baseY,
      bobAmp: 0.45 + rand() * 0.75,
      bobSpeed: 0.32 + rand() * 0.35,
      phase: rand() * Math.PI * 2,
      rotSpeedX: (rand() - 0.5) * 0.04,
      rotSpeedY: (rand() - 0.5) * 0.07,
    });
  }

  // ============================================================================
  // 6. THIN MISTY WATERFALLS SPILLING OFF THE FLOATING ISLAND EDGE INTO THE VOID
  // ============================================================================
  const waterfallUniforms = {
    uTime: { value: 0 },
  };
  const waterfallMat = new THREE.ShaderMaterial({
    uniforms: waterfallUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uTime;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // vUv.y = 1 at lip, 0 deep in cosmic void
        float flow1 = noise(vec2(vUv.x * 14.0, vUv.y * 10.0 + uTime * 2.6));
        float flow2 = noise(vec2(vUv.x * 26.0 + 3.1, vUv.y * 18.0 + uTime * 4.1));
        float streaks = smoothstep(0.28, 0.84, flow1 * 0.65 + flow2 * 0.45);

        // Soft side feathering and gradual mist dissipation into deep space
        float sideFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float bottomMist = smoothstep(0.0, 0.42, vUv.y);
        float lipFoam = smoothstep(0.86, 1.0, vUv.y) * 0.65;

        // Water tint catches cosmic lavender-teal light & white spray foam
        vec3 waterTeal = vec3(0.36, 0.62, 0.78);
        vec3 cosmicTint = vec3(0.68, 0.56, 0.92);
        vec3 foamWhite = vec3(0.96, 0.96, 1.0);

        vec3 col = mix(waterTeal, cosmicTint, 1.0 - vUv.y);
        col = mix(col, foamWhite, clamp(streaks * 0.72 + lipFoam, 0.0, 1.0));

        float alpha = (0.38 + streaks * 0.46 + lipFoam * 0.35) * sideFade * bottomMist;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
      }
    `,
  });
  extraMaterials.push(waterfallMat);

  const mistUniforms = { uTime: { value: 0 } };
  const mistMat = new THREE.ShaderMaterial({
    uniforms: mistUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float d = length(p);
        float puff = exp(-d * d * 2.8) * (0.65 + 0.35 * sin(vUv.x * 8.0 + uTime * 0.9));
        vec3 col = mix(vec3(0.68, 0.64, 0.88), vec3(0.95, 0.96, 1.0), puff);
        gl_FragColor = vec4(col, puff * 0.36);
      }
    `,
  });
  extraMaterials.push(mistMat);

  // Build 2 sculpted arcing waterfall spillways on West & East front-flank cliff rims
  const waterfallAngles = [Math.PI * 0.27, Math.PI * 0.73];
  const mistGeo = new THREE.PlaneGeometry(6.8, 9.5);
  disposables.push(mistGeo);

  for (const wfAngle of waterfallAngles) {
    const rimR = computeIslandRimRadius(wfAngle);
    const dirX = Math.cos(wfAngle);
    const dirZ = Math.sin(wfAngle);
    const perpX = -dirZ;
    const perpZ = dirX;

    // Curved ribbon geometry arcing smoothly over the cliff lip and dropping 34m into the void
    const wfSegsY = 20;
    const wfHalfW = 1.65;
    const wfPositions: number[] = [];
    const wfUvs: number[] = [];
    const wfIndices: number[] = [];

    for (let i = 0; i <= wfSegsY; i++) {
      const t = i / wfSegsY; // 0 = lip, 1 = deep void mist
      const outPush = Math.sin(Math.min(1, t * 2.5) * Math.PI * 0.5) * 2.8 + t * 1.4;
      const curR = rimR - 0.6 + outPush;
      const curY = -0.15 - Math.pow(t, 1.65) * 34.0;
      const spread = 1.0 + t * 0.55;

      const cx = dirX * curR;
      const cz = dirZ * curR;
      wfPositions.push(
        cx - perpX * wfHalfW * spread, curY, cz - perpZ * wfHalfW * spread,
        cx + perpX * wfHalfW * spread, curY, cz + perpZ * wfHalfW * spread,
      );
      wfUvs.push(0, 1 - t, 1, 1 - t);
    }
    for (let i = 0; i < wfSegsY; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      wfIndices.push(a, c, b, b, c, d);
    }

    const wfGeo = new THREE.BufferGeometry();
    wfGeo.setAttribute('position', new THREE.Float32BufferAttribute(wfPositions, 3));
    wfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wfUvs, 2));
    wfGeo.setIndex(wfIndices);
    wfGeo.computeVertexNormals();
    disposables.push(wfGeo);

    const wfMesh = new THREE.Mesh(wfGeo, waterfallMat);
    wfMesh.renderOrder = 5;
    group.add(wfMesh);

    // Misty spray cloud hanging at the waterfall lip & mid-drop
    const mist = new THREE.Mesh(mistGeo, mistMat);
    mist.position.set(dirX * (rimR + 2.2), -7.5, dirZ * (rimR + 2.2));
    mist.rotation.y = Math.atan2(dirX, dirZ);
    mist.renderOrder = 6;
    group.add(mist);
  }

  const update = (time: number) => {
    waterfallUniforms.uTime.value = time;
    mistUniforms.uTime.value = time;
    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      s.mesh.position.y = s.baseY + Math.sin(time * s.bobSpeed + s.phase) * s.bobAmp;
      s.mesh.rotation.y += s.rotSpeedY * 0.016;
    }
  };

  const dispose = () => {
    extraMaterials.forEach((m) => m.dispose());
  };

  return { group, update, dispose };
}

export interface ReflectionPondsRig {
  group: THREE.Group;
  setAtmosphere: (blackHoleIntensity: number, sunHex: string, skyHex: string) => void;
  update: (time: number) => void;
  dispose: () => void;
}

interface KoiSwimmer {
  group: THREE.Group;
  tail: THREE.Mesh;
  centerX: number;
  centerZ: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  dir: number;
  depthY: number;
}

/**
 * Builds sculpted recessed reflection ponds flanking the central walkway & connected under
 * an arched white-marble & gilded-bronze footbridge:
 * - Custom animated GLSL water shader (multi-layered ripples, Fresnel reflections of shrine,
 *   lanterns & purple-gold black hole overhead, depth-based dark teal/indigo water absorption)
 * - Visible river-pebble bed (InstancedMesh) & mossy natural border stones
 * - Floating notched lily pads & multi-petal pink/white lotus flowers
 * - 10 slowly swimming animated koi fish with sinusoidal tail motion
 */
export function createReflectionPondsAndBridge(
  materials: SanctuaryMaterials,
  disposables: THREE.BufferGeometry[],
): ReflectionPondsRig {
  const group = new THREE.Group();
  const extraMaterials: THREE.Material[] = [];
  const rand = seededRand(3347);

  // ============================================================================
  // 1. SCULPTED RECESSED POND BASIN (CONNECTED LAGOON CURVING UNDER FOOTBRIDGE)
  // ============================================================================
  // Organic twin-lobed reflection lagoon spanning across z = 14.5..26.5, x = -16.5..16.5
  // with a graceful waist at x = 0 beneath the arched stone-and-gold footbridge!
  const lagoonShape = new THREE.Shape();
  const samplePondOutline = (angle: number): [number, number] => {
    // Peanut / figure-eight sacred garden pond silhouette: wide symmetrical wings, slender waist under bridge
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const x = cosA * 15.8;
    const waist = 0.56 + 0.44 * Math.pow(Math.abs(cosA), 1.35);
    const lobeBulge = 1.0 + 0.14 * Math.sin(angle * 3 + 0.4);
    const z = sinA * 6.8 * waist * lobeBulge;
    return [x, z];
  };

  const outlineSteps = 72;
  for (let i = 0; i <= outlineSteps; i++) {
    const a = (i / outlineSteps) * Math.PI * 2;
    const [px, pz] = samplePondOutline(a);
    if (i === 0) lagoonShape.moveTo(px, pz);
    else lagoonShape.lineTo(px, pz);
  }
  lagoonShape.closePath();

  const pondCenterZ = 20.4;
  const waterSurfaceY = 0.08;
  const basinFloorY = -0.62;

  // Recessed dark carved pond floor basin
  const basinFloorGeo = new THREE.ShapeGeometry(lagoonShape, 48);
  basinFloorGeo.rotateX(Math.PI / 2);
  disposables.push(basinFloorGeo);

  const basinFloor = new THREE.Mesh(basinFloorGeo, materials.pondBedStone);
  basinFloor.position.set(0, basinFloorY, pondCenterZ);
  basinFloor.receiveShadow = true;
  group.add(basinFloor);

  // Recessed pond basin wall collar (curved stone wall rising from basinFloorY up to courtyard +0.18)
  const wallPositions: number[] = [];
  const wallUvs: number[] = [];
  const wallIndices: number[] = [];
  for (let i = 0; i <= outlineSteps; i++) {
    const a = (i / outlineSteps) * Math.PI * 2;
    const [px, pz] = samplePondOutline(a);
    // Slight inward slope toward deep center
    wallPositions.push(
      px * 0.94, basinFloorY, pz * 0.94,
      px * 1.01, 0.22, pz * 1.01,
    );
    wallUvs.push(i / outlineSteps * 10, 0, i / outlineSteps * 10, 1);
  }
  for (let i = 0; i < outlineSteps; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    wallIndices.push(a, b, d, a, d, c);
  }
  const basinWallGeo = new THREE.BufferGeometry();
  basinWallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPositions, 3));
  basinWallGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wallUvs, 2));
  basinWallGeo.setIndex(wallIndices);
  basinWallGeo.computeVertexNormals();
  disposables.push(basinWallGeo);

  const basinWall = new THREE.Mesh(basinWallGeo, materials.pondBedStone);
  basinWall.position.z = pondCenterZ;
  group.add(basinWall);

  // Sculpted white marble inner lip rim around the reflection pond
  const rimPts: THREE.Vector3[] = [];
  for (let i = 0; i < outlineSteps; i++) {
    const a = (i / outlineSteps) * Math.PI * 2;
    const [px, pz] = samplePondOutline(a);
    rimPts.push(new THREE.Vector3(px * 1.01, 0.2, pz * 1.01 + pondCenterZ));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
  const rimGeo = new THREE.TubeGeometry(rimCurve, 84, 0.22, 8, true);
  disposables.push(rimGeo);
  const rimMesh = new THREE.Mesh(rimGeo, materials.marbleTrim);
  rimMesh.receiveShadow = true;
  group.add(rimMesh);

  // ============================================================================
  // 2. VISIBLE RIVER-PEBBLE BED & MOSSY NATURAL BORDER STONES (INSTANCED)
  // ============================================================================
  const pebbleGeo = new THREE.IcosahedronGeometry(0.18, 1);
  pebbleGeo.scale(1.2, 0.48, 0.95);
  disposables.push(pebbleGeo);

  const pebbleCount = 520;
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, materials.riverPebble, pebbleCount);
  const pebblePalette = [
    new THREE.Color('#475257'),
    new THREE.Color('#666258'),
    new THREE.Color('#34454a'),
    new THREE.Color('#807563'),
    new THREE.Color('#2c393d'),
    new THREE.Color('#5a6b5e'),
  ];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < pebbleCount; i++) {
    const angle = rand() * Math.PI * 2;
    const radialFrac = Math.pow(rand(), 0.52) * 0.92;
    const [ox, oz] = samplePondOutline(angle);
    const px = ox * radialFrac;
    const pz = pondCenterZ + oz * radialFrac;

    dummy.position.set(px, basinFloorY + 0.05 + (1 - radialFrac) * -0.02, pz);
    dummy.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35);
    const s = 0.6 + rand() * 1.35;
    dummy.scale.set(s, s * (0.7 + rand() * 0.4), s * (0.8 + rand() * 0.4));
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
    pebbleInst.setColorAt(i, pebblePalette[Math.floor(rand() * pebblePalette.length)]);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  pebbleInst.computeBoundingSphere();
  group.add(pebbleInst);

  // Natural mossy border stones clustering organically along the sculpted pond edge
  const borderRockGeo = new THREE.DodecahedronGeometry(0.55, 1);
  borderRockGeo.scale(1.2, 0.65, 1.0);
  disposables.push(borderRockGeo);

  const borderRockPositions: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }> = [];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    const [ox, oz] = samplePondOutline(a);
    // Keep clear of the central arched bridge abutments (|x| < 3.5)
    if (Math.abs(ox) < 3.6) continue;
    borderRockPositions.push({
      x: ox * (1.02 + rand() * 0.05),
      y: 0.16 + rand() * 0.18,
      z: pondCenterZ + oz * (1.02 + rand() * 0.05),
      sx: 0.75 + rand() * 1.25,
      sy: 0.65 + rand() * 0.95,
      sz: 0.75 + rand() * 1.15,
      ry: rand() * Math.PI * 2,
    });
  }
  const borderRockInst = new THREE.InstancedMesh(
    borderRockGeo,
    materials.mossyRock,
    borderRockPositions.length,
  );
  borderRockPositions.forEach((br, idx) => {
    dummy.position.set(br.x, br.y, br.z);
    dummy.rotation.set((rand() - 0.5) * 0.3, br.ry, (rand() - 0.5) * 0.3);
    dummy.scale.set(br.sx, br.sy, br.sz);
    dummy.updateMatrix();
    borderRockInst.setMatrixAt(idx, dummy.matrix);
  });
  borderRockInst.instanceMatrix.needsUpdate = true;
  borderRockInst.computeBoundingSphere();
  group.add(borderRockInst);

  // ============================================================================
  // 3. CUSTOM ANIMATED GLSL WATER SHADER (RIPPLES, FRESNEL & DEPTH ABSORPTION)
  // ============================================================================
  const waterGeo = new THREE.ShapeGeometry(lagoonShape, 56);
  waterGeo.rotateX(Math.PI / 2);
  // Store normalized radial edge distance in UV for realistic shallow-to-deep absorption
  const wPos = waterGeo.attributes.position;
  const wUv = new Float32Array(wPos.count * 2);
  for (let i = 0; i < wPos.count; i++) {
    const wx = wPos.getX(i);
    const wz = wPos.getZ(i);
    wUv[i * 2] = wx / 16.0;
    wUv[i * 2 + 1] = wz / 7.2;
  }
  waterGeo.setAttribute('uv', new THREE.BufferAttribute(wUv, 2));
  disposables.push(waterGeo);

  const waterUniforms = {
    uTime: { value: 0 },
    uBlackHoleIntensity: { value: 1.12 },
    uSunColor: { value: new THREE.Color('#ffe2b5') },
    uSkyColor: { value: new THREE.Color('#130b24') },
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vPondUv;
      void main() {
        vPondUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uTime;
      uniform float uBlackHoleIntensity;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;

      varying vec3 vWorldPos;
      varying vec2 vPondUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      // Multi-layered gentle surface ripples + subtle concentric koi/lotus rings
      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 1.45 + p.y * 0.95 + t * 1.35) * 0.018;
        w += sin(p.x * -1.9 + p.y * 1.65 - t * 1.15) * 0.014;
        w += sin(p.x * 3.2 - p.y * 2.4 + t * 1.85) * 0.008;
        w += (noise(p * 1.8 + vec2(t * 0.35, -t * 0.28)) - 0.5) * 0.022;

        // Concentric ripples radiating gently from twin pond centers
        float dL = length(p - vec2(-8.6, 20.4));
        float dR = length(p - vec2(8.6, 20.4));
        w += sin(dL * 4.2 - t * 2.1) * exp(-dL * 0.32) * 0.012;
        w += sin(dR * 4.2 - t * 2.0 + 1.5) * exp(-dR * 0.32) * 0.012;
        return w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.09;
        float hC = waveHeight(p, uTime);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime);

        vec3 N = normalize(vec3((hC - hX) / eps, 1.0, (hC - hZ) / eps));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);

        float NdotV = max(dot(N, V), 0.0);
        // Physically-based water Fresnel (Schlick)
        float fresnel = 0.05 + 0.95 * pow(1.0 - NdotV, 4.2);

        // Depth approximation: shallower translucent jade-teal near edges, rich dark teal/indigo at core
        float edgeMetric = clamp(length(vPondUv * vec2(1.0, 1.18)), 0.0, 1.0);
        float depthFactor = smoothstep(0.98, 0.25, edgeMetric);

        vec3 shallowTeal = vec3(0.08, 0.27, 0.31);
        vec3 deepIndigo  = vec3(0.025, 0.08, 0.16);
        vec3 waterBody = mix(shallowTeal, deepIndigo, depthFactor);

        // Synthetic environmental reflection capturing:
        // (1) Deep cosmic violet sky & stars
        vec3 reflColor = mix(uSkyColor * 0.85, vec3(0.08, 0.04, 0.18), clamp(R.y, 0.0, 1.0));

        // (2) Purple-gold colossal Black Hole accretion mirror reflection in -Z direction
        vec3 bhDir = normalize(vec3(0.0, 0.20, -1.0));
        float bhAlign = max(dot(normalize(R), bhDir), 0.0);
        float bhArc = pow(bhAlign, 4.2);
        float bhCoreRing = exp(-pow((bhAlign - 0.925) / 0.038, 2.0));
        vec3 bhPurple = vec3(0.68, 0.24, 1.22) * bhArc * 1.12;
        vec3 bhGold = vec3(1.26, 0.90, 0.44) * bhCoreRing * 1.32;
        reflColor += (bhPurple + bhGold) * uBlackHoleIntensity;

        // (3) Warm golden mirror shimmer of the White-and-Gold Sanctuary dome & arched windows
        float shrineAlign = smoothstep(0.52, 0.95, dot(normalize(vec3(R.x, max(R.y, 0.0), R.z)), normalize(vec3(-vWorldPos.x * 0.04, 0.38, -0.92))));
        reflColor += vec3(0.88, 0.72, 0.48) * shrineAlign * 0.42;

        // (4) Warm flickering reflections from courtyard tōrō lanterns
        vec2 lan1 = vec2(-4.4, 16.4);
        vec2 lan2 = vec2(4.4, 16.4);
        vec2 lan3 = vec2(-4.4, 24.4);
        vec2 lan4 = vec2(4.4, 24.4);
        float flicker = 0.88 + 0.12 * sin(uTime * 6.5 + p.x);
        float lGlow =
          exp(-length(p - lan1) * 0.36) +
          exp(-length(p - lan2) * 0.36) +
          exp(-length(p - lan3) * 0.36) +
          exp(-length(p - lan4) * 0.36);
        reflColor += vec3(1.15, 0.66, 0.24) * lGlow * 0.56 * flicker;

        // Crisp sun/rim specular glints across ripples
        vec3 sunDir = normalize(vec3(0.5, 0.65, 0.55));
        vec3 H = normalize(sunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 88.0) * 0.9;
        vec3 bhRimDir = normalize(vec3(0.0, 0.36, -0.93));
        vec3 H2 = normalize(bhRimDir + V);
        float specBh = pow(max(dot(N, H2), 0.0), 64.0) * 0.84;

        vec3 finalCol = mix(waterBody, reflColor, clamp(fresnel * 0.92 + 0.16, 0.0, 0.96));
        finalCol += uSunColor * spec + vec3(0.92, 0.62, 1.0) * specBh;

        // Translucent edges reveal the river-pebble bed & swimming koi; deeper center richer teal-indigo
        float alpha = mix(0.46, 0.82, clamp(depthFactor * 0.58 + fresnel * 0.44, 0.0, 1.0));
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
  });
  extraMaterials.push(waterMat);

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, waterSurfaceY, pondCenterZ);
  waterMesh.renderOrder = 4;
  group.add(waterMesh);

  // ============================================================================
  // 4. GRACEFUL ARCHED STONE & GOLD FOOTBRIDGE SPANNING THE REFLECTION POND
  // ============================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 0.08, pondCenterZ);
  group.add(bridgeGroup);

  const bridgeLen = 9.2;
  const bridgeHalfW = 2.65;
  const archRise = 1.18;

  // Sculpted curved arched deck extruded across bridge width
  const deckShape = new THREE.Shape();
  const archSegs = 20;
  for (let i = 0; i <= archSegs; i++) {
    const t = (i / archSegs) * 2 - 1; // [-1, 1]
    const z = t * (bridgeLen * 0.5);
    const y = Math.cos(t * Math.PI * 0.5) * archRise;
    if (i === 0) deckShape.moveTo(z, y);
    else deckShape.lineTo(z, y);
  }
  for (let i = archSegs; i >= 0; i--) {
    const t = (i / archSegs) * 2 - 1;
    const z = t * (bridgeLen * 0.5);
    const y = Math.cos(t * Math.PI * 0.5) * (archRise - 0.34) - 0.12;
    deckShape.lineTo(z, y);
  }
  deckShape.closePath();

  const bridgeDeckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: bridgeHalfW * 2,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  // Rotate so the arch runs along Z and spans width along X
  bridgeDeckGeo.translate(0, 0, -bridgeHalfW);
  bridgeDeckGeo.rotateY(Math.PI / 2);
  disposables.push(bridgeDeckGeo);

  const bridgeDeck = new THREE.Mesh(bridgeDeckGeo, materials.marblePrimary);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  bridgeGroup.add(bridgeDeck);

  // Curved bridge side railings with gilded bronze handrails & lotus-orb giboshi finials!
  const railPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = (i / 14) * 2 - 1;
    const z = t * (bridgeLen * 0.48);
    const y = Math.cos(t * Math.PI * 0.5) * archRise + 0.92;
    railPts.push(new THREE.Vector3(0, y, z));
  }
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  const railTopGeo = new THREE.TubeGeometry(railCurve, 24, 0.075, 8, false);
  const railMidPts = railPts.map((p) => new THREE.Vector3(0, p.y - 0.42, p.z));
  const railMidGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railMidPts), 24, 0.045, 8, false);
  const postGeo = new THREE.BoxGeometry(0.18, 0.98, 0.18);
  const giboshiGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.12, 0.04),
      new THREE.Vector2(0.09, 0.14),
      new THREE.Vector2(0.14, 0.24),
      new THREE.Vector2(0.09, 0.34),
      new THREE.Vector2(0.01, 0.44),
    ],
    14,
  );
  disposables.push(railTopGeo, railMidGeo, postGeo, giboshiGeo);

  for (const side of [-1, 1]) {
    const rx = side * (bridgeHalfW - 0.14);
    const topRail = new THREE.Mesh(railTopGeo, materials.gildedBronze);
    topRail.position.x = rx;
    bridgeGroup.add(topRail);

    const midRail = new THREE.Mesh(railMidGeo, materials.marbleTrim);
    midRail.position.x = rx;
    bridgeGroup.add(midRail);

    // 5 Sculpted bridge posts per side crowned with gilded bronze giboshi lotus finials
    for (let k = 0; k < 5; k++) {
      const t = (k / 4) * 2 - 1;
      const pz = t * (bridgeLen * 0.46);
      const deckY = Math.cos(t * Math.PI * 0.5) * archRise;

      const post = new THREE.Mesh(postGeo, materials.marbleTrim);
      post.position.set(rx, deckY + 0.48, pz);
      bridgeGroup.add(post);

      const finial = new THREE.Mesh(giboshiGeo, materials.gildedBronze);
      finial.position.set(rx, deckY + 0.98, pz);
      bridgeGroup.add(finial);
    }
  }

  // ============================================================================
  // 5. FLOATING LILY PADS & SCULPTED PINK / WHITE LOTUS BLOSSOMS
  // ============================================================================
  const padShape = new THREE.Shape();
  padShape.moveTo(0, 0);
  padShape.absarc(0, 0, 0.42, 0.18, Math.PI * 2 - 0.18, false);
  padShape.closePath();
  const lilyPadGeo = new THREE.ShapeGeometry(padShape, 18);
  lilyPadGeo.rotateX(-Math.PI / 2);
  disposables.push(lilyPadGeo);

  const lilyPositions: Array<{ x: number; z: number; scale: number; hasLotus: boolean }> = [];
  for (const side of [-1, 1]) {
    const cx = side * 9.2;
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2;
      const r = 1.2 + rand() * 4.4;
      const lx = cx + Math.cos(a) * r * 1.15;
      const lz = pondCenterZ + Math.sin(a) * r * 0.82;
      if (Math.abs(lx) < 3.5) continue;
      lilyPositions.push({
        x: lx,
        z: lz,
        scale: 0.65 + rand() * 0.85,
        hasLotus: i < 6,
      });
    }
  }

  const lilyPadInst = new THREE.InstancedMesh(lilyPadGeo, materials.lilyPad, lilyPositions.length);
  const padColors = [
    new THREE.Color('#2f693e'),
    new THREE.Color('#3b7a46'),
    new THREE.Color('#245735'),
    new THREE.Color('#4c874f'),
  ];
  lilyPositions.forEach((lp, idx) => {
    dummy.position.set(lp.x, waterSurfaceY + 0.025, lp.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(lp.scale);
    dummy.updateMatrix();
    lilyPadInst.setMatrixAt(idx, dummy.matrix);
    lilyPadInst.setColorAt(idx, padColors[Math.floor(rand() * padColors.length)]);
  });
  lilyPadInst.instanceMatrix.needsUpdate = true;
  if (lilyPadInst.instanceColor) lilyPadInst.instanceColor.needsUpdate = true;
  lilyPadInst.computeBoundingSphere();
  group.add(lilyPadInst);

  // Sculpted multi-layered lotus flowers (12 pink & ivory-white blossoms)
  const lotusPetalGeo = new THREE.ConeGeometry(0.11, 0.28, 4);
  lotusPetalGeo.scale(1.0, 1.0, 0.35);
  lotusPetalGeo.translate(0, 0.14, 0);
  const lotusCenterGeo = new THREE.SphereGeometry(0.08, 10, 8);
  disposables.push(lotusPetalGeo, lotusCenterGeo);

  const lotusColorList = [
    new THREE.Color('#ffc4dc'),
    new THREE.Color('#fff4f8'),
    new THREE.Color('#ff9ec6'),
    new THREE.Color('#ffe0ed'),
  ];
  const lotusPetalsPerFlower = 14;
  const lotusAnchors = lilyPositions.filter((l) => l.hasLotus);
  const lotusPetalInst = new THREE.InstancedMesh(
    lotusPetalGeo,
    materials.lotusPetal,
    lotusAnchors.length * lotusPetalsPerFlower,
  );
  const lotusCenterInst = new THREE.InstancedMesh(
    lotusCenterGeo,
    materials.gildedBronze,
    lotusAnchors.length,
  );

  let lpIdx = 0;
  lotusAnchors.forEach((anchor, fIdx) => {
    const col = lotusColorList[fIdx % lotusColorList.length];
    dummy.position.set(anchor.x, waterSurfaceY + 0.06, anchor.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.85 * anchor.scale);
    dummy.updateMatrix();
    lotusCenterInst.setMatrixAt(fIdx, dummy.matrix);

    // Outer open ring (8 petals) + inner upright cup (6 petals)
    for (let k = 0; k < lotusPetalsPerFlower; k++) {
      const isOuter = k < 8;
      const angle = isOuter ? (k / 8) * Math.PI * 2 : ((k - 8) / 6) * Math.PI * 2 + 0.35;
      const tilt = isOuter ? 0.92 : 0.44;
      dummy.position.set(anchor.x, waterSurfaceY + 0.04, anchor.z);
      dummy.rotation.set(0, angle, tilt);
      const sc = (isOuter ? 1.05 : 0.78) * anchor.scale;
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      lotusPetalInst.setMatrixAt(lpIdx, dummy.matrix);
      lotusPetalInst.setColorAt(lpIdx, col);
      lpIdx++;
    }
  });
  lotusPetalInst.instanceMatrix.needsUpdate = true;
  if (lotusPetalInst.instanceColor) lotusPetalInst.instanceColor.needsUpdate = true;
  lotusPetalInst.computeBoundingSphere();
  lotusCenterInst.instanceMatrix.needsUpdate = true;
  lotusCenterInst.computeBoundingSphere();
  group.add(lotusPetalInst, lotusCenterInst);

  // ============================================================================
  // 6. SLOWLY SWIMMING ANIMATED KOI FISH (COMPOSITE BODY + SWISHING TAIL)
  // ============================================================================
  const koiBodyGeo = new THREE.SphereGeometry(0.16, 12, 10);
  koiBodyGeo.scale(0.68, 0.58, 2.35);
  const koiTailGeo = new THREE.ConeGeometry(0.14, 0.36, 4);
  koiTailGeo.scale(0.28, 1.0, 1.0);
  koiTailGeo.rotateX(Math.PI / 2);
  koiTailGeo.translate(0, 0, -0.18);
  const koiFinGeo = new THREE.ConeGeometry(0.08, 0.22, 3);
  koiFinGeo.scale(1.0, 1.0, 0.25);
  disposables.push(koiBodyGeo, koiTailGeo, koiFinGeo);

  const koiColors = [0xff5e26, 0xffd24d, 0xf8f4ee, 0xff451a, 0xffa638];
  const koiSwimmers: KoiSwimmer[] = [];

  for (let i = 0; i < 10; i++) {
    const side = i < 5 ? -1 : 1;
    const mat = materials.koiMaterial.clone();
    mat.color.setHex(koiColors[i % koiColors.length]);
    extraMaterials.push(mat);

    const kGroup = new THREE.Group();
    const body = new THREE.Mesh(koiBodyGeo, mat);
    kGroup.add(body);

    const tail = new THREE.Mesh(koiTailGeo, mat);
    tail.position.set(0, 0, -0.32);
    kGroup.add(tail);

    for (const fSide of [-1, 1]) {
      const fin = new THREE.Mesh(koiFinGeo, mat);
      fin.position.set(fSide * 0.11, -0.02, 0.08);
      fin.rotation.set(0.3, fSide * 0.7, fSide * 1.15);
      kGroup.add(fin);
    }

    const scale = 1.12 + (i % 3) * 0.22;
    kGroup.scale.setScalar(scale);
    group.add(kGroup);

    koiSwimmers.push({
      group: kGroup,
      tail,
      centerX: side * (8.4 + (rand() - 0.5) * 1.6),
      centerZ: pondCenterZ + (rand() - 0.5) * 1.4,
      rx: 2.2 + rand() * 2.4,
      rz: 1.8 + rand() * 2.1,
      speed: 0.22 + rand() * 0.18,
      phase: rand() * Math.PI * 2,
      dir: i % 2 === 0 ? 1 : -1,
      depthY: waterSurfaceY - 0.1 - rand() * 0.1,
    });
  }

  const update = (time: number) => {
    waterUniforms.uTime.value = time;

    for (let i = 0; i < koiSwimmers.length; i++) {
      const k = koiSwimmers[i];
      const t = time * k.speed * k.dir + k.phase;
      // Smooth closed Lissajous/elliptical glide path beneath water
      const x = k.centerX + Math.cos(t) * k.rx;
      const z = k.centerZ + Math.sin(t) * k.rz + Math.sin(t * 2) * 0.35;
      const dx = -Math.sin(t) * k.rx * k.dir;
      const dz = (Math.cos(t) * k.rz + Math.cos(t * 2) * 0.7) * k.dir;

      k.group.position.set(x, k.depthY + Math.sin(time * 1.2 + k.phase) * 0.03, z);
      k.group.rotation.y = Math.atan2(dx, dz);
      // Natural sinusoidal tail swim wiggle
      k.tail.rotation.y = Math.sin(time * 5.8 + k.phase) * 0.36;
    }
  };

  // Seed initial fish positions so frame 0 looks composed
  update(0);

  const setAtmosphere = (blackHoleIntensity: number, sunHex: string, skyHex: string) => {
    waterUniforms.uBlackHoleIntensity.value = blackHoleIntensity;
    waterUniforms.uSunColor.value.set(sunHex);
    waterUniforms.uSkyColor.value.set(skyHex);
  };

  const dispose = () => {
    extraMaterials.forEach((m) => m.dispose());
  };

  return { group, setAtmosphere, update, dispose };
}
