import * as THREE from 'three';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface CosmicBlackHoleRig {
  group: THREE.Group;
  starfield: THREE.Points;
  nebulaDome: THREE.Mesh;
  setAtmosphere: (
    intensity: number,
    starOpacity: number,
    skyTopHex: string,
    skyHorizonHex: string,
  ) => void;
  setTime: (t: number) => void;
  dispose: () => void;
}

/**
 * Builds a colossal, continuously animated Gargantua-style relativistic Black Hole
 * using true 3D Schwarzschild geodesic gravitational lensing in a custom GLSL shader:
 * - Pitch-black event horizon framed by a razor-sharp glowing photon ring
 * - Seamless gravitational lensing: front accretion disc wraps smoothly in front of
 *   the black sphere while the rear disc bends naturally over the top and bottom poles
 * - Swirling turbulent plasma filaments with Keplerian differential orbital rotation
 * - Incandescent white-gold inner core transitioning into royal purple, electric violet,
 *   and deep cosmic magenta outer accretion bands (calibrated for ACES + bloom)
 * - Deep-space violet nebula sky dome & 360-degree crisp twinkling starfield
 */
export function createCosmicBlackHoleAndSky(
  position: { x: number; y: number; z: number },
  eventHorizonRadius: number,
  isSoftwareGl: boolean,
  disposables: THREE.BufferGeometry[],
): CosmicBlackHoleRig {
  const group = new THREE.Group();
  group.position.set(position.x, position.y, position.z);

  const materialsToDispose: THREE.Material[] = [];

  // Apparent Schwarzschild shadow radius is b_crit = sqrt(27)/2 * r_s (~2.598 * r_s).
  // Choose r_s so the apparent pitch-black event horizon matches eventHorizonRadius cleanly!
  const rs = eventHorizonRadius / 2.6;
  // Bounding volume radius spans 114m so the colossal accretion disc wraps wide behind & below the island
  const boundRadius = Math.min(114, rs * 7.8);

  const bhGeo = new THREE.SphereGeometry(boundRadius, 48, 36);
  disposables.push(bhGeo);

  const maxSteps = isSoftwareGl ? 36 : 58;
  const fbmOctaves = isSoftwareGl ? 2 : 4;
  const nebulaOctaves = isSoftwareGl ? 2 : 3;

  const bhUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 1.12 },
    uRs: { value: rs },
    uBoundRadius: { value: boundRadius },
    uBlackHolePos: { value: new THREE.Vector3(position.x, position.y, position.z) },
  };

  const bhMat = new THREE.ShaderMaterial({
    uniforms: bhUniforms,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide,
    blending: THREE.NormalBlending,
    fog: false,
    vertexShader: `
      uniform vec3 uBlackHolePos;
      varying vec3 vLocalPos;
      varying vec3 vLocalCamPos;

      void main() {
        vLocalPos = position;
        // Pure GLSL ES 1.00 compatible local camera offset (group has translation only)
        vLocalCamPos = cameraPosition - uBlackHolePos;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;

      uniform float uTime;
      uniform float uIntensity;
      uniform float uRs;
      uniform float uBoundRadius;

      varying vec3 vLocalPos;
      varying vec3 vLocalCamPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < ${fbmOctaves}; i++) {
          v += a * noise(p);
          p = rot * p * 2.04 + vec2(13.7, 29.1);
          a *= 0.5;
        }
        return v;
      }

      // Evaluates swirling turbulent accretion disc plasma at local disc point p (in r_s units)
      vec4 sampleAccretionDisc(vec3 p, vec3 rayDir, float t) {
        float r = length(p.xz);
        float rInner = 2.02;
        float rOuter = 7.95;
        if (r < rInner || r > rOuter) return vec4(0.0);

        float u = clamp((r - rInner) / (rOuter - rInner), 0.0, 1.0);
        float angle = atan(p.z, p.x);

        // Keplerian differential orbital rotation: inner plasma orbits much faster than outer rim
        float omega = 1.75 / pow(max(r * 0.42, 0.4), 1.35);
        float swirlAngle = angle - t * omega * 0.48 + 6.8 / (u + 0.26);

        // Continuous seamless polar coordinates (no seam at +-PI)
        vec2 spiralCoord1 = vec2(cos(swirlAngle), sin(swirlAngle)) * (1.8 + u * 4.0);
        vec2 spiralCoord2 = vec2(cos(swirlAngle * 2.0 - t * 0.16), sin(swirlAngle * 2.0 - t * 0.16)) * (2.6 + u * 5.6);

        float turb1 = fbm(spiralCoord1 + vec2(u * 4.8, -t * 0.07));
        float turb2 = fbm(spiralCoord2 + vec2(-u * 6.4, t * 0.10));

        // Fine concentric plasma filaments & shear streaks
        float ringStreams = 0.50 + 0.50 * sin(u * 38.0 + turb1 * 6.2 - t * 0.55);
        float fineFilaments = smoothstep(0.20, 0.88, turb1 * 0.68 + turb2 * 0.50);

        // Smooth inner ISCO rise and graceful outer cosmic fade
        float innerEdge = smoothstep(0.0, 0.075, u);
        float outerEdge = pow(1.0 - u, 1.45) * smoothstep(1.0, 0.80, u);

        // Relativistic Doppler beaming (left approaching limb brighter & hotter, right receding deeper violet/magenta)
        vec3 tangentDir = normalize(vec3(-p.z, 0.0, p.x));
        float dopplerDot = dot(tangentDir, -rayDir);
        float doppler = mix(0.72, 1.48, clamp(dopplerDot * 0.5 + 0.5, 0.0, 1.0));

        // Incandescent inner ISCO ridge
        float hotCore = exp(-u * 9.0) * 1.25;
        float density = (fineFilaments * ringStreams * 1.22 + hotCore) * innerEdge * outerEdge;

        // Color gradient:
        // Incandescent white-gold inner core -> warm gold -> electric violet -> royal purple -> deep cosmic magenta
        vec3 colWhiteGold = vec3(1.50, 1.36, 1.04);
        vec3 colGold      = vec3(1.22, 0.78, 0.30);
        vec3 colViolet    = vec3(0.76, 0.30, 1.15);
        vec3 colRoyalPurp = vec3(0.46, 0.12, 0.92);
        vec3 colMagenta   = vec3(0.72, 0.08, 0.58);

        // Blend primarily by radial temperature u, modulated by local filament heat & Doppler shift
        float heat = clamp((1.0 - u) * 0.92 + turb2 * 0.24 + (doppler - 1.0) * 0.22, 0.0, 1.25);

        vec3 col = mix(colMagenta, colRoyalPurp, smoothstep(0.04, 0.30, heat));
        col = mix(col, colViolet, smoothstep(0.26, 0.55, heat));
        col = mix(col, colGold, smoothstep(0.56, 0.84, heat));
        col = mix(col, colWhiteGold, smoothstep(0.84, 1.14, heat));

        // Emphasize vibrant royal purple & electric violet outer accretion bands
        float outerGlowBoost = smoothstep(0.16, 0.68, u) * (1.0 - u);
        col += vec3(0.28, 0.06, 0.44) * outerGlowBoost * turb1;

        vec3 emission = col * density * doppler * 1.1;
        float opacity = clamp(density * 1.15, 0.0, 0.94);
        return vec4(emission, opacity);
      }

      void main() {
        // Transform into Schwarzschild-normalized local space (r_s = 1.0)
        // Near-edge-on tilt creates iconic Gargantua horizontal plasma stream crossing the front
        // of the event horizon while lensing smoothly over both top and bottom poles
        float tiltX = 0.045;
        float tiltZ = -0.14;
        float cx = cos(tiltX), sx = sin(tiltX);
        float cz = cos(tiltZ), sz = sin(tiltZ);
        mat3 tiltMat =
          mat3(1.0, 0.0, 0.0,  0.0, cx, -sx,  0.0, sx, cx) *
          mat3(cz, -sz, 0.0,   sz, cz, 0.0,   0.0, 0.0, 1.0);

        vec3 ro = (tiltMat * vLocalPos) / uRs;
        vec3 rd = normalize(tiltMat * (vLocalPos - vLocalCamPos));

        float maxR = (uBoundRadius / uRs) * 1.04;

        // Specific angular momentum squared (conserved along Schwarzschild null geodesic)
        vec3 hVec = cross(ro, rd);
        float h2 = dot(hVec, hVec);

        vec3 pos = ro;
        vec3 vel = rd;

        vec3 accumColor = vec3(0.0);
        float transmittance = 1.0;
        bool hitHorizon = false;
        float minR = length(pos);
        float prevY = pos.y;

        for (int i = 0; i < ${maxSteps}; i++) {
          float r = length(pos);
          minR = min(minR, r);

          // Ray absorbed by event horizon -> pure pitch black behind any foreground plasma
          if (r < 1.04) {
            hitHorizon = true;
            break;
          }
          // Ray escaped the bounding volume
          if (i > 2 && r > maxR) {
            break;
          }

          // Adaptive step size: fine near photon sphere, larger in outer disc
          float dt = clamp(r * 0.145, 0.085, 0.58);

          // Exact Schwarzschild geodesic light-bending acceleration: a = -1.5 * h^2 * pos / r^5
          float invR = 1.0 / r;
          float invR5 = invR * invR * invR * invR * invR;
          vec3 acc = -1.5 * h2 * pos * invR5;

          vec3 nextVel = normalize(vel + acc * dt);
          vec3 nextPos = pos + (vel + nextVel) * (0.5 * dt);
          float nextY = nextPos.y;

          // Analytic plane-crossing check for razor-smooth accretion disc with zero slicing artifacts
          if ((prevY > 0.0 && nextY <= 0.0) || (prevY < 0.0 && nextY >= 0.0)) {
            float frac = abs(prevY) / max(abs(prevY - nextY), 1e-5);
            vec3 hitPt = mix(pos, nextPos, frac);
            vec4 discSample = sampleAccretionDisc(hitPt, vel, uTime);
            if (discSample.a > 0.001) {
              accumColor += discSample.rgb * transmittance;
              transmittance *= (1.0 - discSample.a * 0.72);
            }
          }

          // Soft volumetric plasma halo close to the equatorial slab (fast analytic glow without extra fbm calls)
          float slabH = 0.30 + 0.06 * r;
          if (abs(nextY) < slabH && r > 1.95 && r < 7.6) {
            float verticalFalloff = exp(-pow(nextY / (slabH * 0.54), 2.0));
            float uRad = clamp((r - 2.02) / 5.93, 0.0, 1.0);
            float radEnv = smoothstep(0.0, 0.08, uRad) * pow(1.0 - uRad, 1.45);
            vec3 haloTint = mix(vec3(1.28, 0.92, 0.50), vec3(0.60, 0.16, 1.02), smoothstep(0.05, 0.48, uRad));
            float w = verticalFalloff * radEnv * dt * 0.42;
            accumColor += haloTint * w * transmittance;
            transmittance *= (1.0 - clamp(w * 0.45, 0.0, 0.28));
          }

          // Subtle photon-sphere grazing energy (builds the razor-sharp incandescent photon ring)
          if (r > 1.08 && r < 1.92) {
            float ringProximity = exp(-pow((r - 1.48) / 0.14, 2.0));
            vec3 photonCol = mix(vec3(0.85, 0.45, 1.15), vec3(1.55, 1.38, 1.02), ringProximity);
            accumColor += photonCol * ringProximity * dt * 0.15 * transmittance;
          }

          pos = nextPos;
          vel = nextVel;
          prevY = nextY;

          if (transmittance < 0.02) break;
        }

        // Extra crisp razor-sharp photon ring right at the grazing shadow boundary (minR ~ 1.50 * r_s)
        if (!hitHorizon) {
          float razorRing = exp(-pow((minR - 1.54) / 0.055, 2.0)) * 1.35;
          float violetAura = exp(-max(0.0, minR - 1.5) * 1.3) * 0.18;
          vec3 ringCol = vec3(1.42, 1.24, 0.90) * razorRing + vec3(0.50, 0.18, 0.88) * violetAura;
          accumColor += ringCol * transmittance;
        }

        // Scale overall intensity smoothly so outer purple/violet filaments stay below bloom threshold
        // (1.28) with crisp contrast, while only the razor-sharp photon ring & inner core softly bloom
        vec3 finalRgb = accumColor * (uIntensity * 0.88);
        finalRgb = finalRgb / (vec3(1.0) + finalRgb * 0.46);

        float alpha;
        if (hitHorizon) {
          // Solid pitch-black event horizon occludes stars cleanly behind any foreground disc plasma
          alpha = 1.0;
        } else {
          float lum = max(finalRgb.r, max(finalRgb.g, finalRgb.b));
          alpha = clamp(max(1.0 - transmittance, smoothstep(0.015, 0.45, lum)), 0.0, 1.0);
        }

        // Gentle fade at outer bounding sphere rim so zero hard geometric boundary ever shows
        float edgeDist = length(vLocalPos - dot(vLocalPos, normalize(vLocalPos - vLocalCamPos)) * normalize(vLocalPos - vLocalCamPos));
        float sphereEdgeFade = smoothstep(uBoundRadius * 0.99, uBoundRadius * 0.78, edgeDist);
        if (!hitHorizon) {
          finalRgb *= sphereEdgeFade;
          alpha *= sphereEdgeFade;
        }

        gl_FragColor = vec4(finalRgb, alpha);
      }
    `,
  });
  materialsToDispose.push(bhMat);

  const bhMesh = new THREE.Mesh(bhGeo, bhMat);
  bhMesh.renderOrder = 3;
  group.add(bhMesh);

  // ============================================================================
  // DEEP-SPACE VIOLET NEBULA DOME (FULL 360-DEGREE COSMIC VOID)
  // ============================================================================
  const nebulaGeo = new THREE.SphereGeometry(340, 32, 24);
  disposables.push(nebulaGeo);

  const nebulaUniforms = {
    uTime: { value: 0 },
    uTopColor: { value: new THREE.Color('#04030c') },
    uMidColor: { value: new THREE.Color('#130b24') },
    uNebulaIntensity: { value: 1.0 },
  };

  const nebulaMat = new THREE.ShaderMaterial({
    uniforms: nebulaUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform float uNebulaIntensity;
      varying vec3 vWorldDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3D(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < ${nebulaOctaves}; i++) {
          v += a * noise3D(p);
          p = p * 2.05 + vec3(7.1, 13.3, 5.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        // Deep velvet cosmic gradient
        float horizonBand = exp(-abs(d.y) * 2.8);
        vec3 base = mix(uTopColor, uMidColor, horizonBand * 0.85);

        // Faint sweeping violet & cosmic magenta nebula dust clouds (stronger toward the singularity -Z)
        float n1 = fbm3(d * 3.2 + vec3(0.0, uTime * 0.004, 0.0));
        float n2 = fbm3(d * 6.5 - vec3(uTime * 0.003, 0.0, 0.0));
        float dust = smoothstep(0.42, 0.82, n1 * 0.72 + n2 * 0.38);

        // Galactic band tilted gently across deep space
        float band = exp(-pow(d.y * 1.45 + d.x * 0.42 - 0.08, 2.0) * 3.4);
        float bhDirection = smoothstep(-0.2, 0.9, -d.z);

        vec3 violetDust = vec3(0.24, 0.09, 0.44) * dust * (0.42 + band * 0.85);
        vec3 magentaDust = vec3(0.32, 0.06, 0.28) * smoothstep(0.54, 0.88, n2) * band * 0.55;
        vec3 goldDust = vec3(0.22, 0.14, 0.06) * dust * bhDirection * band * 0.35;

        vec3 col = base + (violetDust + magentaDust + goldDust) * uNebulaIntensity;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  materialsToDispose.push(nebulaMat);

  const nebulaDome = new THREE.Mesh(nebulaGeo, nebulaMat);
  nebulaDome.renderOrder = 0;

  // ============================================================================
  // 360-DEGREE CRISP TWINKLING DEEP-SPACE STARFIELD (SURROUNDS ABOVE & BELOW ISLAND)
  // ============================================================================
  const starCount = 3000;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);

  const rand = seededRand(8819);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#dce8ff'),
    new THREE.Color('#ffebc8'),
    new THREE.Color('#e0c8ff'),
    new THREE.Color('#f7d4ff'),
    new THREE.Color('#ffd9b3'),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const u = rand() * 2 - 1; // Full 360-degree sphere so stars shine below the floating island too!
    const phi = Math.acos(u);
    const radius = 250 + rand() * 48;

    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = radius * Math.cos(phi);
    starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const c = starPalette[Math.floor(rand() * starPalette.length)];
    const brightness = 0.38 + Math.pow(rand(), 1.8) * 0.62;
    starColors[i * 3] = c.r * brightness;
    starColors[i * 3 + 1] = c.g * brightness;
    starColors[i * 3 + 2] = c.b * brightness;

    // Mix crisp pinpoint stars with occasional luminous jewel stars
    starSizes[i] = 1.4 + Math.pow(rand(), 3.2) * 3.8;
    starPhases[i] = rand() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
  disposables.push(starGeo);

  const starUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 1.0 },
  };

  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 color;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = color;
        vTwinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (290.0 / max(-mvPosition.z, 1.0)), 1.0, 5.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 5.2);
        gl_FragColor = vec4(vColor * core * vTwinkle * uOpacity, core * uOpacity);
      }
    `,
  });
  materialsToDispose.push(starMat);

  const starfield = new THREE.Points(starGeo, starMat);
  starfield.renderOrder = 1;

  const setAtmosphere = (
    intensity: number,
    starOpacity: number,
    skyTopHex: string,
    skyHorizonHex: string,
  ) => {
    bhUniforms.uIntensity.value = intensity;
    starUniforms.uOpacity.value = starOpacity;
    nebulaUniforms.uTopColor.value.set(skyTopHex);
    nebulaUniforms.uMidColor.value.set(skyHorizonHex);
    nebulaUniforms.uNebulaIntensity.value = 0.65 + starOpacity * 0.45;
  };

  const setTime = (t: number) => {
    bhUniforms.uTime.value = t;
    starUniforms.uTime.value = t;
    nebulaUniforms.uTime.value = t;
  };

  const dispose = () => {
    materialsToDispose.forEach((m) => m.dispose());
  };

  return {
    group,
    starfield,
    nebulaDome,
    setAtmosphere,
    setTime,
    dispose,
  };
}
