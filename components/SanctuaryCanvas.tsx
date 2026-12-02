'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  LIGHTING_PRESETS,
  getCameraPreset,
  type CameraPresetId,
  type LightingPresetId,
  type MarbleFinishId,
} from '@/lib/architectureConfig';
import { createSanctuaryMaterials, type SanctuaryMaterials } from '@/lib/three/materials';
import { buildSanctuaryRig, type SanctuaryRig } from '@/lib/three/buildSanctuaryScene';

export interface SanctuaryCanvasProps {
  cameraPreset: CameraPresetId;
  cameraTransitionNonce: number;
  lightingPreset: LightingPresetId;
  marbleFinish: MarbleFinishId;
  explodeAmount: number;
  showDraftingLines: boolean;
  onUserOrbit?: () => void;
}

// Pre-allocated scratch vectors for zero-GC camera damping
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface SceneController {
  setCameraPreset: (id: CameraPresetId, immediate?: boolean) => void;
  setLightingPreset: (id: LightingPresetId) => void;
  setMarbleFinish: (id: MarbleFinishId) => void;
  setExplodeTarget: (amount: number) => void;
  setDraftingLines: (visible: boolean) => void;
}

export default function SanctuaryCanvas({
  cameraPreset,
  cameraTransitionNonce,
  lightingPreset,
  marbleFinish,
  explodeAmount,
  showDraftingLines,
  onUserOrbit,
}: SanctuaryCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const onUserOrbitRef = useRef(onUserOrbit);

  useEffect(() => {
    onUserOrbitRef.current = onUserOrbit;
  }, [onUserOrbit]);

  const [webglState, setWebglState] = useState<'loading' | 'ready' | 'fallback'>('loading');

  // Store initial prop values in refs so WebGL mounts strictly ONCE
  const initialPropsRef = useRef({
    cameraPreset,
    lightingPreset,
    marbleFinish,
    explodeAmount,
    showDraftingLines,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglState('fallback'));
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_PRESETS[initialPropsRef.current.lightingPreset].exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    // Scene, camera & cosmic atmospheric fog
    const scene = new THREE.Scene();
    const initialLight = LIGHTING_PRESETS[initialPropsRef.current.lightingPreset];
    scene.fog = new THREE.Fog(initialLight.fogHex, initialLight.fogNear, initialLight.fogFar);

    const initialCam = getCameraPreset(initialPropsRef.current.cameraPreset);
    const camera = new THREE.PerspectiveCamera(initialCam.fov, width / height, 0.3, 520);
    camera.position.set(initialCam.position.x, initialCam.position.y, initialCam.position.z);

    // Studio Environment Reflection via RoomEnvironment scaled gently so metallic gold gleams
    // richly without washing out white marble or sakura petals into bloom glare
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Tight linear-HDR UnrealBloomPass on GPU (threshold ~1.28, strength ~0.24, radius 0.28)
    // so ONLY the black hole photon ring, lantern flames, Aurelian emblem & amber windows bloom
    // — never white marble, sakura blossoms, wisteria, or courtyard paving!
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        initialLight.bloomStrength,
        0.28,
        initialLight.bloomThreshold,
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Balanced Warm Key + Cool Fill + Cosmic Purple-and-Gold Rim Lighting Rig
    const sunLight = new THREE.DirectionalLight(initialLight.sunColorHex, initialLight.sunIntensity);
    sunLight.position.set(
      initialLight.sunPosition.x,
      initialLight.sunPosition.y,
      initialLight.sunPosition.z,
    );
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 115;
    const shadowBound = 36;
    sunLight.shadow.camera.left = -shadowBound;
    sunLight.shadow.camera.right = shadowBound;
    sunLight.shadow.camera.top = shadowBound;
    sunLight.shadow.camera.bottom = -shadowBound;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(initialLight.fillColorHex, initialLight.fillIntensity);
    fillLight.position.set(-28, 16, 18);
    scene.add(fillLight);

    // Warm golden inner-photon-ring rim light shining from the black hole behind the dome
    const rimLight = new THREE.DirectionalLight(initialLight.rimColorHex, initialLight.rimIntensity);
    rimLight.position.set(8, 22, -46);
    scene.add(rimLight);

    // Vibrant royal-purple cosmic accretion rim light grazing the white marble dome, sakura & basalt cliffs
    const cosmicPurpleRimLight = new THREE.DirectionalLight(
      initialLight.cosmicPurpleRimHex,
      initialLight.cosmicPurpleRimIntensity,
    );
    cosmicPurpleRimLight.position.set(-18, 16, -48);
    scene.add(cosmicPurpleRimLight);

    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSkyHex,
      initialLight.hemiGroundHex,
      initialLight.hemiIntensity,
    );
    scene.add(hemiLight);

    // Warm interior sanctuary illumination (rotunda armillary & bronze portal)
    const interiorCoreLight = new THREE.PointLight(
      initialLight.interiorGlowHex,
      initialLight.interiorGlowIntensity,
      24,
      1.6,
    );
    interiorCoreLight.position.set(0, 6.4, 0);
    scene.add(interiorCoreLight);

    const porticoWarmLight = new THREE.PointLight(
      initialLight.interiorGlowHex,
      initialLight.interiorGlowIntensity * 0.55,
      18,
      1.8,
    );
    porticoWarmLight.position.set(0, 6.2, 8.6);
    scene.add(porticoWarmLight);

    // Build Procedural Materials & Overhauled Cosmic Floating Island Sanctuary
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const materials: SanctuaryMaterials = createSanctuaryMaterials(
      initialPropsRef.current.marbleFinish,
      maxAniso,
    );
    materials.setWindowGlow(initialLight.interiorGlowHex, initialLight.windowEmissiveIntensity);

    const sanctuary: SanctuaryRig = buildSanctuaryRig(materials, isSoftwareGl);
    sanctuary.setBlackHoleAtmosphere(
      initialLight.blackHoleIntensity,
      initialLight.starOpacity,
      initialLight.skyTopHex,
      initialLight.skyHorizonHex,
      initialLight.sunColorHex,
    );
    scene.add(sanctuary.root);

    // Apply initial explode & drafting lines states
    let currentExplode = initialPropsRef.current.explodeAmount;
    let targetExplode = initialPropsRef.current.explodeAmount;
    sanctuary.setExplodeAmount(currentExplode);
    sanctuary.setDraftingLinesVisible(initialPropsRef.current.showDraftingLines);

    // OrbitControls tuned so users can orbit freely above AND tilt gently below the floating island rim
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(initialCam.target.x, initialCam.target.y, initialCam.target.z);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 8.5;
    controls.maxDistance = 122;
    controls.maxPolarAngle = Math.PI * 0.64;
    controls.minPolarAngle = 0.12;
    controls.update();

    // Pre-warm shaders on GPU (skip on software WebGL)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Continuous Animation Loop State
    let isCameraGliding = false;
    let targetFov = initialCam.fov;
    let disposed = false;
    let frameId = 0;
    let renderSeq = 0;
    let lastTimestamp = performance.now();
    let elapsedTime = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          // Pause after software draw finishes so headless browser & UI remain responsive
          frameId = window.setTimeout(cb, 160);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTimestamp) / 1000;
      const dt = Math.min(0.08, Math.max(0.001, rawDt));
      lastTimestamp = now;
      elapsedTime += isSoftwareGl ? Math.min(0.14, Math.max(0.03, rawDt)) : dt;

      // Smooth camera preset glide (or crisp step on software WebGL)
      if (isCameraGliding) {
        if (isSoftwareGl) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLookAt);
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
          isCameraGliding = false;
        } else {
          const lambda = 6.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, lambda, dt);

          if (Math.abs(camera.fov - targetFov) > 0.05) {
            camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, lambda, dt);
            camera.updateProjectionMatrix();
          }

          const posDist = camera.position.distanceTo(_targetCamPos);
          const lookDist = controls.target.distanceTo(_targetLookAt);
          if (posDist < 0.04 && lookDist < 0.03) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
            isCameraGliding = false;
          }
        }
      }

      // Smooth exploded-view separation damping
      if (Math.abs(currentExplode - targetExplode) > 0.001) {
        if (isSoftwareGl) {
          currentExplode = targetExplode;
        } else {
          currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7.5, dt);
          if (Math.abs(currentExplode - targetExplode) < 0.002) {
            currentExplode = targetExplode;
          }
        }
        sanctuary.setExplodeAmount(currentExplode);
      }

      controls.update();

      // Advance all continuous 3D animations (black hole plasma, water ripples, koi, wind, petals, waterfalls, lanterns)
      sanctuary.update(elapsedTime, dt);

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      renderSeq += 1;
      const host = container?.parentElement;
      if (host) {
        host.dataset.renderSeq = String(renderSeq);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    // Cancel camera glide immediately when the user grabs the viewport
    const handleControlsStart = () => {
      isCameraGliding = false;
      onUserOrbitRef.current?.();
    };
    controls.addEventListener('start', handleControlsStart);

    // Resize observer for crisp viewport filling
    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(w, h);
      }
      // Immediately repaint after resize so resizing never exposes a cleared buffer
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', handleResize);

    // WebGL context loss / recovery safety
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglState('fallback');
    };
    const handleContextRestored = () => {
      setWebglState('ready');
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Wire imperative controller for React prop sync
    const paintSoftwareNow = () => {
      if (!isSoftwareGl || disposed) return;
      controls.update();
      renderer.render(scene, camera);
    };

    controllerRef.current = {
      setCameraPreset: (id, immediate = false) => {
        const preset = getCameraPreset(id);
        _targetCamPos.set(preset.position.x, preset.position.y, preset.position.z);
        _targetLookAt.set(preset.target.x, preset.target.y, preset.target.z);
        targetFov = preset.fov;

        if (immediate || isSoftwareGl) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLookAt);
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
          isCameraGliding = false;
          paintSoftwareNow();
        } else {
          isCameraGliding = true;
        }
      },
      setLightingPreset: (id) => {
        const preset = LIGHTING_PRESETS[id];
        sunLight.color.set(preset.sunColorHex);
        sunLight.intensity = preset.sunIntensity;
        sunLight.position.set(preset.sunPosition.x, preset.sunPosition.y, preset.sunPosition.z);

        fillLight.color.set(preset.fillColorHex);
        fillLight.intensity = preset.fillIntensity;

        rimLight.color.set(preset.rimColorHex);
        rimLight.intensity = preset.rimIntensity;

        cosmicPurpleRimLight.color.set(preset.cosmicPurpleRimHex);
        cosmicPurpleRimLight.intensity = preset.cosmicPurpleRimIntensity;

        hemiLight.color.set(preset.hemiSkyHex);
        hemiLight.groundColor.set(preset.hemiGroundHex);
        hemiLight.intensity = preset.hemiIntensity;

        interiorCoreLight.color.set(preset.interiorGlowHex);
        interiorCoreLight.intensity = preset.interiorGlowIntensity;
        porticoWarmLight.color.set(preset.interiorGlowHex);
        porticoWarmLight.intensity = preset.interiorGlowIntensity * 0.55;

        materials.setWindowGlow(preset.interiorGlowHex, preset.windowEmissiveIntensity);
        sanctuary.setBlackHoleAtmosphere(
          preset.blackHoleIntensity,
          preset.starOpacity,
          preset.skyTopHex,
          preset.skyHorizonHex,
          preset.sunColorHex,
        );

        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set(preset.fogHex);
          scene.fog.near = preset.fogNear;
          scene.fog.far = preset.fogFar;
        }

        renderer.toneMappingExposure = preset.exposure;
        if (bloomPass) {
          bloomPass.strength = preset.bloomStrength;
          bloomPass.threshold = preset.bloomThreshold;
        }
        paintSoftwareNow();
      },
      setMarbleFinish: (id) => {
        materials.updateMarbleFinish(id);
        paintSoftwareNow();
      },
      setExplodeTarget: (amount) => {
        targetExplode = Math.max(0, Math.min(1, amount));
        if (isSoftwareGl) {
          currentExplode = targetExplode;
          sanctuary.setExplodeAmount(currentExplode);
          paintSoftwareNow();
        }
      },
      setDraftingLines: (visible) => {
        sanctuary.setDraftingLinesVisible(visible);
        paintSoftwareNow();
      },
    };

    // Render first frame before signalling ready so initial paint is never blank
    tick();

    queueMicrotask(() => {
      if (!disposed) setWebglState('ready');
    });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlsStart);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      sanctuary.dispose();
      materials.dispose();
      composer?.dispose();
      envTarget.dispose();
      renderer.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Sync camera preset changes
  useEffect(() => {
    controllerRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset, cameraTransitionNonce]);

  // Sync lighting preset changes
  useEffect(() => {
    controllerRef.current?.setLightingPreset(lightingPreset);
  }, [lightingPreset]);

  // Sync marble finish changes
  useEffect(() => {
    controllerRef.current?.setMarbleFinish(marbleFinish);
  }, [marbleFinish]);

  // Sync explode slider changes
  useEffect(() => {
    controllerRef.current?.setExplodeTarget(explodeAmount);
  }, [explodeAmount]);

  // Sync architectural drafting line overlay
  useEffect(() => {
    controllerRef.current?.setDraftingLines(showDraftingLines);
  }, [showDraftingLines]);

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      data-testid="sanctuary-canvas"
      data-ready={webglState === 'ready' ? 'true' : 'false'}
      data-camera={cameraPreset}
      data-lighting={lightingPreset}
      data-marble={marbleFinish}
      data-explode={Math.round(explodeAmount * 100)}
      data-lines={showDraftingLines ? 'on' : 'off'}
    >
      {/* Dedicated empty mount node for the WebGL canvas */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Aurelian Archive floating cosmic sanctuary viewport. Drag to orbit, scroll to zoom."
        role="img"
      />

      {webglState === 'fallback' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b101d] text-stone-100 px-6 text-center">
          <h2 className="font-serif text-2xl font-medium tracking-tight">
            Aurelian Archive Sanctuary
          </h2>
          <p className="mt-2 max-w-md text-sm text-stone-300">
            WebGL rendering is currently unavailable in this browser context. Please enable hardware or software WebGL acceleration to inspect the 3D floating cosmic sanctuary.
          </p>
        </div>
      )}
    </div>
  );
}
