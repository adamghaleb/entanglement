"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";

const HeroCanvas = dynamic(() => import("@/components/hero/HeroCanvas"), {
  ssr: false,
});

const MODES = [
  {
    name: "Position",
    desc: "Mirror movement — move one, the other follows inversely",
  },
  { name: "Spin", desc: "Anti-correlated rotation — stop one, stop both" },
  {
    name: "Energy",
    desc: "Conservation of energy — brighten one, dim the other",
  },
  { name: "Superposition", desc: "Probability clouds collapse on observation" },
];

export default function HeroPage() {
  const [mounted, setMounted] = useState(false);
  const [activeMode, setActiveMode] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveMode((prev) => (prev + 1) % MODES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative min-h-screen bg-black text-white overflow-hidden">
      <HeroCanvas />

      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent" />
      </div>

      <div
        className={`relative z-10 flex flex-col items-center justify-center min-h-screen px-6 transition-all duration-1000 ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
        }`}
      >
        <div
          className={`mb-8 transition-all duration-1000 delay-300 ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-white/40 border border-white/[0.06] rounded-full bg-white/[0.02]">
            <span className="w-1 h-1 rounded-full bg-cyan-400/60 animate-pulse" />
            Quantum-Inspired Simulation
          </span>
        </div>

        <h1
          className={`text-center transition-all duration-1000 delay-500 ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <span className="block text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-extralight tracking-[-0.04em] leading-[0.9]">
            Entangle
          </span>
          <span className="block text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-extralight tracking-[-0.04em] leading-[0.9] text-white/20">
            ment
          </span>
        </h1>

        <p
          className={`mt-8 max-w-md text-center text-sm font-light text-white/30 leading-relaxed transition-all duration-1000 delay-700 ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          200 particles. Verlet physics. Brownian motion.
          <br />
          Drag two close to entangle them — then watch
          <br />
          quantum mechanics come alive.
        </p>

        <div
          className={`mt-10 h-14 flex flex-col items-center justify-center transition-all duration-1000 delay-900 ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <div className="flex items-center gap-3 mb-2">
            {MODES.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveMode(i)}
                className={`h-1 rounded-full transition-all duration-500 ${
                  i === activeMode
                    ? "bg-white/60 w-4"
                    : "bg-white/15 w-1 hover:bg-white/25"
                }`}
              />
            ))}
          </div>
          <p className="text-[11px] font-mono text-white/20 text-center transition-all duration-500">
            <span className="text-white/40">{MODES[activeMode].name}</span>
            {" — "}
            {MODES[activeMode].desc}
          </p>
        </div>

        <div
          className={`mt-12 transition-all duration-1000 delay-[1100ms] ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <Link
            href="/simulate"
            className="group relative inline-flex items-center gap-3 px-8 py-3 text-sm font-mono tracking-wide text-white/80 border border-white/10 rounded-full bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20 hover:text-white transition-all duration-300"
          >
            <span>Launch Simulation</span>
            <svg
              className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.25 8.25L21 12m0 0l-3.75 3.75M21 12H3"
              />
            </svg>
          </Link>
        </div>

        <div
          className={`mt-20 flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-[10px] font-mono uppercase tracking-[0.15em] text-white/15 transition-all duration-1000 delay-[1300ms] px-4 ${
            mounted ? "opacity-100" : "opacity-0"
          }`}
        >
          <span>Verlet Integration</span>
          <span className="w-px h-3 bg-white/10 hidden sm:block" />
          <span>Spatial Hashing</span>
          <span className="w-px h-3 bg-white/10 hidden sm:block" />
          <span>Ornstein-Uhlenbeck</span>
          <span className="w-px h-3 bg-white/10 hidden sm:block" />
          <span>Canvas 2D</span>
        </div>
      </div>

      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-10">
        <div className="flex flex-col items-center gap-1 text-white/10">
          <span className="text-[9px] font-mono uppercase tracking-[0.2em]">
            Scroll
          </span>
          <svg
            className="w-3 h-3 animate-bounce"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 14l-7 7m0 0l-7-7"
            />
          </svg>
        </div>
      </div>

      <section className="relative z-10 px-6 py-32">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-extralight tracking-tight text-white/70 mb-12">
            How it works
          </h2>

          <div className="space-y-16">
            <div className="group">
              <div className="flex items-start gap-6">
                <span className="text-[10px] font-mono text-white/20 mt-1.5 shrink-0 w-6">
                  01
                </span>
                <div>
                  <h3 className="text-sm font-light text-white/50 mb-2">
                    Verlet Integration
                  </h3>
                  <p className="text-xs font-light text-white/20 leading-relaxed max-w-sm">
                    Position-based dynamics with implicit velocity. No explicit
                    velocity storage — movement emerges from the difference
                    between current and previous positions. Brownian forces
                    follow an Ornstein-Uhlenbeck process for realistic random
                    motion.
                  </p>
                </div>
              </div>
            </div>

            <div className="group">
              <div className="flex items-start gap-6">
                <span className="text-[10px] font-mono text-white/20 mt-1.5 shrink-0 w-6">
                  02
                </span>
                <div>
                  <h3 className="text-sm font-light text-white/50 mb-2">
                    Spatial Hash Collisions
                  </h3>
                  <p className="text-xs font-light text-white/20 leading-relaxed max-w-sm">
                    O(1) amortized collision detection via spatial hashing. The
                    grid rebuilds each frame, enabling impulse-based resolution
                    with mass weighting across hundreds of particles.
                  </p>
                </div>
              </div>
            </div>

            <div className="group">
              <div className="flex items-start gap-6">
                <span className="text-[10px] font-mono text-white/20 mt-1.5 shrink-0 w-6">
                  03
                </span>
                <div>
                  <h3 className="text-sm font-light text-white/50 mb-2">
                    Quantum Entanglement
                  </h3>
                  <p className="text-xs font-light text-white/20 leading-relaxed max-w-sm">
                    Drag two particles close to create an entangled pair.
                    Connected by sinusoidal standing wave threads, their
                    behaviors become correlated — position mirroring, spin
                    anti-correlation, energy conservation, or superposition
                    collapse. External collisions cause probabilistic
                    decoherence.
                  </p>
                </div>
              </div>
            </div>

            <div className="group">
              <div className="flex items-start gap-6">
                <span className="text-[10px] font-mono text-white/20 mt-1.5 shrink-0 w-6">
                  04
                </span>
                <div>
                  <h3 className="text-sm font-light text-white/50 mb-2">
                    Wave Function Collapse
                  </h3>
                  <p className="text-xs font-light text-white/20 leading-relaxed max-w-sm">
                    In superposition mode, unobserved particles exist as
                    Gaussian probability clouds. Click to measure — the wave
                    function collapses with radial shockwaves, and the entangled
                    partner collapses simultaneously regardless of distance.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-24 flex justify-center">
            <Link
              href="/simulate"
              className="group inline-flex items-center gap-3 text-sm font-mono text-white/30 hover:text-white/60 transition-colors duration-300"
            >
              <span>Enter the simulation</span>
              <svg
                className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17.25 8.25L21 12m0 0l-3.75 3.75M21 12H3"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
