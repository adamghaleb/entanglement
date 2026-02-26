"use client";

import { useEntanglementStore } from "@/lib/store";

export default function Instructions() {
  const show = useEntanglementStore((s) => s.showInstructions);

  return (
    <div
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-20 select-none pointer-events-none
        transition-opacity duration-1500 ${show ? "opacity-100" : "opacity-0"}`}
    >
      <div className="flex items-center gap-4 text-[9px] font-mono uppercase tracking-[0.15em] text-white/25">
        <span>Drag to entangle</span>
        <span className="w-px h-2.5 bg-white/10" />
        <span>Click to measure</span>
        <span className="w-px h-2.5 bg-white/10" />
        <span>Double-click to destroy</span>
        <span className="w-px h-2.5 bg-white/10" />
        <span>Space to pause</span>
      </div>
    </div>
  );
}
