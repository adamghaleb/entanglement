// ============================================================================
// Color System — Complementary pairs, HSL math, Fadicolors palette
// ============================================================================

/** HSL color representation */
export interface HSL {
  h: number; // [0..360]
  s: number; // [0..100]
  l: number; // [0..100]
}

/** Pre-defined entanglement color pairs (Fadicolors-inspired) */
export const ENTANGLEMENT_HUES: number[] = [
  300, // magenta → green (120)
  180, // cyan → red (0)
  60, // yellow → purple (240)
  30, // orange → blue (210)
  330, // pink → teal (150)
  270, // violet → chartreuse (90)
];

/** Get complementary hue (180° opposite on color wheel) */
export function complementaryHue(hue: number): number {
  return (hue + 180) % 360;
}

/** Get an entanglement color pair by index */
export function getEntanglementColorPair(index: number): { a: HSL; b: HSL } {
  const baseHue = ENTANGLEMENT_HUES[index % ENTANGLEMENT_HUES.length];
  const compHue = complementaryHue(baseHue);
  return {
    a: { h: baseHue, s: 85, l: 60 },
    b: { h: compHue, s: 85, l: 60 },
  };
}

/** Convert HSL to CSS string */
export function hslToString(hsl: HSL, alpha = 1): string {
  return `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${alpha})`;
}

/** Convert HSL to RGB (0-255) */
export function hslToRgb(
  h: number,
  s: number,
  l: number,
): [number, number, number] {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
  };
  return [
    Math.round(f(0) * 255),
    Math.round(f(8) * 255),
    Math.round(f(4) * 255),
  ];
}

/** Convert HSL to hex string */
export function hslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/** Particle default color (soft white) */
export const DEFAULT_PARTICLE_COLOR: HSL = { h: 0, s: 0, l: 85 };

/** Lerp between two HSL colors, handling hue wrapping */
export function lerpHSL(a: HSL, b: HSL, t: number): HSL {
  // Shortest path for hue interpolation
  let dh = b.h - a.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return {
    h: (((a.h + dh * t) % 360) + 360) % 360,
    s: a.s + (b.s - a.s) * t,
    l: a.l + (b.l - a.l) * t,
  };
}

/** Adjust lightness for energy mode */
export function energyAdjustedColor(base: HSL, energy: number): HSL {
  // energy 0 = dim (l=20), 0.5 = normal, 1.0 = bright (l=90)
  const lightness = 20 + energy * 70;
  return { h: base.h, s: base.s, l: lightness };
}

/** Get glow color (more saturated, slightly lighter) */
export function glowColor(base: HSL): HSL {
  return {
    h: base.h,
    s: Math.min(100, base.s + 10),
    l: Math.min(100, base.l + 20),
  };
}
