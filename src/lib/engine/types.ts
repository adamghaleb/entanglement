// ============================================================================
// Entanglement Engine — Core Type System
// FAANG-grade quantum-inspired particle simulation
// ============================================================================

/** 2D vector — the fundamental spatial primitive */
export interface Vec2 {
  x: number;
  y: number;
}

/** Unique particle identifier */
export type ParticleId = string;

/** Unique entanglement pair identifier */
export type EntanglementId = string;

/** Unique effect identifier */
export type EffectId = string;

// ─── Entanglement Mode ──────────────────────────────────────────────────────

export enum EntanglementMode {
  /** Mirror movement (inverted). Default mode. */
  Position = "POSITION",
  /** Both rotate in opposite directions. Stopping one stops both. */
  Spin = "SPIN",
  /** Pulsing one brighter dims the partner (conservation of energy). */
  Energy = "ENERGY",
  /** Unobserved particles are probability clouds until measured. */
  Superposition = "SUPERPOSITION",
}

export const ENTANGLEMENT_MODE_ORDER: EntanglementMode[] = [
  EntanglementMode.Position,
  EntanglementMode.Spin,
  EntanglementMode.Energy,
  EntanglementMode.Superposition,
];

export const ENTANGLEMENT_MODE_LABELS: Record<EntanglementMode, string> = {
  [EntanglementMode.Position]: "Position Entanglement",
  [EntanglementMode.Spin]: "Spin Entanglement",
  [EntanglementMode.Energy]: "Energy Entanglement",
  [EntanglementMode.Superposition]: "Superposition",
};

export const ENTANGLEMENT_MODE_DESCRIPTIONS: Record<EntanglementMode, string> =
  {
    [EntanglementMode.Position]:
      "Moving one particle mirrors the other inversely.",
    [EntanglementMode.Spin]:
      "Particles rotate in opposite directions. Stop one, stop both.",
    [EntanglementMode.Energy]:
      "Clicking one pulses brighter; partner dims (energy conservation).",
    [EntanglementMode.Superposition]:
      "Unobserved particles exist as probability clouds. Click to collapse.",
  };

// ─── Quantum State ──────────────────────────────────────────────────────────

export enum QuantumState {
  /** Classical / definite state — observed or never superposed */
  Collapsed = "COLLAPSED",
  /** In superposition — fuzzy probability cloud */
  Superposed = "SUPERPOSED",
  /** Being measured — transitioning from superposed to collapsed */
  Collapsing = "COLLAPSING",
}

// ─── Particle ───────────────────────────────────────────────────────────────

export interface Particle {
  id: ParticleId;

  // Verlet integration state (position-based)
  pos: Vec2; // current position
  prevPos: Vec2; // previous position (velocity is implicit: pos - prevPos)
  accel: Vec2; // accumulated acceleration for this frame

  // Physical properties
  radius: number;
  mass: number;
  damping: number; // velocity damping [0..1], closer to 1 = less damping

  // Quantum properties
  quantumState: QuantumState;
  superpositionPhase: number; // phase for probability cloud shimmer [0..2π]
  superpositionRadius: number; // current radius of probability cloud
  collapseProgress: number; // 0 = fully superposed, 1 = fully collapsed

  // Entanglement
  entanglementId: EntanglementId | null; // which pair this particle belongs to
  partnerId: ParticleId | null; // the other particle in the pair

  // Spin state (for Spin mode)
  spinAngle: number; // current rotation angle in radians
  spinVelocity: number; // angular velocity in rad/s

  // Energy state (for Energy mode)
  energy: number; // normalized energy [0..1], default 0.5
  energyPulsePhase: number; // phase for energy pulse animation

  // Visual state
  color: { h: number; s: number; l: number }; // HSL color
  alpha: number; // opacity [0..1]
  glowIntensity: number; // extra glow radius multiplier
  trail: Vec2[]; // position history for motion trail
  trailMaxLength: number;

  // Lifecycle
  alive: boolean;
  deathProgress: number; // 0 = alive, 0..1 = death animation progress
  birthTime: number; // timestamp of creation

  // Interaction state
  isDragged: boolean;
  dragOffset: Vec2;

  // Brownian motion
  brownianForce: Vec2; // current Brownian force vector
  brownianTimer: number; // time until next force change
}

// ─── Entanglement Pair ──────────────────────────────────────────────────────

export interface EntanglementPair {
  id: EntanglementId;
  particleA: ParticleId;
  particleB: ParticleId;

  // Thread visual state
  threadPhase: number; // sinusoidal wave phase
  threadAmplitude: number; // wave amplitude (oscillates)
  threadFrequency: number; // wave frequency
  threadGlow: number; // glow intensity [0..1]

  // Pair color
  hue: number; // base hue for the pair

  // Decoherence tracking
  coherence: number; // 1.0 = perfectly entangled, 0 = broken
  decoherenceRate: number; // how fast coherence decays on collision

  // State
  alive: boolean;
  breakProgress: number; // 0 = intact, 0..1 = breaking animation
  createdAt: number;
}

// ─── Visual Effects ─────────────────────────────────────────────────────────

export enum EffectType {
  /** Radial shockwave from measurement collapse */
  WaveFunctionCollapse = "WAVE_FUNCTION_COLLAPSE",
  /** Flash when particles are measured */
  MeasurementFlash = "MEASUREMENT_FLASH",
  /** Spark when entanglement breaks */
  DecoherenceSpark = "DECOHERENCE_SPARK",
  /** Death animation when particle is destroyed */
  ParticleDestruction = "PARTICLE_DESTRUCTION",
  /** Formation glow when entanglement is created */
  EntanglementFormation = "ENTANGLEMENT_FORMATION",
  /** Energy pulse ripple */
  EnergyPulse = "ENERGY_PULSE",
  /** Ripple effect from measurement */
  MeasurementRipple = "MEASUREMENT_RIPPLE",
}

export interface Effect {
  id: EffectId;
  type: EffectType;
  pos: Vec2;
  startTime: number;
  duration: number; // total duration in ms
  progress: number; // [0..1]
  radius: number; // current effect radius
  maxRadius: number;
  color: { h: number; s: number; l: number };
  alpha: number;
  alive: boolean;
  metadata: Record<string, number>; // type-specific data
}

// ─── Potential Well ─────────────────────────────────────────────────────────

export interface PotentialWell {
  id: string;
  pos: Vec2;
  radius: number;
  strength: number; // attractive force magnitude
  alive: boolean;
  createdAt: number;
  visualPhase: number; // for animation
}

// ─── Simulation Stats ───────────────────────────────────────────────────────

export interface SimulationStats {
  totalParticles: number;
  entangledPairs: number;
  measurementCount: number;
  decoherenceEvents: number;
  fps: number;
  frameTime: number;
}

// ─── Engine Configuration ───────────────────────────────────────────────────

export interface EngineConfig {
  // Particles
  initialParticleCount: number;
  maxParticles: number;
  particleRadius: number;
  particleMass: number;
  particleDamping: number;

  // Brownian motion (Langevin equation inspired)
  brownianStrength: number; // magnitude of random forces
  brownianChangeRate: number; // how often force direction changes (Hz)

  // Entanglement
  entangleDistance: number; // proximity threshold in px
  decoherenceChance: number; // probability of decoherence on collision [0..1]
  maxEntanglements: number;

  // Physics
  timeStep: number; // fixed dt for Verlet integration
  gravity: Vec2; // global gravity (usually {0, 0})
  boundaryDamping: number; // velocity reflection multiplier at walls

  // Spatial hash
  cellSize: number; // grid cell size for spatial hashing

  // Trail
  trailLength: number;
  trailUpdateInterval: number; // ms between trail point captures

  // Visual
  glowBlurRadius: number;
  threadWaveSegments: number; // segments per entanglement thread line
  superpositionCloudSamples: number;

  // Potential wells
  wellDragRadius: number;
  wellStrength: number;
  wellMaxLifetime: number; // ms before well dissipates

  // Performance
  maxEffects: number;
  spatialHashEnabled: boolean;
}

export const DEFAULT_CONFIG: EngineConfig = {
  initialParticleCount: 200,
  maxParticles: 500,
  particleRadius: 3,
  particleMass: 1.0,
  particleDamping: 0.998,

  brownianStrength: 0.15,
  brownianChangeRate: 2.0,

  entangleDistance: 50,
  decoherenceChance: 0.15,
  maxEntanglements: 100,

  timeStep: 1 / 60,
  gravity: { x: 0, y: 0 },
  boundaryDamping: 0.7,

  cellSize: 60,

  trailLength: 12,
  trailUpdateInterval: 50,

  glowBlurRadius: 15,
  threadWaveSegments: 40,
  superpositionCloudSamples: 8,

  wellDragRadius: 80,
  wellStrength: 0.02,
  wellMaxLifetime: 5000,

  maxEffects: 50,
  spatialHashEnabled: true,
};

// ─── Input / Interaction State ──────────────────────────────────────────────

export interface InputState {
  mousePos: Vec2;
  mouseDown: boolean;
  draggedParticleId: ParticleId | null;
  isDraggingWell: boolean;
  wellDragStart: Vec2 | null;
}

// ─── Engine State (the full simulation world) ───────────────────────────────

export interface EngineState {
  particles: Map<ParticleId, Particle>;
  entanglements: Map<EntanglementId, EntanglementPair>;
  effects: Effect[];
  potentialWells: PotentialWell[];
  stats: SimulationStats;
  config: EngineConfig;
  mode: EntanglementMode;
  input: InputState;
  time: number; // cumulative simulation time in seconds
  frameCount: number;
  canvasWidth: number;
  canvasHeight: number;
  running: boolean;
}
