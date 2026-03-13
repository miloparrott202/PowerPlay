"use client";

import React from "react";
import { useGameStore } from "@/store/gameStore";
import { formatBudget, computeRDDiscount } from "@/lib/gameEngine";

function MetricBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">{label}</span>
        <span className="font-mono font-semibold">{value}/100</span>
      </div>
      <div className="progress-bar">
        <div
          className="progress-bar-fill"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

const MetricBarMemo = React.memo(MetricBar);

function GridStatus() {
  const demand = useGameStore((s) => s.gridDemand);
  const capacity = useGameStore((s) => s.gridCapacity);
  const ratio = capacity / Math.max(demand, 1);
  const statusColor =
    ratio >= 1.2
      ? "text-emerald-400"
      : ratio >= 1.0
        ? "text-yellow-400"
        : "text-red-400";
  const statusLabel =
    ratio >= 1.2
      ? "SURPLUS"
      : ratio >= 1.0
        ? "ADEQUATE"
        : "DEFICIT";

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">Grid Status</span>
        <span className={`font-mono font-bold ${statusColor}`}>
          {statusLabel}
        </span>
      </div>
      <div className="flex gap-2 text-xs font-mono">
        <div className="flex-1 glass-card p-2 text-center">
          <div className="text-gray-500">Capacity</div>
          <div className="text-lg font-bold text-cyan-400">
            {(capacity / 1000).toFixed(1)} GW
          </div>
        </div>
        <div className="flex-1 glass-card p-2 text-center">
          <div className="text-gray-500">Demand</div>
          <div className="text-lg font-bold text-orange-400">
            {(demand / 1000).toFixed(1)} GW
          </div>
        </div>
      </div>
    </div>
  );
}

const GridStatusMemo = React.memo(GridStatus);

function BudgetDisplay() {
  const budget = useGameStore((s) => s.budget);
  const spent = useGameStore((s) => s.turnSpentBudget);
  const remaining = Math.round((budget - spent) * 10) / 10;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-gray-400">Treasury</span>
        <span className="font-mono text-yellow-400 font-bold">
          {formatBudget(remaining)}
          <span className="text-gray-600 text-xs"> / {formatBudget(budget)}</span>
        </span>
      </div>
      <div className="progress-bar">
        <div
          className="progress-bar-fill bg-yellow-500"
          style={{ width: `${(remaining / Math.max(budget, 0.1)) * 100}%` }}
        />
      </div>
    </div>
  );
}

const BudgetDisplayMemo = React.memo(BudgetDisplay);

function PersistentStats() {
  const cumulativeRD = useGameStore((s) => s.cumulativeRD);
  const emergencyReserves = useGameStore((s) => s.emergencyReserves);

  if (cumulativeRD === 0 && emergencyReserves === 0) return null;

  const rdDiscount = computeRDDiscount(cumulativeRD);

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
        Strategic Assets
      </div>
      {cumulativeRD > 0 && (
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">R&D (tech discount)</span>
          <span className="font-mono text-blue-400">
            {formatBudget(cumulativeRD)} / -{(rdDiscount * 100).toFixed(1)}%
          </span>
        </div>
      )}
      {emergencyReserves > 0 && (
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Emergency Reserves</span>
          <span className="font-mono text-yellow-400">
            {formatBudget(emergencyReserves)} / $20B
          </span>
        </div>
      )}
    </div>
  );
}

const PersistentStatsMemo = React.memo(PersistentStats);

function ActiveModifiers() {
  const locks = useGameStore((s) => s.categoryLocks);
  const penalties = useGameStore((s) => s.costPenalties);

  if (locks.length === 0 && penalties.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
        Active Modifiers
      </div>
      {locks.map((l, i) => (
        <div
          key={`lock-${i}`}
          className="text-xs flex items-center gap-2 text-red-400"
        >
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          {l.category} locked ({l.turnsRemaining} turns)
        </div>
      ))}
      {penalties.map((p, i) => (
        <div
          key={`pen-${i}`}
          className="text-xs flex items-center gap-2 text-amber-400"
        >
          <span className="w-2 h-2 rounded-full bg-amber-500" />
          {p.category} cost x{p.multiplier.toFixed(1)} ({p.turnsRemaining} turns)
        </div>
      ))}
    </div>
  );
}

const ActiveModifiersMemo = React.memo(ActiveModifiers);

export default function MetricsPanel() {
  const year = useGameStore((s) => s.year);
  const turn = useGameStore((s) => s.turn);
  const envScore = useGameStore((s) => s.envScore);
  const publicOpinion = useGameStore((s) => s.publicOpinion);

  return (
    <div className="glass-card p-4 space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-2xl font-bold tracking-tight">{year}</h2>
        <span className="text-sm text-gray-500 font-mono">
          Turn {turn}/100
        </span>
      </div>

      <BudgetDisplayMemo />
      <GridStatusMemo />

      <MetricBarMemo
        label="Environmental Score"
        value={envScore}
        max={100}
        color="#2dd4bf"
      />
      <MetricBarMemo
        label="Public Opinion"
        value={publicOpinion}
        max={100}
        color="#a78bfa"
      />

      <PersistentStatsMemo />
      <ActiveModifiersMemo />
    </div>
  );
}
