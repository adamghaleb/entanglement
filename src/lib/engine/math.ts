// ============================================================================
// Vec2 Math — High-performance 2D vector operations
// Zero allocations where possible via mutation variants
// ============================================================================

import type { Vec2 } from "./types";

export const vec2 = {
  create(x = 0, y = 0): Vec2 {
    return { x, y };
  },

  clone(v: Vec2): Vec2 {
    return { x: v.x, y: v.y };
  },

  set(out: Vec2, x: number, y: number): Vec2 {
    out.x = x;
    out.y = y;
    return out;
  },

  copy(out: Vec2, v: Vec2): Vec2 {
    out.x = v.x;
    out.y = v.y;
    return out;
  },

  add(a: Vec2, b: Vec2): Vec2 {
    return { x: a.x + b.x, y: a.y + b.y };
  },

  addMut(out: Vec2, v: Vec2): Vec2 {
    out.x += v.x;
    out.y += v.y;
    return out;
  },

  sub(a: Vec2, b: Vec2): Vec2 {
    return { x: a.x - b.x, y: a.y - b.y };
  },

  scale(v: Vec2, s: number): Vec2 {
    return { x: v.x * s, y: v.y * s };
  },

  scaleMut(v: Vec2, s: number): Vec2 {
    v.x *= s;
    v.y *= s;
    return v;
  },

  length(v: Vec2): number {
    return Math.sqrt(v.x * v.x + v.y * v.y);
  },

  lengthSq(v: Vec2): number {
    return v.x * v.x + v.y * v.y;
  },

  distance(a: Vec2, b: Vec2): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  },

  distanceSq(a: Vec2, b: Vec2): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  },

  normalize(v: Vec2): Vec2 {
    const len = Math.sqrt(v.x * v.x + v.y * v.y);
    if (len < 1e-10) return { x: 0, y: 0 };
    return { x: v.x / len, y: v.y / len };
  },

  dot(a: Vec2, b: Vec2): number {
    return a.x * b.x + a.y * b.y;
  },

  /** Perpendicular (90° counterclockwise) */
  perp(v: Vec2): Vec2 {
    return { x: -v.y, y: v.x };
  },

  /** Linear interpolation */
  lerp(a: Vec2, b: Vec2, t: number): Vec2 {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    };
  },

  /** Negate */
  negate(v: Vec2): Vec2 {
    return { x: -v.x, y: -v.y };
  },

  /** Random unit vector */
  randomUnit(): Vec2 {
    const angle = Math.random() * Math.PI * 2;
    return { x: Math.cos(angle), y: Math.sin(angle) };
  },

  /** Random vector within a radius */
  randomInRadius(radius: number): Vec2 {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    return { x: Math.cos(angle) * r, y: Math.sin(angle) * r };
  },

  /** Reflect v across normal n */
  reflect(v: Vec2, n: Vec2): Vec2 {
    const d = 2 * (v.x * n.x + v.y * n.y);
    return { x: v.x - d * n.x, y: v.y - d * n.y };
  },

  /** Rotate by angle in radians */
  rotate(v: Vec2, angle: number): Vec2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      x: v.x * cos - v.y * sin,
      y: v.x * sin + v.y * cos,
    };
  },

  zero(): Vec2 {
    return { x: 0, y: 0 };
  },
};

// ─── Scalar math helpers ────────────────────────────────────────────────────

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutQuad(t: number): number {
  return t * (2 - t);
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

/** Gaussian random number (Box-Muller transform) */
export function gaussianRandom(mean = 0, stddev = 1): number {
  const u1 = Math.random();
  const u2 = Math.random();
  const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return z0 * stddev + mean;
}

/** Generate unique ID */
let _idCounter = 0;
export function uniqueId(prefix = "id"): string {
  return `${prefix}_${++_idCounter}_${(Math.random() * 0xffff) | 0}`;
}
