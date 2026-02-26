// ============================================================================
// Physics Engine — Verlet Integration + Brownian Motion (Langevin)
// Position-based dynamics with implicit velocity, boundary enforcement,
// and Langevin-inspired stochastic forces for Brownian motion.
// ============================================================================

import type { Particle, Vec2, EngineConfig, PotentialWell } from "./types";
import { vec2, gaussianRandom, clamp } from "./math";
import { SpatialHash } from "./spatial-hash";

// ─── Verlet Integration ─────────────────────────────────────────────────────

/**
 * Störmer-Verlet integration step.
 * x(t+dt) = 2*x(t) - x(t-dt) + a(t)*dt²
 *
 * With velocity damping applied by interpolating between current and
 * previous position (effectively scaling implicit velocity).
 */
export function integrateVerlet(
  particle: Particle,
  dt: number,
  damping: number,
): void {
  const { pos, prevPos, accel } = particle;

  // Calculate implicit velocity
  const vx = (pos.x - prevPos.x) * damping;
  const vy = (pos.y - prevPos.y) * damping;

  // Store current as previous
  prevPos.x = pos.x;
  prevPos.y = pos.y;

  // Verlet step: new_pos = pos + velocity + acceleration * dt²
  const dtSq = dt * dt;
  pos.x += vx + accel.x * dtSq;
  pos.y += vy + accel.y * dtSq;

  // Reset acceleration for next frame
  accel.x = 0;
  accel.y = 0;
}

// ─── Brownian Motion (Langevin Equation Inspired) ───────────────────────────

/**
 * Applies stochastic Brownian force to a particle.
 * Based on the Langevin equation: m*a = -γ*v + F_random(t)
 *
 * We use the Ornstein-Uhlenbeck process:
 * - Random force changes direction periodically (Poisson process)
 * - Force magnitude follows Gaussian distribution (Box-Muller)
 * - Includes velocity-dependent drag (γ*v term)
 */
export function applyBrownianMotion(
  particle: Particle,
  dt: number,
  strength: number,
  changeRate: number,
): void {
  // Countdown until next random force change
  particle.brownianTimer -= dt;

  if (particle.brownianTimer <= 0) {
    // Exponential inter-arrival time (Poisson process)
    particle.brownianTimer = -Math.log(Math.random()) / changeRate;

    // Gaussian-distributed force (Box-Muller transform)
    const fx = gaussianRandom(0, strength);
    const fy = gaussianRandom(0, strength);
    particle.brownianForce.x = fx;
    particle.brownianForce.y = fy;
  }

  // Apply accumulated Brownian force as acceleration
  particle.accel.x += particle.brownianForce.x / particle.mass;
  particle.accel.y += particle.brownianForce.y / particle.mass;
}

// ─── Boundary Enforcement ───────────────────────────────────────────────────

/**
 * Constrain particle within canvas bounds using position correction.
 * Implements elastic reflection at boundaries.
 */
export function enforceBoundaries(
  particle: Particle,
  width: number,
  height: number,
  damping: number,
): void {
  const r = particle.radius;
  const { pos, prevPos } = particle;

  // Left wall
  if (pos.x < r) {
    pos.x = r;
    prevPos.x = r + (r - prevPos.x) * damping;
  }
  // Right wall
  if (pos.x > width - r) {
    pos.x = width - r;
    prevPos.x = width - r + (width - r - prevPos.x) * damping;
  }
  // Top wall
  if (pos.y < r) {
    pos.y = r;
    prevPos.y = r + (r - prevPos.y) * damping;
  }
  // Bottom wall
  if (pos.y > height - r) {
    pos.y = height - r;
    prevPos.y = height - r + (height - r - prevPos.y) * damping;
  }
}

// ─── Particle-Particle Collision ────────────────────────────────────────────

/**
 * Resolve collision between two particles using position correction.
 * Returns true if collision occurred (used for decoherence checks).
 *
 * Uses impulse-based resolution with mass weighting:
 * lighter particles move more, heavier particles move less.
 */
export function resolveCollision(a: Particle, b: Particle): boolean {
  const dx = b.pos.x - a.pos.x;
  const dy = b.pos.y - a.pos.y;
  const distSq = dx * dx + dy * dy;
  const minDist = a.radius + b.radius;

  if (distSq >= minDist * minDist || distSq < 1e-10) {
    return false;
  }

  const dist = Math.sqrt(distSq);
  const overlap = minDist - dist;

  // Normalized collision normal
  const nx = dx / dist;
  const ny = dy / dist;

  // Mass-weighted position correction
  const totalMass = a.mass + b.mass;
  const ratioA = b.mass / totalMass;
  const ratioB = a.mass / totalMass;

  const correction = overlap * 0.5;
  a.pos.x -= nx * correction * ratioA;
  a.pos.y -= ny * correction * ratioA;
  b.pos.x += nx * correction * ratioB;
  b.pos.y += ny * correction * ratioB;

  // Also adjust previous positions to reduce velocity along collision normal
  const relVelX = b.pos.x - b.prevPos.x - (a.pos.x - a.prevPos.x);
  const relVelY = b.pos.y - b.prevPos.y - (a.pos.y - a.prevPos.y);
  const relVelN = relVelX * nx + relVelY * ny;

  if (relVelN > 0) return true; // separating, no velocity correction needed

  const restitution = 0.5;
  const impulse = -(1 + restitution) * relVelN;
  const impulseA = impulse * ratioA;
  const impulseB = impulse * ratioB;

  a.prevPos.x += nx * impulseA;
  a.prevPos.y += ny * impulseA;
  b.prevPos.x -= nx * impulseB;
  b.prevPos.y -= ny * impulseB;

  return true;
}

// ─── Potential Well Force ───────────────────────────────────────────────────

/**
 * Apply attractive force from potential wells.
 * Force follows inverse-distance (not inverse-square) for nicer feel:
 * F = strength * (1 - d/R) toward center, where d < R
 */
export function applyPotentialWell(
  particle: Particle,
  well: PotentialWell,
): void {
  const dx = well.pos.x - particle.pos.x;
  const dy = well.pos.y - particle.pos.y;
  const distSq = dx * dx + dy * dy;
  const radiusSq = well.radius * well.radius;

  if (distSq >= radiusSq || distSq < 1) return;

  const dist = Math.sqrt(distSq);
  const strength = well.strength * (1 - dist / well.radius);

  particle.accel.x += (dx / dist) * strength;
  particle.accel.y += (dy / dist) * strength;
}

// ─── Full Physics Step ──────────────────────────────────────────────────────

export interface PhysicsStepResult {
  collisions: Array<[Particle, Particle]>;
}

/**
 * Run one complete physics step for all particles.
 * Order of operations matters for stability:
 * 1. Apply forces (Brownian, gravity, wells)
 * 2. Integrate (Verlet)
 * 3. Resolve collisions (with spatial hash)
 * 4. Enforce boundaries
 */
export function physicsStep(
  particles: Map<string, Particle>,
  spatialHash: SpatialHash,
  wells: PotentialWell[],
  config: EngineConfig,
  width: number,
  height: number,
  dt: number,
): PhysicsStepResult {
  const collisions: Array<[Particle, Particle]> = [];
  const particleArray = Array.from(particles.values()).filter(
    (p) => p.alive && !p.isDragged,
  );

  // Phase 1: Clear and rebuild spatial hash
  spatialHash.clear();
  for (const p of particles.values()) {
    if (p.alive) {
      spatialHash.insert(p);
    }
  }

  // Phase 2: Apply forces
  for (const p of particleArray) {
    // Gravity
    p.accel.x += config.gravity.x;
    p.accel.y += config.gravity.y;

    // Brownian motion
    applyBrownianMotion(
      p,
      dt,
      config.brownianStrength,
      config.brownianChangeRate,
    );

    // Potential wells
    for (const well of wells) {
      if (well.alive) {
        applyPotentialWell(p, well);
      }
    }
  }

  // Phase 3: Integrate
  for (const p of particleArray) {
    integrateVerlet(p, dt, p.damping);
  }

  // Phase 4: Collision detection & resolution using spatial hash
  const checkedPairs = new Set<string>();
  for (const p of particles.values()) {
    if (!p.alive) continue;

    const neighbors = spatialHash.queryRadius(
      p.pos.x,
      p.pos.y,
      config.cellSize,
    );

    for (const nId of neighbors) {
      if (nId === p.id) continue;

      // Deduplicate: ensure we check each pair only once
      const pairKey = p.id < nId ? `${p.id}:${nId}` : `${nId}:${p.id}`;
      if (checkedPairs.has(pairKey)) continue;
      checkedPairs.add(pairKey);

      const neighbor = particles.get(nId);
      if (!neighbor || !neighbor.alive) continue;

      if (resolveCollision(p, neighbor)) {
        collisions.push([p, neighbor]);
      }
    }
  }

  // Phase 5: Boundary enforcement
  for (const p of particles.values()) {
    if (p.alive && !p.isDragged) {
      enforceBoundaries(p, width, height, config.boundaryDamping);
    }
  }

  return { collisions };
}
