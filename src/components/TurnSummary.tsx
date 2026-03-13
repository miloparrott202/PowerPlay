"use client";

import React from "react";
import { useGameStore } from "@/store/gameStore";
import { formatBudget, computeGridDecay } from "@/lib/gameEngine";

export default function TurnSummary() {
  const phase = useGameStore((s) => s.phase);
  const year = useGameStore((s) => s.year);
  const budget = useGameStore((s) => s.budget);
  const spent = useGameStore((s) => s.turnSpentBudget);
  const capacityAdded = useGameStore((s) => s.turnCapacityAdded);
  const gridCapacity = useGameStore((s) => s.gridCapacity);
  const gridDemand = useGameStore((s) => s.gridDemand);
  const envScore = useGameStore((s) => s.envScore);
  const publicOpinion = useGameStore((s) => s.publicOpinion);
  const advanceTurn = useGameStore((s) => s.advanceTurn);
  const turnMaintenanceSpend = useGameStore((s) => s.turnMaintenanceSpend);

  if (phase !== "summary") return null;

  const surplus = gridCapacity - gridDemand;
  const saved = Math.round((budget - spent) * 10) / 10;
  const projectedDecay = computeGridDecay(gridCapacity, turnMaintenanceSpend);

  return (
    <div className="glass-card p-6 space-y-4 animate-fade-in">
      <h2 className="text-lg font-bold tracking-tight">
        Year {year} Summary
      </h2>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <SummaryItem label="Budget Spent" value={formatBudget(spent)} color="text-yellow-400" />
        <SummaryItem label="Carrying Over" value={formatBudget(saved)} color="text-gray-400" />
        <SummaryItem
          label="Capacity Added"
          value={`${capacityAdded.toLocaleString()} MW`}
          color="text-cyan-400"
        />
        <SummaryItem
          label="Grid Decay"
          value={`-${projectedDecay.toLocaleString()} MW`}
          color={projectedDecay > 0 ? "text-red-400" : "text-gray-500"}
        />
        <SummaryItem
          label="Grid Surplus"
          value={`${surplus >= 0 ? "+" : ""}${(surplus / 1000).toFixed(1)} GW`}
          color={surplus >= 0 ? "text-emerald-400" : "text-red-400"}
        />
        <SummaryItem label="ENV Score" value={`${envScore}/100`} color="text-teal-400" />
        <SummaryItem
          label="Public Opinion"
          value={`${publicOpinion}/100`}
          color="text-purple-400"
        />
      </div>

      <button
        onClick={advanceTurn}
        className="w-full py-3 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold hover:bg-emerald-500/30 transition-colors"
      >
        Advance to {year + 1} --&gt;
      </button>
    </div>
  );
}

function SummaryItem({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="glass-card p-3 text-center">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`text-lg font-bold font-mono ${color}`}>{value}</div>
    </div>
  );
}
