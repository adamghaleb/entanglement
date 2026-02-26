// ============================================================================
// Canvas Renderer — Renders the simulation engine to a 2D canvas
// Handles all visual output: particles, threads, effects, trails
// Consumes the pure engine — no simulation logic here
// ============================================================================

"use client";

import React, { useRef, useEffect, useCallback } from "react";
import { SimulationEngine } from "@/lib/engine/simulation";
import { useEntanglementStore } from "@/lib/store";
import type {
  Particle,
  EntanglementPair,
  Effect,
  PotentialWell,
  Vec2,
} from "@/lib/engine/types";
import { EffectType, QuantumState, EntanglementMode } from "@/lib/engine/types";
import { hslToString, glowColor } from "@/lib/engine/colors";
import type { HSL } from "@/lib/engine/colors";
import { generateThreadPoints } from "@/lib/engine/entanglement";
import { easeOutExpo, gaussianRandom } from "@/lib/engine/math";

// ─── Canvas Renderer Component ──────────────────────────────────────────────

export default function EntanglementCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SimulationEngine | null>(null);
  const animFrameRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const fpsTimerRef = useRef<number>(0);
  const fpsCountRef = useRef<number>(0);

  // Zustand selectors
  const running = useEntanglementStore((s) => s.running);
  const config = useEntanglementStore((s) => s.config);
  const updateStats = useEntanglementStore((s) => s.updateStats);
  const syncMode = useEntanglementStore((s) => s.syncMode);
  const storeMode = useEntanglementStore((s) => s.mode);
  const showInstructions = useEntanglementStore((s) => s.showInstructions);
  const setShowInstructions = useEntanglementStore(
    (s) => s.setShowInstructions,
  );

  // ─── Engine Initialization ────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
    }

    const engine = new SimulationEngine(width, height, config);
    engine.init();
    engineRef.current = engine;

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Sync config changes to engine ────────────────────────────────────

  useEffect(() => {
    const engine = engineRef.current;
    if (engine) {
      engine.config = { ...config };
    }
  }, [config]);

  // ─── Sync mode from store to engine ───────────────────────────────────

  useEffect(() => {
    const engine = engineRef.current;
    if (engine && engine.mode !== storeMode) {
      engine.setMode(storeMode);
    }
  }, [storeMode]);

  // ─── Fade instructions after 8s ───────────────────────────────────────

  useEffect(() => {
    if (showInstructions) {
      const timer = setTimeout(() => setShowInstructions(false), 8000);
      return () => clearTimeout(timer);
    }
  }, [showInstructions, setShowInstructions]);

  // ─── Window Resize ────────────────────────────────────────────────────

  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const engine = engineRef.current;
      if (!canvas || !engine) return;

      const dpr = window.devicePixelRatio || 1;
      const width = window.innerWidth;
      const height = window.innerHeight;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.scale(dpr, dpr);
      }

      engine.resize(width, height);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // ─── Keyboard Input ───────────────────────────────────────────────────

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      if (e.key === "Tab") {
        e.preventDefault();
        const newMode = engine.cycleMode();
        syncMode(newMode);
      } else if (e.key === " ") {
        e.preventDefault();
        useEntanglementStore.getState().toggleRunning();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [syncMode]);

  // ─── Mouse / Touch Input ──────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) return;

    let draggedParticle: Particle | null = null;
    let lastClickTime = 0;
    let lastClickId = "";
    let isDraggingWell = false;

    const getPos = (e: MouseEvent | Touch): Vec2 => ({
      x: e.clientX,
      y: e.clientY,
    });

    const handleMouseDown = (e: MouseEvent) => {
      const pos = getPos(e);
      const now = performance.now();

      // Check for double-click (destroy)
      const particle = engine.findParticleAt(pos.x, pos.y);
      if (particle) {
        if (now - lastClickTime < 300 && particle.id === lastClickId) {
          // Double click — destroy
          engine.destroyClick(particle, now);
          lastClickTime = 0;
          lastClickId = "";
          return;
        }

        lastClickTime = now;
        lastClickId = particle.id;

        // Start drag
        engine.startDrag(particle, pos.x, pos.y);
        draggedParticle = particle;
      } else {
        // Create potential well
        isDraggingWell = true;
        engine.createWell(pos, now);
        lastClickTime = now;
        lastClickId = "";
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const pos = getPos(e);
      const now = performance.now();

      if (draggedParticle && draggedParticle.alive) {
        engine.updateDrag(draggedParticle, pos.x, pos.y, now);
      }
    };

    const handleMouseUp = () => {
      if (draggedParticle) {
        engine.endDrag(draggedParticle);
        draggedParticle = null;
      }
      isDraggingWell = false;
    };

    const handleClick = (e: MouseEvent) => {
      const pos = getPos(e);
      const now = performance.now();
      const particle = engine.findParticleAt(pos.x, pos.y);

      if (particle) {
        // Measure / click action
        engine.measureClick(particle, now);
      }
    };

    canvas.addEventListener("mousedown", handleMouseDown);
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("mouseup", handleMouseUp);
    canvas.addEventListener("click", handleClick);

    return () => {
      canvas.removeEventListener("mousedown", handleMouseDown);
      canvas.removeEventListener("mousemove", handleMouseMove);
      canvas.removeEventListener("mouseup", handleMouseUp);
      canvas.removeEventListener("click", handleClick);
    };
  }, []);

  // ─── Main Render Loop ─────────────────────────────────────────────────

  const renderLoop = useCallback(() => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const now = performance.now();
    const dt = Math.min((now - (lastTimeRef.current || now)) / 1000, 0.05);
    lastTimeRef.current = now;

    // FPS counter
    fpsCountRef.current++;
    if (now - fpsTimerRef.current > 1000) {
      engine.stats.fps = fpsCountRef.current;
      engine.stats.frameTime = dt * 1000;
      fpsTimerRef.current = now;
      fpsCountRef.current = 0;
    }

    // Update engine
    if (useEntanglementStore.getState().running) {
      engine.update(now, dt);
    }

    // Sync stats to store (throttled)
    if (engine.frameCount % 10 === 0) {
      updateStats({ ...engine.stats });
    }

    // Get dimensions
    const w = window.innerWidth;
    const h = window.innerHeight;

    // ─── RENDER ─────────────────────────────────────────────────────

    // Clear with pure black
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    // Save state for compositing
    ctx.save();

    // 1. Render potential wells (background layer)
    renderWells(ctx, engine.potentialWells);

    // 2. Render trails
    renderTrails(ctx, engine.particles);

    // 3. Render entanglement threads
    renderThreads(ctx, engine);

    // 4. Render effects (behind particles)
    renderEffects(ctx, engine.effects);

    // 5. Render particles (top layer)
    renderParticles(ctx, engine.particles, engine.mode);

    ctx.restore();

    // Schedule next frame
    animFrameRef.current = requestAnimationFrame(renderLoop);
  }, [updateStats]);

  // Start the render loop
  useEffect(() => {
    lastTimeRef.current = performance.now();
    fpsTimerRef.current = performance.now();
    animFrameRef.current = requestAnimationFrame(renderLoop);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [renderLoop]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full cursor-crosshair"
      style={{ background: "#000" }}
    />
  );
}

// ============================================================================
// Rendering Functions — Pure rendering, no state mutation
// ============================================================================

function renderParticles(
  ctx: CanvasRenderingContext2D,
  particles: Map<string, Particle>,
  mode: EntanglementMode,
): void {
  for (const [, p] of particles) {
    if (!p.alive) continue;

    ctx.save();

    // Superposition mode: render probability cloud
    if (
      p.quantumState === QuantumState.Superposed &&
      p.superpositionRadius > 0
    ) {
      renderProbabilityCloud(ctx, p);
    }

    // Spin mode: rotate the rendering context
    if (mode === EntanglementMode.Spin && p.spinAngle !== 0) {
      ctx.translate(p.pos.x, p.pos.y);
      ctx.rotate(p.spinAngle);
      ctx.translate(-p.pos.x, -p.pos.y);
    }

    const color = hslToString(p.color, p.alpha);
    const glow = glowColor(p.color);
    const glowStr = hslToString(glow, p.alpha * 0.6);

    // Glow layer
    if (p.entanglementId) {
      ctx.shadowColor = glowStr;
      ctx.shadowBlur = 12 * p.glowIntensity;
    } else {
      ctx.shadowColor = "rgba(255, 255, 255, 0.3)";
      ctx.shadowBlur = 4;
    }

    // Main particle circle
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, p.radius * p.glowIntensity, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    // Inner bright core
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, p.radius * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = hslToString(
      { h: p.color.h, s: p.color.s, l: Math.min(100, p.color.l + 30) },
      p.alpha,
    );
    ctx.fill();

    // Spin indicator (small line for spin mode)
    if (mode === EntanglementMode.Spin && p.entanglementId) {
      const indicatorLen = p.radius * 2.5;
      ctx.beginPath();
      ctx.moveTo(p.pos.x - indicatorLen, p.pos.y);
      ctx.lineTo(p.pos.x + indicatorLen, p.pos.y);
      ctx.strokeStyle = hslToString(p.color, 0.4);
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }
}

function renderProbabilityCloud(
  ctx: CanvasRenderingContext2D,
  p: Particle,
): void {
  const r = p.superpositionRadius;
  const phase = p.superpositionPhase;

  // Render multiple gaussian samples as semi-transparent circles
  ctx.save();
  ctx.globalCompositeOperation = "screen";

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + phase;
    const dist = r * 0.6 * (0.5 + 0.5 * Math.sin(phase * 2 + i * 0.8));
    const ox = Math.cos(angle) * dist;
    const oy = Math.sin(angle) * dist;

    const gradient = ctx.createRadialGradient(
      p.pos.x + ox,
      p.pos.y + oy,
      0,
      p.pos.x + ox,
      p.pos.y + oy,
      r * 0.5,
    );
    gradient.addColorStop(0, hslToString(p.color, 0.15));
    gradient.addColorStop(1, hslToString(p.color, 0));

    ctx.beginPath();
    ctx.arc(p.pos.x + ox, p.pos.y + oy, r * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // Central fuzzy glow
  const centerGrad = ctx.createRadialGradient(
    p.pos.x,
    p.pos.y,
    0,
    p.pos.x,
    p.pos.y,
    r,
  );
  centerGrad.addColorStop(0, hslToString(p.color, 0.2));
  centerGrad.addColorStop(0.5, hslToString(p.color, 0.08));
  centerGrad.addColorStop(1, hslToString(p.color, 0));

  ctx.beginPath();
  ctx.arc(p.pos.x, p.pos.y, r, 0, Math.PI * 2);
  ctx.fillStyle = centerGrad;
  ctx.fill();

  ctx.restore();
}

function renderTrails(
  ctx: CanvasRenderingContext2D,
  particles: Map<string, Particle>,
): void {
  ctx.save();
  ctx.lineCap = "round";

  for (const [, p] of particles) {
    if (!p.alive || p.trail.length < 2) continue;

    const trail = p.trail;
    const len = trail.length;

    for (let i = 1; i < len; i++) {
      const alpha = (i / len) * 0.3 * p.alpha;
      const width = (i / len) * 1.5;

      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.strokeStyle = hslToString(p.color, alpha);
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  ctx.restore();
}

function renderThreads(
  ctx: CanvasRenderingContext2D,
  engine: SimulationEngine,
): void {
  ctx.save();

  for (const [, pair] of engine.entanglements) {
    if (!pair.alive) continue;

    const a = engine.particles.get(pair.particleA);
    const b = engine.particles.get(pair.particleB);
    if (!a || !b) continue;

    const points = generateThreadPoints(
      a.pos,
      b.pos,
      pair,
      engine.config.threadWaveSegments,
    );

    if (points.length < 2) continue;

    // Thread glow
    ctx.shadowColor = hslToString(
      { h: pair.hue, s: 80, l: 70 },
      pair.threadGlow * 0.5,
    );
    ctx.shadowBlur = 8 * pair.threadGlow;

    // Draw thread as smooth curve
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }

    ctx.strokeStyle = hslToString(
      { h: pair.hue, s: 70, l: 60 },
      pair.threadGlow * pair.coherence,
    );
    ctx.lineWidth = 1 + pair.threadGlow;
    ctx.stroke();

    // Secondary brighter thin line
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.strokeStyle = hslToString(
      { h: pair.hue, s: 60, l: 85 },
      pair.threadGlow * pair.coherence * 0.4,
    );
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }

  ctx.restore();
}

function renderEffects(ctx: CanvasRenderingContext2D, effects: Effect[]): void {
  ctx.save();

  for (const effect of effects) {
    if (!effect.alive) continue;

    switch (effect.type) {
      case EffectType.WaveFunctionCollapse:
        renderWaveFunctionCollapse(ctx, effect);
        break;
      case EffectType.MeasurementFlash:
        renderMeasurementFlash(ctx, effect);
        break;
      case EffectType.DecoherenceSpark:
        renderDecoherenceSpark(ctx, effect);
        break;
      case EffectType.ParticleDestruction:
        renderParticleDestruction(ctx, effect);
        break;
      case EffectType.EntanglementFormation:
        renderEntanglementFormation(ctx, effect);
        break;
      case EffectType.EnergyPulse:
        renderEnergyPulse(ctx, effect);
        break;
      case EffectType.MeasurementRipple:
        renderMeasurementRipple(ctx, effect);
        break;
    }
  }

  ctx.restore();
}

// ─── Individual Effect Renderers ────────────────────────────────────────────

function renderWaveFunctionCollapse(
  ctx: CanvasRenderingContext2D,
  e: Effect,
): void {
  const ringCount = e.metadata.ringCount || 3;

  for (let i = 0; i < ringCount; i++) {
    const delay = i * 0.15;
    const adjustedProgress = Math.max(0, e.progress - delay);
    if (adjustedProgress <= 0) continue;

    const r = easeOutExpo(adjustedProgress) * e.maxRadius;
    const alpha = (1 - adjustedProgress) * e.alpha * 0.6;

    ctx.beginPath();
    ctx.arc(e.pos.x, e.pos.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = hslToString(e.color, alpha);
    ctx.lineWidth = 2 - adjustedProgress * 1.5;
    ctx.stroke();
  }
}

function renderMeasurementFlash(
  ctx: CanvasRenderingContext2D,
  e: Effect,
): void {
  const gradient = ctx.createRadialGradient(
    e.pos.x,
    e.pos.y,
    0,
    e.pos.x,
    e.pos.y,
    e.radius,
  );
  gradient.addColorStop(0, hslToString(e.color, e.alpha));
  gradient.addColorStop(0.5, hslToString(e.color, e.alpha * 0.3));
  gradient.addColorStop(1, hslToString(e.color, 0));

  ctx.beginPath();
  ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
}

function renderDecoherenceSpark(
  ctx: CanvasRenderingContext2D,
  e: Effect,
): void {
  const count = e.metadata.sparkCount || 12;

  for (let i = 0; i < count; i++) {
    const sx = e.metadata[`sx${i}`] || 0;
    const sy = e.metadata[`sy${i}`] || 0;
    const sl = e.metadata[`sl${i}`] || 30;

    const dist = e.progress * sl;
    const x = e.pos.x + sx * dist;
    const y = e.pos.y + sy * dist;

    const sparkAlpha = (1 - e.progress) * e.alpha;
    const sparkLen = sl * 0.3 * (1 - e.progress);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sx * sparkLen, y + sy * sparkLen);
    ctx.strokeStyle = hslToString(e.color, sparkAlpha);
    ctx.lineWidth = 1.5 * (1 - e.progress);
    ctx.stroke();

    // Spark tip glow
    ctx.beginPath();
    ctx.arc(x, y, 2 * (1 - e.progress), 0, Math.PI * 2);
    ctx.fillStyle = hslToString({ h: e.color.h, s: 50, l: 90 }, sparkAlpha);
    ctx.fill();
  }
}

function renderParticleDestruction(
  ctx: CanvasRenderingContext2D,
  e: Effect,
): void {
  if (e.progress < 0.3) {
    // Implosion ring
    const t = e.progress / 0.3;
    const r = e.maxRadius * 0.5 * (1 - t);
    ctx.beginPath();
    ctx.arc(e.pos.x, e.pos.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = hslToString(e.color, 0.8);
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Explosion
    const t = (e.progress - 0.3) / 0.7;
    const r = e.radius;
    const gradient = ctx.createRadialGradient(
      e.pos.x,
      e.pos.y,
      0,
      e.pos.x,
      e.pos.y,
      r,
    );
    gradient.addColorStop(0, hslToString(e.color, e.alpha * 0.4));
    gradient.addColorStop(1, hslToString(e.color, 0));

    ctx.beginPath();
    ctx.arc(e.pos.x, e.pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
  }
}

function renderEntanglementFormation(
  ctx: CanvasRenderingContext2D,
  e: Effect,
): void {
  const gradient = ctx.createRadialGradient(
    e.pos.x,
    e.pos.y,
    e.radius * 0.5,
    e.pos.x,
    e.pos.y,
    e.radius,
  );
  gradient.addColorStop(0, hslToString(e.color, 0));
  gradient.addColorStop(0.7, hslToString(e.color, e.alpha * 0.3));
  gradient.addColorStop(1, hslToString(e.color, 0));

  ctx.beginPath();
  ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Ring
  ctx.beginPath();
  ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
  ctx.strokeStyle = hslToString(e.color, e.alpha * 0.5);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function renderEnergyPulse(ctx: CanvasRenderingContext2D, e: Effect): void {
  ctx.beginPath();
  ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
  ctx.strokeStyle = hslToString(e.color, e.alpha);
  ctx.lineWidth = 2 * (1 - e.progress);
  ctx.stroke();
}

function renderMeasurementRipple(
  ctx: CanvasRenderingContext2D,
  e: Effect,
): void {
  ctx.beginPath();
  ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
  ctx.strokeStyle = hslToString(e.color, e.alpha * 0.3);
  ctx.lineWidth = 1;
  ctx.stroke();
}

function renderWells(
  ctx: CanvasRenderingContext2D,
  wells: PotentialWell[],
): void {
  ctx.save();

  for (const well of wells) {
    if (!well.alive) continue;

    const gradient = ctx.createRadialGradient(
      well.pos.x,
      well.pos.y,
      0,
      well.pos.x,
      well.pos.y,
      well.radius,
    );

    const pulse = 0.5 + 0.5 * Math.sin(well.visualPhase * 3);
    gradient.addColorStop(0, `rgba(60, 120, 255, ${0.08 * pulse})`);
    gradient.addColorStop(0.5, `rgba(60, 120, 255, ${0.04 * pulse})`);
    gradient.addColorStop(1, "rgba(60, 120, 255, 0)");

    ctx.beginPath();
    ctx.arc(well.pos.x, well.pos.y, well.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    // Dashed ring
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(well.pos.x, well.pos.y, well.radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(60, 120, 255, ${0.15 * pulse})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}
