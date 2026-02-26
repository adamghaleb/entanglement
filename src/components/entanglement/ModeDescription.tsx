"use client";

import { useEntanglementStore } from "@/lib/store";

export default function ModeDescription() {
  const modeDescription = useEntanglementStore((s) => s.modeDescription);

  return (
    <div className="fixed bottom-5 left-5 z-20 select-none pointer-events-none">
      <p className="text-white/15 text-[10px] font-mono tracking-wide max-w-xs leading-relaxed">
        {modeDescription}
      </p>
    </div>
  );
}
