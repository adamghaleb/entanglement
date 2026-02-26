"use client";

import { useEntanglementStore } from "@/lib/store";

export default function StatsOverlay() {
  const stats = useEntanglementStore((s) => s.stats);
  const showStats = useEntanglementStore((s) => s.showStats);

  if (!showStats) return null;

  return (
    <div className="fixed top-5 right-5 z-20 select-none pointer-events-none">
      <div className="flex flex-col items-end gap-2 font-mono text-[10px] tracking-wide">
        <StatRow label="Particles" value={stats.totalParticles} />
        <StatRow
          label="Entangled"
          value={stats.entangledPairs}
          color="text-white/50"
        />
        <StatRow
          label="Measured"
          value={stats.measurementCount}
          color="text-white/40"
        />
        <StatRow
          label="Decoherence"
          value={stats.decoherenceEvents}
          color="text-white/30"
        />
        <span className="text-white/15 text-[9px] mt-1">{stats.fps} fps</span>
      </div>
    </div>
  );
}

function StatRow({
  label,
  value,
  color = "text-white/60",
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-white/20 uppercase tracking-[0.15em]">{label}</span>
      <span className={`tabular-nums ${color}`}>{value}</span>
    </div>
  );
}
