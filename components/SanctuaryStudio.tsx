'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import {
  CAMERA_PRESETS,
  type CameraPresetId,
  type LightingPresetId,
  type MarbleFinishId,
} from '@/lib/architectureConfig';
import ControlDock from './ControlDock';

const SanctuaryCanvas = dynamic(() => import('./SanctuaryCanvas'), {
  ssr: false,
  loading: () => (
    <div
      className="w-full h-full bg-[#0b101d]"
      aria-label="Loading 3D white marble sanctuary viewport"
    />
  ),
});

export default function SanctuaryStudio() {
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('establishing');
  const [cameraTransitionNonce, setCameraTransitionNonce] = useState(0);
  const [lightingPreset, setLightingPreset] = useState<LightingPresetId>('eclipse');
  const [marbleFinish, setMarbleFinish] = useState<MarbleFinishId>('carrara');
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [showDraftingLines, setShowDraftingLines] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleSelectCamera = useCallback((id: CameraPresetId) => {
    setCameraPreset(id);
    setCameraTransitionNonce((n) => n + 1);
  }, []);

  const handleReset = useCallback(() => {
    setCameraPreset('establishing');
    setCameraTransitionNonce((n) => n + 1);
    setLightingPreset('eclipse');
    setMarbleFinish('carrara');
    setExplodeAmount(0);
    setShowDraftingLines(false);
  }, []);

  // Keyboard shortcuts: 1-5 for camera presets, H to toggle controls, R to reset
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'h') {
        setIsCollapsed((prev) => !prev);
        return;
      }
      if (key === 'r') {
        handleReset();
        return;
      }

      const matched = CAMERA_PRESETS.find((preset) => preset.shortcut === key);
      if (matched) {
        handleSelectCamera(matched.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleReset, handleSelectCamera]);

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      <SanctuaryCanvas
        cameraPreset={cameraPreset}
        cameraTransitionNonce={cameraTransitionNonce}
        lightingPreset={lightingPreset}
        marbleFinish={marbleFinish}
        explodeAmount={explodeAmount}
        showDraftingLines={showDraftingLines}
      />

      <ControlDock
        cameraPreset={cameraPreset}
        lightingPreset={lightingPreset}
        marbleFinish={marbleFinish}
        explodeAmount={explodeAmount}
        showDraftingLines={showDraftingLines}
        isCollapsed={isCollapsed}
        onSelectCamera={handleSelectCamera}
        onSelectLighting={setLightingPreset}
        onSelectMarble={setMarbleFinish}
        onChangeExplode={setExplodeAmount}
        onToggleDraftingLines={() => setShowDraftingLines((prev) => !prev)}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        onReset={handleReset}
      />
    </main>
  );
}
