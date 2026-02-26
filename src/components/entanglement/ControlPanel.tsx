"use client";

import Link from "next/link";
import { useEntanglementStore } from "@/lib/store";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EntanglementMode,
  ENTANGLEMENT_MODE_LABELS,
  ENTANGLEMENT_MODE_ORDER,
} from "@/lib/engine/types";

export default function ControlPanel() {
  const showControls = useEntanglementStore((s) => s.showControls);
  const setShowControls = useEntanglementStore((s) => s.setShowControls);
  const running = useEntanglementStore((s) => s.running);
  const toggleRunning = useEntanglementStore((s) => s.toggleRunning);
  const config = useEntanglementStore((s) => s.config);
  const updateConfig = useEntanglementStore((s) => s.updateConfig);
  const resetConfig = useEntanglementStore((s) => s.resetConfig);
  const mode = useEntanglementStore((s) => s.mode);
  const setMode = useEntanglementStore((s) => s.setMode);
  const showStats = useEntanglementStore((s) => s.showStats);
  const setShowStats = useEntanglementStore((s) => s.setShowStats);

  return (
    <>
      {/* Top-left: Back + Settings */}
      <div className="fixed top-5 left-5 z-30 flex items-center gap-2">
        <Link
          href="/"
          className="w-8 h-8 flex items-center justify-center border border-white/[0.06] rounded-full text-white/30 hover:text-white/60 hover:border-white/15 transition-all bg-black/20 backdrop-blur-sm"
          title="Back"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
        </Link>

        <button
          onClick={() => setShowControls(!showControls)}
          className={`w-8 h-8 flex items-center justify-center border rounded-full transition-all backdrop-blur-sm ${
            showControls
              ? "border-white/15 text-white/60 bg-white/[0.04]"
              : "border-white/[0.06] text-white/25 hover:text-white/50 hover:border-white/15 bg-black/20"
          }`}
          title="Toggle Controls"
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
            />
          </svg>
        </button>

        <button
          onClick={toggleRunning}
          className="w-8 h-8 flex items-center justify-center border border-white/[0.06] rounded-full text-white/25 hover:text-white/50 hover:border-white/15 transition-all bg-black/20 backdrop-blur-sm"
          title={running ? "Pause" : "Play"}
        >
          {running ? (
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          ) : (
            <svg
              className="w-3 h-3 ml-0.5"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      </div>

      {/* Panel */}
      {showControls && (
        <div className="fixed top-16 left-5 z-30 w-60 max-h-[calc(100vh-100px)] overflow-y-auto">
          <div className="bg-black/60 border border-white/[0.06] rounded-xl backdrop-blur-md p-4 space-y-5">
            {/* Mode Select */}
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/25">
                Mode
              </label>
              <Select
                value={mode}
                onValueChange={(v) => setMode(v as EntanglementMode)}
              >
                <SelectTrigger className="bg-white/[0.03] border-white/[0.06] text-white/60 text-[11px] h-7 font-mono">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-black/95 border-white/[0.08] backdrop-blur-xl">
                  {ENTANGLEMENT_MODE_ORDER.map((m) => (
                    <SelectItem
                      key={m}
                      value={m}
                      className="text-white/60 text-[11px] font-mono focus:bg-white/[0.06] focus:text-white/80"
                    >
                      {ENTANGLEMENT_MODE_LABELS[m]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="h-px bg-white/[0.04]" />

            {/* Sliders */}
            <SliderControl
              label="Brownian"
              value={config.brownianStrength}
              display={config.brownianStrength.toFixed(2)}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => updateConfig({ brownianStrength: v })}
            />
            <SliderControl
              label="Damping"
              value={config.particleDamping}
              display={config.particleDamping.toFixed(3)}
              min={0.9}
              max={1}
              step={0.001}
              onChange={(v) => updateConfig({ particleDamping: v })}
            />
            <SliderControl
              label="Entangle Dist"
              value={config.entangleDistance}
              display={`${config.entangleDistance}px`}
              min={20}
              max={150}
              step={5}
              onChange={(v) => updateConfig({ entangleDistance: v })}
            />
            <SliderControl
              label="Decoherence"
              value={config.decoherenceChance}
              display={`${(config.decoherenceChance * 100).toFixed(0)}%`}
              min={0}
              max={0.5}
              step={0.01}
              onChange={(v) => updateConfig({ decoherenceChance: v })}
            />
            <SliderControl
              label="Size"
              value={config.particleRadius}
              display={`${config.particleRadius}px`}
              min={1}
              max={8}
              step={0.5}
              onChange={(v) => updateConfig({ particleRadius: v })}
            />

            <div className="h-px bg-white/[0.04]" />

            {/* Toggles */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/25">
                Stats
              </span>
              <Switch
                checked={showStats}
                onCheckedChange={setShowStats}
                className="scale-75 origin-right data-[state=checked]:bg-white/20"
              />
            </div>

            {/* Reset */}
            <button
              onClick={resetConfig}
              className="w-full py-1.5 text-[10px] font-mono uppercase tracking-[0.15em] text-white/20 hover:text-white/40 border border-white/[0.04] rounded-lg hover:border-white/[0.08] transition-all"
            >
              Reset Defaults
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function SliderControl({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/25">
          {label}
        </span>
        <span className="text-[10px] font-mono text-white/30 tabular-nums">
          {display}
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
        className="py-0.5"
      />
    </div>
  );
}
