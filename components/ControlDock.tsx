'use client';

import {
  ChevronDown,
  ChevronUp,
  Layers,
  PenTool,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  LIGHTING_PRESETS,
  MARBLE_FINISHES,
  type CameraPresetId,
  type LightingPresetId,
  type MarbleFinishId,
} from '@/lib/architectureConfig';

export interface ControlDockProps {
  cameraPreset: CameraPresetId;
  lightingPreset: LightingPresetId;
  marbleFinish: MarbleFinishId;
  explodeAmount: number;
  showDraftingLines: boolean;
  isCollapsed: boolean;
  onSelectCamera: (id: CameraPresetId) => void;
  onSelectLighting: (id: LightingPresetId) => void;
  onSelectMarble: (id: MarbleFinishId) => void;
  onChangeExplode: (amount: number) => void;
  onToggleDraftingLines: () => void;
  onToggleCollapse: () => void;
  onReset: () => void;
}

const LIGHTING_LIST: LightingPresetId[] = ['morning', 'golden', 'twilight'];
const MARBLE_LIST: MarbleFinishId[] = ['carrara', 'calacatta', 'alabaster'];

export default function ControlDock({
  cameraPreset,
  lightingPreset,
  marbleFinish,
  explodeAmount,
  showDraftingLines,
  isCollapsed,
  onSelectCamera,
  onSelectLighting,
  onSelectMarble,
  onChangeExplode,
  onToggleDraftingLines,
  onToggleCollapse,
  onReset,
}: ControlDockProps) {
  const isDark = LIGHTING_PRESETS[lightingPreset].isDarkTheme;
  const explodePercent = Math.round(explodeAmount * 100);

  // Solid / translucent rgba surfaces (never backdrop-filter over WebGL)
  const dockSurface = isDark
    ? 'bg-[#171d27]/95 text-[#ece8e1] border-[#303b4d]'
    : 'bg-[#f7f5f0]/95 text-[#221f1b] border-[#d6d0c5]';

  const mutedText = isDark ? 'text-[#a3adbd]' : 'text-[#665f55]';
  const dividerClass = isDark ? 'bg-[#2c3647]' : 'bg-[#dcd6cb]';

  const tabGroupBg = isDark ? 'bg-[#10151d]' : 'bg-[#eae5dc]';
  const activeTabClass = isDark
    ? 'bg-[#2a3548] text-[#f8f5ef] shadow-xs'
    : 'bg-[#ffffff] text-[#1f1c18] shadow-xs';
  const inactiveTabClass = isDark
    ? 'text-[#aeb7c6] hover:text-[#f2eee7]'
    : 'text-[#5b554c] hover:text-[#1f1c18]';

  return (
    <>
      {/* Top-Left Minimal Architectural Title Lockup (Unobstructed Viewport) */}
      <header className="pointer-events-none fixed top-5 left-5 sm:top-6 sm:left-7 z-20 max-w-[85vw]">
        <div
          className={`inline-block rounded-lg border px-4 py-2.5 transition-colors duration-200 ${
            isDark
              ? 'bg-[#151b25]/88 border-[#2d384a] text-[#f3efe8]'
              : 'bg-[#f8f6f2]/88 border-[#dad4c9] text-[#1f1c18]'
          }`}
        >
          <h1 className="font-serif text-xl sm:text-2xl font-medium tracking-tight leading-none whitespace-nowrap">
            Aurelian Archive
          </h1>
          <p className={`mt-1 text-xs leading-none whitespace-nowrap ${mutedText}`}>
            White Marble Sanctuary <span aria-hidden="true">·</span> Classical Order
          </p>
        </div>
      </header>

      {/* Collapsible Unified Bottom Control Dock */}
      <aside
        aria-label="Architectural model controls"
        className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 w-[min(960px,94vw)] flex flex-col items-center pointer-events-none"
      >
        {/* Collapse / Expand Handle Attached to Top Edge of Dock */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!isCollapsed}
          aria-controls="sanctuary-control-panel"
          className={`pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-t-lg border border-b-0 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-700 ${
            isCollapsed ? 'rounded-b-lg border-b shadow-md' : ''
          } ${dockSurface}`}
        >
          {isCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {/* Main Horizontal Control Panel */}
        <div
          id="sanctuary-control-panel"
          hidden={isCollapsed}
          className={`pointer-events-auto w-full rounded-xl border shadow-lg px-3.5 sm:px-4 py-2.5 sm:py-3 transition-colors duration-200 ${dockSurface}`}
        >
          {/* Top Row: Camera Viewpoints + Utility Actions */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0 overflow-x-auto">
              <span className={`hidden sm:inline text-xs font-medium whitespace-nowrap shrink-0 ${mutedText}`}>
                Viewpoint
              </span>
              <div
                role="group"
                aria-label="Camera viewpoints"
                className={`inline-flex items-center gap-0.5 p-1 rounded-lg shrink-0 ${tabGroupBg}`}
              >
                {CAMERA_PRESETS.map((preset) => {
                  const active = cameraPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectCamera(preset.id)}
                      aria-pressed={active}
                      title={`${preset.label} (${preset.shortcut})`}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                        active ? activeTabClass : inactiveTabClass
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Utility Controls: Drafting Lines & Reset */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleDraftingLines}
                aria-pressed={showDraftingLines}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                  showDraftingLines
                    ? isDark
                      ? 'bg-[#c8a463] text-[#171410] border-[#c8a463]'
                      : 'bg-[#23201c] text-[#f7f4ee] border-[#23201c]'
                    : isDark
                      ? 'bg-transparent text-[#c8d0de] border-[#334054] hover:bg-[#222c3c]'
                      : 'bg-transparent text-[#3d3832] border-[#cfc8bc] hover:bg-[#ece7df]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Drafting Lines</span>
                <span className="sm:hidden">Lines</span>
              </button>

              <button
                type="button"
                onClick={onReset}
                aria-label="Reset camera and architectural inspection"
                title="Reset view (R)"
                className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors duration-150 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                  isDark
                    ? 'border-[#334054] text-[#c8d0de] hover:bg-[#222c3c]'
                    : 'border-[#cfc8bc] text-[#3d3832] hover:bg-[#ece7df]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className={`my-2 h-px w-full ${dividerClass}`} />

          {/* Bottom Row: Atmosphere, Marble Finish Swatches & Exploded Section Slider */}
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
            {/* Atmosphere Lighting Selector */}
            <div className="flex items-center gap-2 min-w-0 max-w-full overflow-x-auto">
              <Sun className={`w-3.5 h-3.5 shrink-0 ${mutedText}`} aria-hidden="true" />
              <div
                role="group"
                aria-label="Lighting atmosphere"
                className={`inline-flex items-center gap-0.5 p-1 rounded-lg shrink-0 ${tabGroupBg}`}
              >
                {LIGHTING_LIST.map((id) => {
                  const preset = LIGHTING_PRESETS[id];
                  const active = lightingPreset === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectLighting(id)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                        active ? activeTabClass : inactiveTabClass
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Marble Finish Swatches */}
            <div className="flex items-center gap-2 min-w-0 max-w-full overflow-x-auto">
              <span className={`hidden sm:inline text-xs font-medium whitespace-nowrap shrink-0 ${mutedText}`}>
                Marble
              </span>
              <div
                role="group"
                aria-label="Marble finish"
                className="inline-flex items-center gap-1.5 shrink-0"
              >
                {MARBLE_LIST.map((id) => {
                  const spec = MARBLE_FINISHES[id];
                  const active = marbleFinish === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectMarble(id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 ${
                        active
                          ? isDark
                            ? 'bg-[#2a3548] border-[#667896] text-[#f8f5ef]'
                            : 'bg-[#ffffff] border-[#26231e] text-[#1f1c18]'
                          : isDark
                            ? 'bg-transparent border-[#2c3647] text-[#adb6c5] hover:border-[#4b5c78]'
                            : 'bg-transparent border-[#d6d0c5] text-[#5c564d] hover:border-[#a79f91]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${spec.swatchHex} 38%, ${spec.swatchVeinHex} 52%, ${spec.swatchHex} 72%)`,
                        }}
                      />
                      <span>{spec.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Architectural Exploded Layer Slider */}
            <div className="flex items-center gap-2 min-w-[165px] flex-1 max-w-[225px]">
              <Layers className={`w-3.5 h-3.5 shrink-0 ${mutedText}`} aria-hidden="true" />
              <label
                htmlFor="explode-layers-slider"
                className={`text-xs font-medium whitespace-nowrap shrink-0 ${mutedText}`}
              >
                Explode
              </label>
              <input
                id="explode-layers-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={explodePercent}
                onChange={(e) => onChangeExplode(Number(e.target.value) / 100)}
                className="arch-slider w-full"
                aria-valuetext={`${explodePercent}% separated`}
              />
              <span className="font-mono text-xs tabular-nums w-8 text-right shrink-0">
                {explodePercent}%
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
