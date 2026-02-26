// ============================================================================
// Entanglement Engine — Quantum state management, entanglement logic,
// measurement, decoherence, and mode-specific behaviors
// ============================================================================

import type {
  Particle,
  ParticleId,
  EntanglementPair,
  EntanglementId,
  EntanglementMode,
  EngineConfig,
  Vec2,
} from "./types";
import { QuantumState, EffectType } from "./types";
import { vec2, clamp, lerp } from "./math";
import {
  getEntanglementColorPair,
  DEFAULT_PARTICLE_COLOR,
  complementaryHue,
} from "./colors";
import type { HSL } from "./colors";

let _pairCounter = 0;

// ─── Entanglement Creation ──────────────────────────────────────────────────

/**
 * Attempt to entangle two particles.
 * Returns a new EntanglementPair if successful, or null.
 */
export function createEntanglement(
  a: Particle,
  b: Particle,
  mode: EntanglementMode,
  now: number,
): EntanglementPair | null {
  // Can't entangle if either is already entangled
  if (a.entanglementId || b.entanglementId) return null;
  if (!a.alive || !b.alive) return null;
  if (a.id === b.id) return null;

  const pairIndex = _pairCounter++;
  const id: EntanglementId = `ent_${pairIndex}`;
  const colorPair = getEntanglementColorPair(pairIndex);

  // Assign colors and partner IDs
  a.entanglementId = id;
  a.partnerId = b.id;
  a.color = { ...colorPair.a };

  b.entanglementId = id;
  b.partnerId = a.id;
  b.color = { ...colorPair.b };

  // In superposition mode, put particles into superposed state
  if (mode === "SUPERPOSITION") {
    a.quantumState = QuantumState.Superposed;
    b.quantumState = QuantumState.Superposed;
    a.collapseProgress = 0;
    b.collapseProgress = 0;
  }

  // Initialize spin
  const spinSpeed = 1.0 + Math.random() * 2.0;
  a.spinVelocity = spinSpeed;
  b.spinVelocity = -spinSpeed; // opposite direction

  // Initialize energy
  a.energy = 0.5;
  b.energy = 0.5;

  return {
    id,
    particleA: a.id,
    particleB: b.id,
    threadPhase: 0,
    threadAmplitude: 4 + Math.random() * 4,
    threadFrequency: 2 + Math.random() * 3,
    threadGlow: 1.0,
    hue: colorPair.a.h,
    coherence: 1.0,
    decoherenceRate: 0.3,
    alive: true,
    breakProgress: 0,
    createdAt: now,
  };
}

// ─── Entanglement Breaking ──────────────────────────────────────────────────

/**
 * Break an entanglement pair. Returns the effect position for spark animation.
 */
export function breakEntanglement(
  pair: EntanglementPair,
  particles: Map<ParticleId, Particle>,
): Vec2 | null {
  const a = particles.get(pair.particleA);
  const b = particles.get(pair.particleB);

  const midpoint = vec2.create();

  if (a) {
    a.entanglementId = null;
    a.partnerId = null;
    a.color = { ...DEFAULT_PARTICLE_COLOR };
    a.quantumState = QuantumState.Collapsed;
    a.collapseProgress = 1;
    a.spinVelocity = 0;
    a.energy = 0.5;
    midpoint.x += a.pos.x;
    midpoint.y += a.pos.y;
  }

  if (b) {
    b.entanglementId = null;
    b.partnerId = null;
    b.color = { ...DEFAULT_PARTICLE_COLOR };
    b.quantumState = QuantumState.Collapsed;
    b.collapseProgress = 1;
    b.spinVelocity = 0;
    b.energy = 0.5;
    midpoint.x += b.pos.x;
    midpoint.y += b.pos.y;
  }

  if (a && b) {
    midpoint.x /= 2;
    midpoint.y /= 2;
  }

  pair.alive = false;
  return midpoint;
}

// ─── Decoherence Check ──────────────────────────────────────────────────────

/**
 * Check if a collision should cause decoherence.
 * Returns true if entanglement should break.
 *
 * Physics: decoherence occurs when an entangled particle interacts
 * with the environment (non-entangled particle). The probability
 * depends on the collision energy and the pair's coherence level.
 */
export function shouldDecohere(
  entangledParticle: Particle,
  nonEntangledParticle: Particle,
  pair: EntanglementPair,
  baseChance: number,
): boolean {
  // Only decohere if one is entangled and the other is not
  if (entangledParticle.entanglementId === null) return false;
  if (nonEntangledParticle.entanglementId !== null) return false;

  // Collision velocity magnitude affects decoherence probability
  const relVel = vec2.sub(
    vec2.sub(entangledParticle.pos, entangledParticle.prevPos),
    vec2.sub(nonEntangledParticle.pos, nonEntangledParticle.prevPos),
  );
  const speed = vec2.length(relVel);
  const speedFactor = clamp(speed / 5, 0.5, 2.0);

  // Lower coherence = higher chance of breaking
  const coherenceFactor = 1 + (1 - pair.coherence);

  const chance = baseChance * speedFactor * coherenceFactor;
  return Math.random() < chance;
}

// ─── Mode-Specific Entanglement Behaviors ───────────────────────────────────

/**
 * Position Entanglement: Moving one particle mirrors the other inversely.
 * When A is dragged, B moves in the opposite direction by the same amount.
 */
export function applyPositionEntanglement(
  draggedParticle: Particle,
  partner: Particle,
  dragDelta: Vec2,
): void {
  // Mirror: partner moves opposite
  partner.pos.x -= dragDelta.x;
  partner.pos.y -= dragDelta.y;
  partner.prevPos.x -= dragDelta.x;
  partner.prevPos.y -= dragDelta.y;
}

/**
 * Spin Entanglement: Both rotate, but in opposite directions.
 * Stopping one stops both. Angular momentum is conserved across the pair.
 */
export function applySpinEntanglement(
  a: Particle,
  b: Particle,
  dt: number,
): void {
  // If either has zero spin velocity, both stop (measurement effect)
  if (Math.abs(a.spinVelocity) < 0.01 || Math.abs(b.spinVelocity) < 0.01) {
    a.spinVelocity = 0;
    b.spinVelocity = 0;
  }

  // Update angles
  a.spinAngle += a.spinVelocity * dt;
  b.spinAngle += b.spinVelocity * dt;

  // Keep spin velocities anti-correlated
  const avgMag = (Math.abs(a.spinVelocity) + Math.abs(b.spinVelocity)) / 2;
  if (a.spinVelocity > 0) {
    a.spinVelocity = avgMag;
    b.spinVelocity = -avgMag;
  } else {
    a.spinVelocity = -avgMag;
    b.spinVelocity = avgMag;
  }
}

/**
 * Energy Entanglement: Conservation of energy between pair.
 * Clicking one makes it brighter; the partner dims by the same amount.
 * Total energy across pair always sums to 1.0.
 */
export function applyEnergyPulse(
  clicked: Particle,
  partner: Particle,
  pulseAmount: number,
): void {
  const newEnergy = clamp(clicked.energy + pulseAmount, 0, 1);
  const delta = newEnergy - clicked.energy;
  clicked.energy = newEnergy;
  partner.energy = clamp(partner.energy - delta, 0, 1);
}

/**
 * Update energy state visual effects
 */
export function updateEnergyState(a: Particle, b: Particle, dt: number): void {
  a.energyPulsePhase += dt * 3;
  b.energyPulsePhase += dt * 3;

  // Glow intensity based on energy
  a.glowIntensity = 0.5 + a.energy * 1.5;
  b.glowIntensity = 0.5 + b.energy * 1.5;

  // Adjust lightness based on energy
  a.color.l = 30 + a.energy * 50;
  b.color.l = 30 + b.energy * 50;
}

// ─── Superposition / Measurement ────────────────────────────────────────────

/**
 * Update superposition state (probability cloud animation).
 * Particles in superposition shimmer and their apparent position
 * follows a Gaussian distribution centered on their "true" position.
 */
export function updateSuperposition(particle: Particle, dt: number): void {
  if (particle.quantumState !== QuantumState.Superposed) return;

  particle.superpositionPhase += dt * 2.5;
  // Cloud radius oscillates gently
  particle.superpositionRadius = 15 + Math.sin(particle.superpositionPhase) * 5;
}

/**
 * Measure a particle — collapse wave function.
 * Returns the "definite" position (the particle snaps to a point).
 * Both particles in an entangled pair collapse simultaneously.
 */
export function measureParticle(
  particle: Particle,
  partner: Particle | null,
): { collapseA: Vec2; collapseB: Vec2 | null } {
  // Particle collapses to its current position
  particle.quantumState = QuantumState.Collapsing;
  particle.collapseProgress = 0;

  const collapseA = vec2.clone(particle.pos);

  let collapseB: Vec2 | null = null;
  if (partner && partner.quantumState === QuantumState.Superposed) {
    partner.quantumState = QuantumState.Collapsing;
    partner.collapseProgress = 0;
    collapseB = vec2.clone(partner.pos);
  }

  return { collapseA, collapseB };
}

/**
 * Update collapse animation progress.
 * Returns true when collapse is complete.
 */
export function updateCollapse(particle: Particle, dt: number): boolean {
  if (particle.quantumState !== QuantumState.Collapsing) return false;

  particle.collapseProgress += dt * 3; // 0.33 second collapse
  particle.superpositionRadius = 15 * (1 - particle.collapseProgress);

  if (particle.collapseProgress >= 1) {
    particle.quantumState = QuantumState.Collapsed;
    particle.collapseProgress = 1;
    particle.superpositionRadius = 0;
    return true;
  }

  return false;
}

// ─── Particle Destruction ───────────────────────────────────────────────────

/**
 * Destroy a particle and its partner (if entangled).
 * Both vanish with a dramatic collapse animation.
 */
export function destroyParticle(
  particle: Particle,
  partner: Particle | null,
): Vec2[] {
  const positions: Vec2[] = [vec2.clone(particle.pos)];

  particle.alive = false;
  particle.deathProgress = 0;

  if (partner) {
    partner.alive = false;
    partner.deathProgress = 0;
    positions.push(vec2.clone(partner.pos));
  }

  return positions;
}

// ─── Thread Animation ───────────────────────────────────────────────────────

/**
 * Update entanglement thread visual state.
 * The thread is a sinusoidal standing wave between two particles.
 */
export function updateThread(pair: EntanglementPair, dt: number): void {
  pair.threadPhase += dt * pair.threadFrequency * Math.PI * 2;

  // Amplitude oscillates (standing wave breathing)
  pair.threadAmplitude = 3 + Math.sin(pair.threadPhase * 0.3) * 3;

  // Glow pulses subtly
  pair.threadGlow = 0.6 + Math.sin(pair.threadPhase * 0.7) * 0.3;

  // Coherence slowly decays over time (very slowly)
  pair.coherence = Math.max(0.5, pair.coherence - dt * 0.001);
}

/**
 * Generate sinusoidal thread points between two positions.
 * Creates a standing wave pattern for the entanglement thread.
 *
 * Math: y(x) = A * sin(2πnx/L + φ) where
 *   A = amplitude, n = frequency (number of waves),
 *   L = distance, φ = phase
 */
export function generateThreadPoints(
  posA: Vec2,
  posB: Vec2,
  pair: EntanglementPair,
  segments: number,
): Vec2[] {
  const points: Vec2[] = [];
  const dx = posB.x - posA.x;
  const dy = posB.y - posA.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 1) return [posA, posB];

  // Normal perpendicular to the line
  const nx = -dy / dist;
  const ny = dx / dist;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const x = posA.x + dx * t;
    const y = posA.y + dy * t;

    // Standing wave: product of spatial and temporal sinusoids
    const spatial = Math.sin(t * Math.PI * pair.threadFrequency * 2);
    const temporal = Math.sin(pair.threadPhase);
    const offset = spatial * temporal * pair.threadAmplitude;

    // Taper at endpoints (0 displacement at particle positions)
    const taper = Math.sin(t * Math.PI);

    points.push({
      x: x + nx * offset * taper,
      y: y + ny * offset * taper,
    });
  }

  return points;
}
