"use client";

import { useEntanglementStore } from "@/lib/store";

export default function ModeIndicator() {
  const modeLabel = useEntanglementStore((s) => s.modeLabel);

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-20 select-none pointer-events-none">
      <div className="flex items-center gap-2 px-4 py-1.5 text-[11px] font-mono tracking-[0.08em] text-white/50 border border-white/[0.06] rounded-full bg-black/30 backdrop-blur-sm">
        <span className="w-1 h-1 rounded-full bg-white/20" />
        {modeLabel}
        <span className="text-white/20 text-[9px] ml-1">Tab</span>
      </div>
    </div>
  );
}
