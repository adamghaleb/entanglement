// ============================================================================
// Zustand Store — Global state management for the Entanglement simulation
// Bridges the pure-logic engine with React UI
// ============================================================================

import { create } from "zustand";
import type {
  EntanglementMode,
  EngineConfig,
  SimulationStats,
  Particle,
  EntanglementPair,
  Effect,
  PotentialWell,
} from "./engine/types";
import {
  DEFAULT_CONFIG,
  EntanglementMode as Mode,
  ENTANGLEMENT_MODE_LABELS,
  ENTANGLEMENT_MODE_DESCRIPTIONS,
} from "./engine/types";

// ─── Store State Interface ──────────────────────────────────────────────────

export interface EntanglementStore {
  // Simulation state (synced from engine each frame)
  stats: SimulationStats;
  mode: EntanglementMode;
  modeLabel: string;
  modeDescription: string;

  // Configuration (user-adjustable)
  config: EngineConfig;

  // UI state
  running: boolean;
  showInstructions: boolean;
  showStats: boolean;
  showControls: boolean;
  debugMode: boolean;

  // Actions
  setMode: (mode: EntanglementMode) => void;
  cycleMode: () => void;
  setRunning: (running: boolean) => void;
  toggleRunning: () => void;
  setShowInstructions: (show: boolean) => void;
  setShowStats: (show: boolean) => void;
  setShowControls: (show: boolean) => void;
  setDebugMode: (debug: boolean) => void;
  updateStats: (stats: SimulationStats) => void;
  updateConfig: (partial: Partial<EngineConfig>) => void;
  resetConfig: () => void;
  syncMode: (mode: EntanglementMode) => void;
}

// ─── Store Creation ─────────────────────────────────────────────────────────

export const useEntanglementStore = create<EntanglementStore>((set, get) => ({
  // Initial state
  stats: {
    totalParticles: 0,
    entangledPairs: 0,
    measurementCount: 0,
    decoherenceEvents: 0,
    fps: 60,
    frameTime: 0,
  },

  mode: Mode.Position,
  modeLabel: ENTANGLEMENT_MODE_LABELS[Mode.Position],
  modeDescription: ENTANGLEMENT_MODE_DESCRIPTIONS[Mode.Position],

  config: { ...DEFAULT_CONFIG },

  running: true,
  showInstructions: true,
  showStats: true,
  showControls: false,
  debugMode: false,

  // Actions
  setMode: (mode) =>
    set({
      mode,
      modeLabel: ENTANGLEMENT_MODE_LABELS[mode],
      modeDescription: ENTANGLEMENT_MODE_DESCRIPTIONS[mode],
    }),

  cycleMode: () => {
    const { mode } = get();
    const modes = Object.values(Mode) as EntanglementMode[];
    const currentIndex = modes.indexOf(mode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    set({
      mode: nextMode,
      modeLabel: ENTANGLEMENT_MODE_LABELS[nextMode],
      modeDescription: ENTANGLEMENT_MODE_DESCRIPTIONS[nextMode],
    });
  },

  setRunning: (running) => set({ running }),
  toggleRunning: () => set((s) => ({ running: !s.running })),
  setShowInstructions: (show) => set({ showInstructions: show }),
  setShowStats: (show) => set({ showStats: show }),
  setShowControls: (show) => set({ showControls: show }),
  setDebugMode: (debug) => set({ debugMode: debug }),

  updateStats: (stats) => set({ stats }),

  updateConfig: (partial) =>
    set((s) => ({ config: { ...s.config, ...partial } })),

  resetConfig: () => set({ config: { ...DEFAULT_CONFIG } }),

  syncMode: (mode) =>
    set({
      mode,
      modeLabel: ENTANGLEMENT_MODE_LABELS[mode],
      modeDescription: ENTANGLEMENT_MODE_DESCRIPTIONS[mode],
    }),
}));
