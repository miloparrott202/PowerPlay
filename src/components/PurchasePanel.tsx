"use client";

import React, { useState } from "react";
import { useGameStore, type SpendCategory } from "@/store/gameStore";
import {
  formatBudget,
  computeGridDecay,
  computeRDDiscount,
  computeGridExpansionMW,
} from "@/lib/gameEngine";

interface SpendOption {
  id: SpendCategory;
  label: string;
  icon: string;
  color: string;
  borderColor: string;
  hoverColor: string;
  description: string;
  detail: (state: ReturnType<typeof useSpendState>) => string;
}

function useSpendState() {
  const budget = useGameStore((s) => s.budget);
  const spent = useGameStore((s) => s.turnSpentBudget);
  const gridCapacity = useGameStore((s) => s.gridCapacity);
  const cumulativeRD = useGameStore((s) => s.cumulativeRD);
  const emergencyReserves = useGameStore((s) => s.emergencyReserves);
  const turnRDSpend = useGameStore((s) => s.turnRDSpend);
  const turnMaintenanceSpend = useGameStore((s) => s.turnMaintenanceSpend);
  const turnPRSpend = useGameStore((s) => s.turnPRSpend);
  const turnWorkforceSpend = useGameStore((s) => s.turnWorkforceSpend);
  const turnReservesSpend = useGameStore((s) => s.turnReservesSpend);
  const turnEnvCleanupSpend = useGameStore((s) => s.turnEnvCleanupSpend);
  const turnGridExpansionSpend = useGameStore((s) => s.turnGridExpansionSpend);
  const turnLobbyingSpend = useGameStore((s) => s.turnLobbyingSpend);

  return {
    remaining: Math.round((budget - spent) * 10) / 10,
    gridCapacity,
    cumulativeRD,
    emergencyReserves,
    turnRDSpend,
    turnMaintenanceSpend,
    turnPRSpend,
    turnWorkforceSpend,
    turnReservesSpend,
    turnEnvCleanupSpend,
    turnGridExpansionSpend,
    turnLobbyingSpend,
  };
}

const SPEND_OPTIONS: SpendOption[] = [
  {
    id: "maintenance",
    label: "Grid Maintenance",
    icon: "{=}",
    color: "text-amber-400",
    borderColor: "border-amber-500/30",
    hoverColor: "hover:bg-amber-500/10",
    description: "Prevent grid capacity decay. Without spending, 1% of capacity degrades each year.",
    detail: (s) => {
      const cost = s.gridCapacity * 0.000005;
      const decay = computeGridDecay(s.gridCapacity, s.turnMaintenanceSpend);
      return `Maint. cost: ~${formatBudget(cost)} | ${s.turnMaintenanceSpend > 0 ? formatBudget(s.turnMaintenanceSpend) + " spent" : "0 spent"} | Projected decay: ${decay.toLocaleString()} MW`;
    },
  },
  {
    id: "rd",
    label: "R&D Investment",
    icon: "{?}",
    color: "text-blue-400",
    borderColor: "border-blue-500/30",
    hoverColor: "hover:bg-blue-500/10",
    description: "Cumulative investment reduces all tech tree costs. Compounds over the entire game.",
    detail: (s) => {
      const totalRD = s.cumulativeRD + s.turnRDSpend;
      const discount = computeRDDiscount(totalRD);
      return `Lifetime R&D: ${formatBudget(totalRD)} | Current discount: ${(discount * 100).toFixed(1)}%`;
    },
  },
  {
    id: "gridExpansion",
    label: "Grid Expansion",
    icon: "{+}",
    color: "text-cyan-400",
    borderColor: "border-cyan-500/30",
    hoverColor: "hover:bg-cyan-500/10",
    description: "Build raw transmission/distribution infrastructure. $1B = 600 MW. Always available.",
    detail: (s) => {
      const mw = computeGridExpansionMW(s.turnGridExpansionSpend, s.gridCapacity);
      return s.turnGridExpansionSpend > 0
        ? `${formatBudget(s.turnGridExpansionSpend)} spent -> +${mw.toLocaleString()} MW`
        : "No grid expansion this turn";
    },
  },
  {
    id: "workforce",
    label: "Workforce Development",
    icon: "{^}",
    color: "text-teal-400",
    borderColor: "border-teal-500/30",
    hoverColor: "hover:bg-teal-500/10",
    description: "Each $B adds +5% bonus to capacity gains from tech purchases. +1 opinion per $2B.",
    detail: (s) => {
      const bonus = s.turnWorkforceSpend * 5;
      const opinion = Math.floor(s.turnWorkforceSpend / 2);
      return s.turnWorkforceSpend > 0
        ? `${formatBudget(s.turnWorkforceSpend)} spent | +${bonus}% capacity | +${opinion} opinion`
        : "No workforce investment this turn";
    },
  },
  {
    id: "envCleanup",
    label: "Environmental Remediation",
    icon: "{~}",
    color: "text-emerald-400",
    borderColor: "border-emerald-500/30",
    hoverColor: "hover:bg-emerald-500/10",
    description: "Direct cleanup spending to improve ENV score. Diminishing returns on heavy investment.",
    detail: (s) => {
      return s.turnEnvCleanupSpend > 0
        ? `${formatBudget(s.turnEnvCleanupSpend)} spent on remediation`
        : "No remediation this turn";
    },
  },
  {
    id: "pr",
    label: "Public Relations",
    icon: "{%}",
    color: "text-purple-400",
    borderColor: "border-purple-500/30",
    hoverColor: "hover:bg-purple-500/10",
    description: "Mitigates NIMBY penalties from building new infrastructure this turn.",
    detail: (s) => {
      return s.turnPRSpend > 0
        ? `${formatBudget(s.turnPRSpend)} spent on PR`
        : "No PR spending this turn";
    },
  },
  {
    id: "lobbying",
    label: "Lobbying & Advocacy",
    icon: "{>}",
    color: "text-rose-400",
    borderColor: "border-rose-500/30",
    hoverColor: "hover:bg-rose-500/10",
    description: "Reduces severity of negative events by up to 30%. +1 opinion per $B.",
    detail: (s) => {
      const reduction = Math.min(30, s.turnLobbyingSpend * 5);
      return s.turnLobbyingSpend > 0
        ? `${formatBudget(s.turnLobbyingSpend)} spent | -${reduction}% event damage`
        : "No lobbying this turn";
    },
  },
  {
    id: "reserves",
    label: "Emergency Reserve Fund",
    icon: "{$}",
    color: "text-yellow-400",
    borderColor: "border-yellow-500/30",
    hoverColor: "hover:bg-yellow-500/10",
    description: "Reserves reduce budget impact of disasters by up to 50%. Cap: $20B.",
    detail: (s) => {
      const total = s.emergencyReserves + s.turnReservesSpend;
      return `Reserve balance: ${formatBudget(total)} / ${formatBudget(20)}`;
    },
  },
];

function SpendInput({
  option,
  spendState,
}: {
  option: SpendOption;
  spendState: ReturnType<typeof useSpendState>;
}) {
  const [input, setInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const spendOnCategory = useGameStore((s) => s.spendOnCategory);

  const handleSpend = () => {
    const amount = parseFloat(input);
    if (!isNaN(amount) && amount > 0) {
      spendOnCategory(option.id, amount);
      setInput("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSpend();
  };

  return (
    <div
      className={`glass-card border ${option.borderColor} ${option.hoverColor} transition-colors`}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-3 py-2.5 flex items-center gap-2 text-left"
      >
        <span className={`font-mono text-xs ${option.color}`}>
          {option.icon}
        </span>
        <span className="text-sm font-medium flex-1">{option.label}</span>
        <span className="text-[10px] font-mono text-gray-600">
          {expanded ? "[-]" : "[+]"}
        </span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 space-y-2 animate-fade-in">
          <p className="text-xs text-gray-500 leading-relaxed">
            {option.description}
          </p>
          <p className="text-[10px] font-mono text-gray-600">
            {option.detail(spendState)}
          </p>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              step={0.5}
              placeholder="$B"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 px-2 py-1.5 rounded bg-white/5 border border-white/10 text-xs font-mono text-white placeholder:text-gray-700 focus:outline-none focus:ring-1 focus:ring-white/20"
            />
            <button
              onClick={handleSpend}
              disabled={spendState.remaining <= 0}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors disabled:opacity-20 bg-white/5 border border-white/10 hover:bg-white/10 ${option.color}`}
            >
              Spend
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PurchasePanel() {
  const phase = useGameStore((s) => s.phase);
  const budget = useGameStore((s) => s.budget);
  const spent = useGameStore((s) => s.turnSpentBudget);
  const capacityAdded = useGameStore((s) => s.turnCapacityAdded);
  const endPurchasePhase = useGameStore((s) => s.endPurchasePhase);
  const spendState = useSpendState();

  if (phase !== "purchasing") return null;

  const remaining = Math.round((budget - spent) * 10) / 10;

  return (
    <div className="glass-card p-4 space-y-3">
      <h2 className="text-lg font-bold tracking-tight">Annual Decisions</h2>

      <div className="text-sm text-gray-400 space-y-0.5">
        <p>
          Treasury:{" "}
          <span className="text-yellow-400 font-mono font-bold">
            {formatBudget(remaining)}
          </span>
          <span className="text-gray-600 text-xs font-mono">
            {" "}/ {formatBudget(budget)}
          </span>
        </p>
        {capacityAdded > 0 && (
          <p className="text-xs">
            Capacity added:{" "}
            <span className="text-cyan-400 font-mono">
              +{capacityAdded.toLocaleString()} MW
            </span>
          </p>
        )}
      </div>

      {/* Spending categories */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-widest">
          Spending Categories
        </div>
        {SPEND_OPTIONS.map((opt) => (
          <SpendInput key={opt.id} option={opt} spendState={spendState} />
        ))}
      </div>

      <button
        onClick={endPurchasePhase}
        className="w-full py-3 rounded-lg bg-blue-500/20 border border-blue-500/40 text-blue-300 font-semibold hover:bg-blue-500/30 transition-colors text-sm"
      >
        End Purchasing Phase --&gt;
      </button>
    </div>
  );
}
