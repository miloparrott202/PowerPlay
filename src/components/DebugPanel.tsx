"use client";

import React, { useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { formatBudget } from "@/lib/gameEngine";

export default function DebugPanel() {
  const debugMode = useGameStore((s) => s.debugMode);
  const toggleDebug = useGameStore((s) => s.toggleDebug);
  const year = useGameStore((s) => s.year);
  const budget = useGameStore((s) => s.budget);
  const publicOpinion = useGameStore((s) => s.publicOpinion);
  const envScore = useGameStore((s) => s.envScore);
  const gridCapacity = useGameStore((s) => s.gridCapacity);
  const gridDemand = useGameStore((s) => s.gridDemand);
  const demandMultiplier = useGameStore((s) => s.demandMultiplier);
  const categoryLocks = useGameStore((s) => s.categoryLocks);
  const costPenalties = useGameStore((s) => s.costPenalties);
  const purchasedTechIds = useGameStore((s) => s.purchasedTechIds);
  const cumulativeRD = useGameStore((s) => s.cumulativeRD);
  const emergencyReserves = useGameStore((s) => s.emergencyReserves);
  const eventLog = useGameStore((s) => s.eventLog);
  const setDebugYear = useGameStore((s) => s.setDebugYear);
  const setDebugBudget = useGameStore((s) => s.setDebugBudget);
  const setDebugPublicOpinion = useGameStore((s) => s.setDebugPublicOpinion);

  const [yearInput, setYearInput] = useState(String(year));
  const [budgetInput, setBudgetInput] = useState(String(budget));
  const [opinionInput, setOpinionInput] = useState(String(publicOpinion));

  return (
    <>
      <button
        onClick={toggleDebug}
        className="fixed bottom-4 right-4 z-40 w-10 h-10 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs font-mono flex items-center justify-center hover:bg-gray-700 transition-colors"
        title="Toggle Debug Panel"
      >
        {debugMode ? "x" : ">_"}
      </button>

      {debugMode && (
        <div className="fixed bottom-16 right-4 z-40 w-80 glass-card border-red-500/30 p-4 space-y-3 animate-slide-up max-h-[80vh] overflow-y-auto text-xs">
          <h3 className="text-sm font-bold text-red-400 flex items-center gap-2">
            <span className="font-mono">[&gt;_]</span> Debug / Playtest Panel
          </h3>

          <DebugField
            label="Year"
            value={yearInput}
            onChange={setYearInput}
            onApply={() => setDebugYear(parseInt(yearInput, 10))}
          />

          <DebugField
            label="Budget ($B)"
            value={budgetInput}
            onChange={setBudgetInput}
            onApply={() => setDebugBudget(parseFloat(budgetInput))}
          />

          <DebugField
            label="Pub. Opinion"
            value={opinionInput}
            onChange={setOpinionInput}
            onApply={() =>
              setDebugPublicOpinion(parseInt(opinionInput, 10))
            }
          />

          <div className="border-t border-white/10 pt-2 space-y-1 font-mono text-gray-500">
            <p>ENV: {envScore}</p>
            <p>Budget: {formatBudget(budget)}</p>
            <p>
              Grid: {(gridCapacity / 1000).toFixed(1)} / {(gridDemand / 1000).toFixed(1)} GW
            </p>
            <p>Demand Mult: {demandMultiplier.toFixed(2)}</p>
            <p>Tech Purchased: {purchasedTechIds.length}</p>
            <p>Active Locks: {categoryLocks.length}</p>
            <p>Active Penalties: {costPenalties.length}</p>
            <p>Cumulative R&D: {formatBudget(cumulativeRD)}</p>
            <p>Emergency Reserves: {formatBudget(emergencyReserves)}</p>
            <p>Events Seen: {eventLog.length}</p>
          </div>

          {eventLog.length > 0 && (
            <div className="border-t border-white/10 pt-2">
              <div className="text-gray-500 font-semibold mb-1">
                Event Log
              </div>
              <div className="space-y-0.5 max-h-32 overflow-y-auto">
                {eventLog.map((e, i) => (
                  <div key={i} className="text-gray-600">
                    [{e.year ?? "?"}] {e.name}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function DebugField({
  label,
  value,
  onChange,
  onApply,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onApply: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <label className="w-24 text-gray-500 shrink-0">{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 px-2 py-1 rounded bg-white/5 border border-white/10 font-mono text-white focus:outline-none focus:ring-1 focus:ring-red-500/50"
      />
      <button
        onClick={onApply}
        className="px-2 py-1 rounded bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 transition-colors"
      >
        Set
      </button>
    </div>
  );
}
