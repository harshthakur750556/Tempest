'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  LIGHTING_PRESETS,
  getCameraPreset,
  type CameraPresetId,
  type LightingPresetId,
  type MarbleFinishId,
} from '@/lib/architectureConfig';
import { createSkyGradientTexture } from '@/lib/three/marbleTextures';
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
  requestRender: () => void;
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
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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

    // Scene, camera & atmospheric fog
    const scene = new THREE.Scene();
    const initialLight = LIGHTING_PRESETS[initialPropsRef.current.lightingPreset];
    scene.fog = new THREE.Fog(initialLight.fogHex, initialLight.fogNear, initialLight.fogFar);

    const initialCam = getCameraPreset(initialPropsRef.current.cameraPreset);
    const camera = new THREE.PerspectiveCamera(initialCam.fov, width / height, 0.25, 280);
    camera.position.set(initialCam.position.x, initialCam.position.y, initialCam.position.z);

    // Mandatory Studio Environment Reflection via RoomEnvironment on all devices
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Atmospheric Sky Dome
    const skyGeo = new THREE.SphereGeometry(185, 24, 16);
    let skyTexture = createSkyGradientTexture(
      initialLight.skyTopHex,
      initialLight.skyHorizonHex,
      initialLight.fogHex,
    );
    const skyMat = new THREE.MeshBasicMaterial({
      map: skyTexture,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // Balanced Warm/Cool Three-Point + Hemisphere + Interior Glow Lighting Rig
    const sunLight = new THREE.DirectionalLight(initialLight.sunColorHex, initialLight.sunIntensity);
    sunLight.position.set(
      initialLight.sunPosition.x,
      initialLight.sunPosition.y,
      initialLight.sunPosition.z,
    );
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 95;
    const shadowBound = 28;
    sunLight.shadow.camera.left = -shadowBound;
    sunLight.shadow.camera.right = shadowBound;
    sunLight.shadow.camera.top = shadowBound;
    sunLight.shadow.camera.bottom = -shadowBound;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(initialLight.fillColorHex, initialLight.fillIntensity);
    fillLight.position.set(-26, 18, -16);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(initialLight.rimColorHex, initialLight.rimIntensity);
    rimLight.position.set(-14, 22, -32);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSkyHex,
      initialLight.hemiGroundHex,
      initialLight.hemiIntensity,
    );
    scene.add(hemiLight);

    // Warm interior sanctuary illumination (highlights rotunda armillary & bronze portal)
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

    // Build Procedural Materials & Hierarchical White Marble Sanctuary Model
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const materials: SanctuaryMaterials = createSanctuaryMaterials(
      initialPropsRef.current.marbleFinish,
      maxAniso,
    );
    materials.setWindowGlow(initialLight.interiorGlowHex, initialLight.windowEmissiveIntensity);

    const sanctuary: SanctuaryRig = buildSanctuaryRig(materials);
    scene.add(sanctuary.root);

    // Apply initial explode & drafting lines states
    let currentExplode = initialPropsRef.current.explodeAmount;
    let targetExplode = initialPropsRef.current.explodeAmount;
    sanctuary.setExplodeAmount(currentExplode);
    sanctuary.setDraftingLinesVisible(initialPropsRef.current.showDraftingLines);

    // OrbitControls tuned for dignified architectural inspection
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(initialCam.target.x, initialCam.target.y, initialCam.target.z);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 8.5;
    controls.maxDistance = 76;
    controls.maxPolarAngle = Math.PI * 0.485; // Keep camera above the travertine plaza
    controls.minPolarAngle = 0.12;
    controls.update();

    // Pre-warm shaders on GPU (skip on software WebGL)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Transition state
    let isCameraGliding = false;
    let targetFov = initialCam.fov;
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let renderSeq = 0;
    let lastTimestamp = performance.now();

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
          // On-demand static scene: yield briefly after fence completes so UI stays responsive
          frameId = window.setTimeout(cb, 16);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;

        const dt = Math.min(0.08, Math.max(0.001, (now - lastTimestamp) / 1000));
        lastTimestamp = now;

        let needsFollowUp = false;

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
            } else {
              needsFollowUp = true;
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
            } else {
              needsFollowUp = true;
            }
          }
          sanctuary.setExplodeAmount(currentExplode);
          // Subtly rotate interior armillary sphere as the sanctuary opens up
          sanctuary.armillaryRings.rotation.y = currentExplode * Math.PI * 0.75;
        }

        const didDamp = controls.update();
        if (didDamp && !isSoftwareGl) {
          needsFollowUp = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed) {
            renderSeq += 1;
            const host = container?.parentElement;
            if (host) {
              host.dataset.renderSeq = String(renderSeq);
            }
          }
          if (renderDirty || needsFollowUp) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    // Cancel camera glide immediately when the user grabs the viewport
    const handleControlsStart = () => {
      isCameraGliding = false;
      onUserOrbitRef.current?.();
    };
    const handleControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlsStart);
    controls.addEventListener('change', handleControlsChange);

    // Resize observer for crisp viewport filling
    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // WebGL context loss / recovery safety
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglState('fallback');
    };
    const handleContextRestored = () => {
      setWebglState('ready');
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Wire imperative controller for React prop sync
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
        } else {
          isCameraGliding = true;
        }
        lastTimestamp = performance.now();
        requestRender();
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

        hemiLight.color.set(preset.hemiSkyHex);
        hemiLight.groundColor.set(preset.hemiGroundHex);
        hemiLight.intensity = preset.hemiIntensity;

        interiorCoreLight.color.set(preset.interiorGlowHex);
        interiorCoreLight.intensity = preset.interiorGlowIntensity;
        porticoWarmLight.color.set(preset.interiorGlowHex);
        porticoWarmLight.intensity = preset.interiorGlowIntensity * 0.55;

        materials.setWindowGlow(preset.interiorGlowHex, preset.windowEmissiveIntensity);

        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set(preset.fogHex);
          scene.fog.near = preset.fogNear;
          scene.fog.far = preset.fogFar;
        }

        const nextSky = createSkyGradientTexture(
          preset.skyTopHex,
          preset.skyHorizonHex,
          preset.fogHex,
        );
        skyMat.map = nextSky;
        skyMat.needsUpdate = true;
        skyTexture.dispose();
        skyTexture = nextSky;

        renderer.toneMappingExposure = preset.exposure;
        requestRender();
      },
      setMarbleFinish: (id) => {
        materials.updateMarbleFinish(id);
        requestRender();
      },
      setExplodeTarget: (amount) => {
        targetExplode = Math.max(0, Math.min(1, amount));
        lastTimestamp = performance.now();
        requestRender();
      },
      setDraftingLines: (visible) => {
        sanctuary.setDraftingLinesVisible(visible);
        requestRender();
      },
      requestRender,
    };

    queueMicrotask(() => {
      if (!disposed) setWebglState('ready');
    });
    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlsStart);
      controls.removeEventListener('change', handleControlsChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      sanctuary.dispose();
      materials.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      skyTexture.dispose();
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
        aria-label="Interactive 3D white marble archive sanctuary viewport. Drag to orbit, scroll to zoom."
        role="img"
      />

      {webglState === 'fallback' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#e5e9ee] text-stone-800 px-6 text-center">
          <h2 className="font-serif text-2xl font-medium tracking-tight">
            Aurelian Archive Sanctuary
          </h2>
          <p className="mt-2 max-w-md text-sm text-stone-600">
            WebGL rendering is currently unavailable in this browser context. Please enable hardware or software WebGL acceleration to inspect the 3D marble architecture.
          </p>
        </div>
      )}
    </div>
  );
}
