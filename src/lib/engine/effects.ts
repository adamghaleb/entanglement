// ============================================================================
// Visual Effects Engine — Shockwaves, flashes, sparks, ripples
// All effects are time-based with progress [0..1], self-cleaning
// ============================================================================

import type { Effect, EffectId, Vec2 } from "./types";
import { EffectType } from "./types";
import { uniqueId, easeOutExpo, easeOutCubic, easeOutQuad } from "./math";
import type { HSL } from "./colors";

// ─── Effect Factories ───────────────────────────────────────────────────────

/**
 * Wave Function Collapse: dramatic radial shockwave
 * Expands outward rapidly then fades
 */
export function createWaveFunctionCollapse(
  pos: Vec2,
  color: HSL,
  now: number,
): Effect {
  return {
    id: uniqueId("wfc"),
    type: EffectType.WaveFunctionCollapse,
    pos: { ...pos },
    startTime: now,
    duration: 800,
    progress: 0,
    radius: 0,
    maxRadius: 200,
    color: { ...color },
    alpha: 1,
    alive: true,
    metadata: { ringCount: 3 },
  };
}

/**
 * Measurement Flash: brief bright flash
 */
export function createMeasurementFlash(
  pos: Vec2,
  color: HSL,
  now: number,
): Effect {
  return {
    id: uniqueId("flash"),
    type: EffectType.MeasurementFlash,
    pos: { ...pos },
    startTime: now,
    duration: 300,
    progress: 0,
    radius: 0,
    maxRadius: 40,
    color: { h: color.h, s: 50, l: 95 },
    alpha: 1,
    alive: true,
    metadata: {},
  };
}

/**
 * Decoherence Spark: spark burst when entanglement breaks
 */
export function createDecoherenceSpark(
  pos: Vec2,
  color: HSL,
  now: number,
): Effect {
  return {
    id: uniqueId("spark"),
    type: EffectType.DecoherenceSpark,
    pos: { ...pos },
    startTime: now,
    duration: 600,
    progress: 0,
    radius: 0,
    maxRadius: 60,
    color: { ...color },
    alpha: 1,
    alive: true,
    metadata: {
      // Pre-compute spark particle directions (12 sparks)
      sparkCount: 12,
      ...Object.fromEntries(
        Array.from({ length: 12 }, (_, i) => {
          const angle = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
          return [
            [`sx${i}`, Math.cos(angle)],
            [`sy${i}`, Math.sin(angle)],
            [`sl${i}`, 20 + Math.random() * 40], // spark length
          ];
        }).flat(),
      ),
    },
  };
}

/**
 * Particle Destruction: imploding ring then explosion
 */
export function createParticleDestruction(
  pos: Vec2,
  color: HSL,
  now: number,
): Effect {
  return {
    id: uniqueId("destroy"),
    type: EffectType.ParticleDestruction,
    pos: { ...pos },
    startTime: now,
    duration: 500,
    progress: 0,
    radius: 30,
    maxRadius: 80,
    color: { ...color },
    alpha: 1,
    alive: true,
    metadata: {},
  };
}

/**
 * Entanglement Formation: glowing ring where particles connect
 */
export function createEntanglementFormation(
  pos: Vec2,
  color: HSL,
  now: number,
): Effect {
  return {
    id: uniqueId("form"),
    type: EffectType.EntanglementFormation,
    pos: { ...pos },
    startTime: now,
    duration: 600,
    progress: 0,
    radius: 0,
    maxRadius: 50,
    color: { ...color },
    alpha: 1,
    alive: true,
    metadata: {},
  };
}

/**
 * Energy Pulse: ripple from energy transfer
 */
export function createEnergyPulse(pos: Vec2, color: HSL, now: number): Effect {
  return {
    id: uniqueId("epulse"),
    type: EffectType.EnergyPulse,
    pos: { ...pos },
    startTime: now,
    duration: 500,
    progress: 0,
    radius: 0,
    maxRadius: 60,
    color: { ...color },
    alpha: 0.8,
    alive: true,
    metadata: {},
  };
}

/**
 * Measurement Ripple: secondary ripple effect
 */
export function createMeasurementRipple(
  pos: Vec2,
  color: HSL,
  now: number,
): Effect {
  return {
    id: uniqueId("ripple"),
    type: EffectType.MeasurementRipple,
    pos: { ...pos },
    startTime: now,
    duration: 1000,
    progress: 0,
    radius: 0,
    maxRadius: 150,
    color: { ...color },
    alpha: 0.6,
    alive: true,
    metadata: {},
  };
}

// ─── Effect Update ──────────────────────────────────────────────────────────

/**
 * Update a single effect's progress and derived properties.
 * Returns true if the effect is still alive.
 */
export function updateEffect(effect: Effect, now: number): boolean {
  const elapsed = now - effect.startTime;
  effect.progress = Math.min(elapsed / effect.duration, 1);

  if (effect.progress >= 1) {
    effect.alive = false;
    return false;
  }

  const t = effect.progress;

  switch (effect.type) {
    case EffectType.WaveFunctionCollapse: {
      // Rapid expansion, slow fade
      effect.radius = easeOutExpo(t) * effect.maxRadius;
      effect.alpha = 1 - easeOutCubic(t);
      break;
    }

    case EffectType.MeasurementFlash: {
      // Quick flash then fade
      if (t < 0.2) {
        effect.radius = (t / 0.2) * effect.maxRadius;
        effect.alpha = 1;
      } else {
        effect.radius = effect.maxRadius;
        effect.alpha = 1 - (t - 0.2) / 0.8;
      }
      break;
    }

    case EffectType.DecoherenceSpark: {
      // Sparks fly outward and fade
      effect.radius = easeOutQuad(t) * effect.maxRadius;
      effect.alpha = 1 - t;
      break;
    }

    case EffectType.ParticleDestruction: {
      // First half: implode. Second half: explode and fade
      if (t < 0.3) {
        effect.radius = effect.maxRadius * (1 - t / 0.3) * 0.5;
        effect.alpha = 1;
      } else {
        const explosionT = (t - 0.3) / 0.7;
        effect.radius = easeOutExpo(explosionT) * effect.maxRadius;
        effect.alpha = 1 - easeOutCubic(explosionT);
      }
      break;
    }

    case EffectType.EntanglementFormation: {
      // Expanding glow ring
      effect.radius = easeOutCubic(t) * effect.maxRadius;
      effect.alpha = (1 - t) * 0.8;
      break;
    }

    case EffectType.EnergyPulse: {
      // Quick pulse ring
      effect.radius = easeOutQuad(t) * effect.maxRadius;
      effect.alpha = (1 - t) * 0.6;
      break;
    }

    case EffectType.MeasurementRipple: {
      // Slow expanding ripple
      effect.radius = easeOutExpo(t) * effect.maxRadius;
      effect.alpha = (1 - easeOutCubic(t)) * 0.4;
      break;
    }
  }

  return true;
}

/**
 * Update all effects, remove dead ones.
 * Respects maxEffects limit.
 */
export function updateEffects(
  effects: Effect[],
  now: number,
  maxEffects: number,
): Effect[] {
  // Update existing
  for (const effect of effects) {
    if (effect.alive) {
      updateEffect(effect, now);
    }
  }

  // Remove dead effects
  const alive = effects.filter((e) => e.alive);

  // Trim to max (remove oldest first)
  if (alive.length > maxEffects) {
    return alive.slice(alive.length - maxEffects);
  }

  return alive;
}
