// ============================================================================
// Simulation Engine — The main orchestrator
// Ties together physics, entanglement, effects, and state management
// This is the core "brain" — pure logic, no UI coupling
// ============================================================================

import type {
  Particle,
  ParticleId,
  EntanglementPair,
  EntanglementId,
  EntanglementMode,
  EngineConfig,
  EngineState,
  SimulationStats,
  PotentialWell,
  InputState,
  Vec2,
  Effect,
} from "./types";
import {
  DEFAULT_CONFIG,
  QuantumState,
  EntanglementMode as Mode,
  ENTANGLEMENT_MODE_ORDER,
} from "./types";
import { vec2, uniqueId, gaussianRandom, clamp } from "./math";
import { SpatialHash } from "./spatial-hash";
import { physicsStep } from "./physics";
import {
  createEntanglement,
  breakEntanglement,
  shouldDecohere,
  applyPositionEntanglement,
  applySpinEntanglement,
  applyEnergyPulse,
  updateEnergyState,
  updateSuperposition,
  measureParticle,
  updateCollapse,
  destroyParticle,
  updateThread,
  generateThreadPoints,
} from "./entanglement";
import {
  createWaveFunctionCollapse,
  createMeasurementFlash,
  createDecoherenceSpark,
  createParticleDestruction,
  createEntanglementFormation,
  createEnergyPulse,
  createMeasurementRipple,
  updateEffects,
} from "./effects";
import { DEFAULT_PARTICLE_COLOR } from "./colors";

// ─── Particle Factory ───────────────────────────────────────────────────────

export function createParticle(
  x: number,
  y: number,
  config: EngineConfig,
  now: number,
): Particle {
  const id = uniqueId("p");
  // Small random initial velocity for visual interest
  const vx = gaussianRandom(0, 0.5);
  const vy = gaussianRandom(0, 0.5);

  return {
    id,
    pos: { x, y },
    prevPos: { x: x - vx, y: y - vy },
    accel: { x: 0, y: 0 },
    radius: config.particleRadius,
    mass: config.particleMass,
    damping: config.particleDamping,
    quantumState: QuantumState.Collapsed,
    superpositionPhase: Math.random() * Math.PI * 2,
    superpositionRadius: 0,
    collapseProgress: 1,
    entanglementId: null,
    partnerId: null,
    spinAngle: 0,
    spinVelocity: 0,
    energy: 0.5,
    energyPulsePhase: Math.random() * Math.PI * 2,
    color: { ...DEFAULT_PARTICLE_COLOR },
    alpha: 1,
    glowIntensity: 1,
    trail: [],
    trailMaxLength: config.trailLength,
    alive: true,
    deathProgress: 0,
    birthTime: now,
    isDragged: false,
    dragOffset: { x: 0, y: 0 },
    brownianForce: { x: 0, y: 0 },
    brownianTimer: Math.random() * 0.5,
  };
}

// ─── Simulation Engine Class ────────────────────────────────────────────────

export class SimulationEngine {
  // Core state
  particles: Map<ParticleId, Particle>;
  entanglements: Map<EntanglementId, EntanglementPair>;
  effects: Effect[];
  potentialWells: PotentialWell[];
  config: EngineConfig;
  mode: EntanglementMode;

  // Subsystems
  spatialHash: SpatialHash;

  // Stats
  stats: SimulationStats;

  // Internal timing
  time: number;
  frameCount: number;
  lastTrailUpdate: number;
  canvasWidth: number;
  canvasHeight: number;

  // Tracking
  private _dragPrevPos: Vec2 | null = null;

  constructor(
    width: number,
    height: number,
    config: EngineConfig = DEFAULT_CONFIG,
  ) {
    this.config = { ...config };
    this.canvasWidth = width;
    this.canvasHeight = height;

    this.particles = new Map();
    this.entanglements = new Map();
    this.effects = [];
    this.potentialWells = [];

    this.spatialHash = new SpatialHash(config.cellSize);

    this.mode = Mode.Position;
    this.time = 0;
    this.frameCount = 0;
    this.lastTrailUpdate = 0;

    this.stats = {
      totalParticles: 0,
      entangledPairs: 0,
      measurementCount: 0,
      decoherenceEvents: 0,
      fps: 60,
      frameTime: 0,
    };
  }

  // ─── Initialization ─────────────────────────────────────────────────────

  /**
   * Initialize the simulation with N particles randomly distributed.
   */
  init(): void {
    const now = performance.now();
    const margin = 40;

    for (let i = 0; i < this.config.initialParticleCount; i++) {
      const x = margin + Math.random() * (this.canvasWidth - margin * 2);
      const y = margin + Math.random() * (this.canvasHeight - margin * 2);
      const p = createParticle(x, y, this.config, now);
      this.particles.set(p.id, p);
    }

    this.updateStats();
  }

  /**
   * Resize canvas dimensions.
   */
  resize(width: number, height: number): void {
    this.canvasWidth = width;
    this.canvasHeight = height;
  }

  // ─── Main Update Loop ───────────────────────────────────────────────────

  /**
   * Advance the simulation by one frame.
   * This is the main tick function called from requestAnimationFrame.
   */
  update(now: number, dt: number): void {
    this.time += dt;
    this.frameCount++;

    // 1. Physics step
    const physicsResult = physicsStep(
      this.particles,
      this.spatialHash,
      this.potentialWells,
      this.config,
      this.canvasWidth,
      this.canvasHeight,
      dt,
    );

    // 2. Handle decoherence from collisions
    this.handleCollisions(physicsResult.collisions, now);

    // 3. Update entanglement behaviors
    this.updateEntanglements(dt, now);

    // 4. Update quantum states
    this.updateQuantumStates(dt);

    // 5. Update trails
    if (now - this.lastTrailUpdate > this.config.trailUpdateInterval) {
      this.updateTrails();
      this.lastTrailUpdate = now;
    }

    // 6. Update visual effects
    this.effects = updateEffects(this.effects, now, this.config.maxEffects);

    // 7. Update potential wells
    this.updateWells(now);

    // 8. Cleanup dead entities
    this.cleanup();

    // 9. Update stats
    this.updateStats();
  }

  // ─── Collision Handling ─────────────────────────────────────────────────

  private handleCollisions(
    collisions: Array<[Particle, Particle]>,
    now: number,
  ): void {
    for (const [a, b] of collisions) {
      // Check for decoherence
      if (a.entanglementId && !b.entanglementId) {
        const pair = this.entanglements.get(a.entanglementId);
        if (pair && shouldDecohere(a, b, pair, this.config.decoherenceChance)) {
          this.triggerDecoherence(pair, now);
        }
      }
      if (b.entanglementId && !a.entanglementId) {
        const pair = this.entanglements.get(b.entanglementId);
        if (pair && shouldDecohere(b, a, pair, this.config.decoherenceChance)) {
          this.triggerDecoherence(pair, now);
        }
      }
    }
  }

  private triggerDecoherence(pair: EntanglementPair, now: number): void {
    const midpoint = breakEntanglement(pair, this.particles);
    if (midpoint) {
      this.effects.push(
        createDecoherenceSpark(midpoint, { h: pair.hue, s: 80, l: 60 }, now),
      );
      this.stats.decoherenceEvents++;
    }
    this.entanglements.delete(pair.id);
  }

  // ─── Entanglement Updates ───────────────────────────────────────────────

  private updateEntanglements(dt: number, now: number): void {
    for (const [id, pair] of this.entanglements) {
      if (!pair.alive) continue;

      const a = this.particles.get(pair.particleA);
      const b = this.particles.get(pair.particleB);
      if (!a || !b || !a.alive || !b.alive) {
        pair.alive = false;
        continue;
      }

      // Update thread animation
      updateThread(pair, dt);

      // Mode-specific behaviors
      switch (this.mode) {
        case Mode.Spin:
          applySpinEntanglement(a, b, dt);
          break;
        case Mode.Energy:
          updateEnergyState(a, b, dt);
          break;
        case Mode.Superposition:
          updateSuperposition(a, dt);
          updateSuperposition(b, dt);
          break;
      }
    }
  }

  // ─── Quantum State Updates ──────────────────────────────────────────────

  private updateQuantumStates(dt: number): void {
    for (const [, particle] of this.particles) {
      if (!particle.alive) continue;
      updateCollapse(particle, dt);
    }
  }

  // ─── Trail Updates ──────────────────────────────────────────────────────

  private updateTrails(): void {
    for (const [, particle] of this.particles) {
      if (!particle.alive) continue;

      particle.trail.push({ x: particle.pos.x, y: particle.pos.y });
      if (particle.trail.length > particle.trailMaxLength) {
        particle.trail.shift();
      }
    }
  }

  // ─── Well Updates ───────────────────────────────────────────────────────

  private updateWells(now: number): void {
    for (const well of this.potentialWells) {
      if (!well.alive) continue;

      well.visualPhase += 0.02;

      if (now - well.createdAt > this.config.wellMaxLifetime) {
        well.alive = false;
      }
    }

    this.potentialWells = this.potentialWells.filter((w) => w.alive);
  }

  // ─── Cleanup ────────────────────────────────────────────────────────────

  private cleanup(): void {
    // Remove dead particles
    for (const [id, particle] of this.particles) {
      if (!particle.alive) {
        // Clean up entanglement reference
        if (particle.entanglementId) {
          const pair = this.entanglements.get(particle.entanglementId);
          if (pair) {
            pair.alive = false;
          }
        }
        this.particles.delete(id);
      }
    }

    // Remove dead entanglements
    for (const [id, pair] of this.entanglements) {
      if (!pair.alive) {
        this.entanglements.delete(id);
      }
    }
  }

  // ─── Stats ──────────────────────────────────────────────────────────────

  private updateStats(): void {
    let entangledCount = 0;
    for (const [, p] of this.particles) {
      if (p.entanglementId) entangledCount++;
    }
    this.stats.totalParticles = this.particles.size;
    this.stats.entangledPairs = Math.floor(entangledCount / 2);
  }

  // ─── User Interactions ──────────────────────────────────────────────────

  /**
   * Find particle at screen coordinates
   */
  findParticleAt(x: number, y: number, radius = 15): Particle | null {
    let closest: Particle | null = null;
    let closestDist = radius * radius;

    // Use spatial hash for fast lookup
    const neighbors = this.spatialHash.queryRadius(x, y, radius);
    for (const id of neighbors) {
      const p = this.particles.get(id);
      if (!p || !p.alive) continue;
      const dx = p.pos.x - x;
      const dy = p.pos.y - y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestDist) {
        closestDist = distSq;
        closest = p;
      }
    }

    return closest;
  }

  /**
   * Start dragging a particle
   */
  startDrag(particle: Particle, mouseX: number, mouseY: number): void {
    particle.isDragged = true;
    particle.dragOffset.x = particle.pos.x - mouseX;
    particle.dragOffset.y = particle.pos.y - mouseY;
    this._dragPrevPos = { x: particle.pos.x, y: particle.pos.y };
  }

  /**
   * Update drag position. Handles position entanglement mirroring.
   */
  updateDrag(
    particle: Particle,
    mouseX: number,
    mouseY: number,
    now: number,
  ): void {
    const newX = mouseX + particle.dragOffset.x;
    const newY = mouseY + particle.dragOffset.y;

    const dragDelta = {
      x: newX - particle.pos.x,
      y: newY - particle.pos.y,
    };

    particle.prevPos.x = particle.pos.x;
    particle.prevPos.y = particle.pos.y;
    particle.pos.x = newX;
    particle.pos.y = newY;

    // Position entanglement: mirror movement to partner
    if (this.mode === Mode.Position && particle.partnerId) {
      const partner = this.particles.get(particle.partnerId);
      if (partner && partner.alive) {
        applyPositionEntanglement(particle, partner, dragDelta);
      }
    }

    // Check for entanglement proximity
    this.checkEntanglementProximity(particle, now);

    this._dragPrevPos = { x: newX, y: newY };
  }

  /**
   * End drag
   */
  endDrag(particle: Particle): void {
    particle.isDragged = false;
    this._dragPrevPos = null;
  }

  /**
   * Check if dragged particle is close enough to another to entangle
   */
  private checkEntanglementProximity(dragged: Particle, now: number): void {
    if (dragged.entanglementId) return; // already entangled

    const neighbors = this.spatialHash.queryRadius(
      dragged.pos.x,
      dragged.pos.y,
      this.config.entangleDistance,
    );

    for (const id of neighbors) {
      if (id === dragged.id) continue;
      const other = this.particles.get(id);
      if (!other || !other.alive || other.entanglementId) continue;

      const dist = vec2.distance(dragged.pos, other.pos);
      if (dist < this.config.entangleDistance) {
        // Create entanglement
        const pair = createEntanglement(dragged, other, this.mode, now);
        if (pair) {
          this.entanglements.set(pair.id, pair);

          // Create formation effect
          const midpoint = vec2.lerp(dragged.pos, other.pos, 0.5);
          this.effects.push(
            createEntanglementFormation(
              midpoint,
              { h: pair.hue, s: 80, l: 60 },
              now,
            ),
          );
          break; // Only entangle with one particle per frame
        }
      }
    }
  }

  /**
   * Measure (click) a particle. Triggers wave function collapse.
   */
  measureClick(particle: Particle, now: number): void {
    this.stats.measurementCount++;

    const partner = particle.partnerId
      ? this.particles.get(particle.partnerId) || null
      : null;

    // In Superposition mode, trigger collapse
    if (this.mode === Mode.Superposition) {
      const result = measureParticle(particle, partner);

      // Create collapse effects
      this.effects.push(
        createWaveFunctionCollapse(result.collapseA, particle.color, now),
        createMeasurementFlash(result.collapseA, particle.color, now),
        createMeasurementRipple(result.collapseA, particle.color, now),
      );

      if (result.collapseB && partner) {
        this.effects.push(
          createWaveFunctionCollapse(result.collapseB, partner.color, now),
          createMeasurementFlash(result.collapseB, partner.color, now),
        );
      }
    } else if (this.mode === Mode.Energy && partner) {
      // Energy mode: pulse energy
      applyEnergyPulse(particle, partner, 0.2);
      this.effects.push(
        createEnergyPulse(vec2.clone(particle.pos), particle.color, now),
      );
    } else if (this.mode === Mode.Spin && partner) {
      // Spin mode: clicking stops both
      particle.spinVelocity = 0;
      if (partner) partner.spinVelocity = 0;
      this.effects.push(
        createMeasurementFlash(vec2.clone(particle.pos), particle.color, now),
      );
    } else {
      // Default: flash effect
      this.effects.push(
        createMeasurementFlash(vec2.clone(particle.pos), particle.color, now),
        createMeasurementRipple(vec2.clone(particle.pos), particle.color, now),
      );
    }
  }

  /**
   * Destroy (double-click) a particle. Partner also vanishes.
   */
  destroyClick(particle: Particle, now: number): void {
    const partner = particle.partnerId
      ? this.particles.get(particle.partnerId) || null
      : null;

    const positions = destroyParticle(particle, partner);

    for (const pos of positions) {
      this.effects.push(createParticleDestruction(pos, particle.color, now));
    }

    // Clean up entanglement
    if (particle.entanglementId) {
      const pair = this.entanglements.get(particle.entanglementId);
      if (pair) {
        pair.alive = false;
      }
    }
  }

  /**
   * Create a potential well at the given position
   */
  createWell(pos: Vec2, now: number): PotentialWell {
    const well: PotentialWell = {
      id: uniqueId("well"),
      pos: { ...pos },
      radius: this.config.wellDragRadius,
      strength: this.config.wellStrength,
      alive: true,
      createdAt: now,
      visualPhase: 0,
    };
    this.potentialWells.push(well);
    return well;
  }

  /**
   * Cycle to the next entanglement mode
   */
  cycleMode(): EntanglementMode {
    const currentIndex = ENTANGLEMENT_MODE_ORDER.indexOf(this.mode);
    const nextIndex = (currentIndex + 1) % ENTANGLEMENT_MODE_ORDER.length;
    this.mode = ENTANGLEMENT_MODE_ORDER[nextIndex];

    // When switching to superposition mode, put all entangled particles into superposition
    if (this.mode === Mode.Superposition) {
      for (const [, p] of this.particles) {
        if (p.entanglementId && p.alive) {
          p.quantumState = QuantumState.Superposed;
          p.collapseProgress = 0;
        }
      }
    } else {
      // When leaving superposition, collapse all
      for (const [, p] of this.particles) {
        if (p.quantumState === QuantumState.Superposed) {
          p.quantumState = QuantumState.Collapsed;
          p.collapseProgress = 1;
          p.superpositionRadius = 0;
        }
      }
    }

    return this.mode;
  }

  /**
   * Set mode directly
   */
  setMode(mode: EntanglementMode): void {
    this.mode = mode;

    if (mode === Mode.Superposition) {
      for (const [, p] of this.particles) {
        if (p.entanglementId && p.alive) {
          p.quantumState = QuantumState.Superposed;
          p.collapseProgress = 0;
        }
      }
    } else {
      for (const [, p] of this.particles) {
        if (p.quantumState === QuantumState.Superposed) {
          p.quantumState = QuantumState.Collapsed;
          p.collapseProgress = 1;
          p.superpositionRadius = 0;
        }
      }
    }
  }

  /**
   * Get thread points for rendering
   */
  getThreadPoints(pairId: EntanglementId): Vec2[] | null {
    const pair = this.entanglements.get(pairId);
    if (!pair || !pair.alive) return null;

    const a = this.particles.get(pair.particleA);
    const b = this.particles.get(pair.particleB);
    if (!a || !b) return null;

    return generateThreadPoints(
      a.pos,
      b.pos,
      pair,
      this.config.threadWaveSegments,
    );
  }

  /**
   * Get full snapshot of engine state (for Zustand store sync)
   */
  getSnapshot(): {
    particles: Particle[];
    entanglements: EntanglementPair[];
    effects: Effect[];
    wells: PotentialWell[];
    stats: SimulationStats;
    mode: EntanglementMode;
  } {
    return {
      particles: Array.from(this.particles.values()),
      entanglements: Array.from(this.entanglements.values()),
      effects: [...this.effects],
      wells: [...this.potentialWells],
      stats: { ...this.stats },
      mode: this.mode,
    };
  }
}
