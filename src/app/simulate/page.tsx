"use client";

import dynamic from "next/dynamic";
import StatsOverlay from "@/components/entanglement/StatsOverlay";
import ModeIndicator from "@/components/entanglement/ModeIndicator";
import ModeDescription from "@/components/entanglement/ModeDescription";
import Instructions from "@/components/entanglement/Instructions";
import ControlPanel from "@/components/entanglement/ControlPanel";

const EntanglementCanvas = dynamic(
  () => import("@/components/entanglement/EntanglementCanvas"),
  { ssr: false },
);

export default function SimulatePage() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black">
      <EntanglementCanvas />
      <ModeIndicator />
      <StatsOverlay />
      <ModeDescription />
      <Instructions />
      <ControlPanel />
    </main>
  );
}
