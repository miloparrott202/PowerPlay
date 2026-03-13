"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useGameStore } from "@/store/gameStore";
import { formatBudget, computeGridDecay } from "@/lib/gameEngine";

type Severity = "critical" | "warning" | "info";

interface Warning {
  id: string;
  severity: Severity;
  title: string;
  message: string;
  dismissedAt?: number;
}

const SEVERITY_STYLES: Record<Severity, { border: string; bg: string; title: string; icon: string }> = {
  critical: {
    border: "border-red-500/60",
    bg: "bg-red-950/80",
    title: "text-red-400",
    icon: "/!\\",
  },
  warning: {
    border: "border-amber-500/50",
    bg: "bg-amber-950/70",
    title: "text-amber-400",
    icon: "/~\\",
  },
  info: {
    border: "border-blue-500/40",
    bg: "bg-blue-950/60",
    title: "text-blue-400",
    icon: "(!)",
  },
};

function evaluateWarnings(state: {
  gridCapacity: number;
  gridDemand: number;
  envScore: number;
  publicOpinion: number;
  budget: number;
  turnSpentBudget: number;
  turnMaintenanceSpend: number;
  emergencyReserves: number;
  year: number;
  turn: number;
  phase: string;
}): Warning[] {
  const warnings: Warning[] = [];
  const remaining = Math.round((state.budget - state.turnSpentBudget) * 10) / 10;
  const ratio = state.gridCapacity / Math.max(state.gridDemand, 1);
  const projectedDecay = computeGridDecay(state.gridCapacity, state.turnMaintenanceSpend);

  if (ratio < 0.85) {
    warnings.push({
      id: "grid_critical",
      severity: "critical",
      title: "Grid Crisis",
      message: `Capacity is ${((1 - ratio) * 100).toFixed(0)}% below demand. Rolling blackouts are imminent.`,
    });
  } else if (ratio < 1.0) {
    warnings.push({
      id: "grid_deficit",
      severity: "warning",
      title: "Grid Deficit",
      message: `Capacity is ${((1 - ratio) * 100).toFixed(0)}% below demand. Build more capacity or face opinion penalties.`,
    });
  }

  if (state.envScore <= 15) {
    warnings.push({
      id: "env_critical",
      severity: "critical",
      title: "GAME WILL END -- Ecological Meltdown",
      message: `ENV ${state.envScore}/100. The rivers are flammable, the birds have filed a class-action lawsuit, and the last tree just packed its bags. At ENV 0, the EPA dissolves your agency and Nature files for a restraining order. GAME OVER.`,
    });
  } else if (state.envScore <= 30) {
    warnings.push({
      id: "env_low",
      severity: "warning",
      title: "GAME WILL END if ENV hits 0",
      message: `ENV ${state.envScore}/100. Fish are evolving legs just to leave your waterways. At ENV 0, the ecosystem collapses entirely and your administration is remembered as a cautionary tale in biology textbooks. Invest in environmental remediation immediately.`,
    });
  }

  if (state.publicOpinion <= 15) {
    warnings.push({
      id: "opinion_critical",
      severity: "critical",
      title: "GAME WILL END -- Civil Unrest",
      message: `Opinion ${state.publicOpinion}/100. This is not a dictatorship. Purchases of tar and purchases of feathers are increasing dramatically. At opinion 0, Congress impeaches you and the mob shows up with pitchforks. GAME OVER.`,
    });
  } else if (state.publicOpinion <= 30) {
    warnings.push({
      id: "opinion_low",
      severity: "warning",
      title: "GAME WILL END if Opinion hits 0",
      message: `Opinion ${state.publicOpinion}/100. This is not a dictatorship. Purchases of tar and purchases of feathers are increasing dramatically. At opinion 0, the people remove you from office—with enthusiasm. Invest in PR and lobbying before it's too late.`,
    });
  }

  if (remaining <= 0 && state.phase === "purchasing") {
    warnings.push({
      id: "budget_empty",
      severity: "critical",
      title: "Treasury Empty",
      message: "No funds remaining this turn. End your purchasing phase.",
    });
  } else if (remaining < state.budget * 0.1 && remaining > 0 && state.phase === "purchasing") {
    warnings.push({
      id: "budget_low",
      severity: "info",
      title: "Low Funds",
      message: `Only ${formatBudget(remaining)} remaining this turn.`,
    });
  }

  if (
    state.phase === "purchasing" &&
    state.turnMaintenanceSpend === 0 &&
    projectedDecay > 0 &&
    state.turn > 1
  ) {
    warnings.push({
      id: "no_maintenance",
      severity: "warning",
      title: "No Maintenance",
      message: `Grid will lose ${projectedDecay.toLocaleString()} MW to decay. Spend on Grid Maintenance to prevent this.`,
    });
  }

  if (state.emergencyReserves === 0 && state.year >= 1980 && state.turn > 30) {
    warnings.push({
      id: "no_reserves",
      severity: "info",
      title: "No Emergency Reserves",
      message: "You have no reserves to cushion against disaster events.",
    });
  }

  return warnings;
}

const AUTO_DISMISS_MS: Record<Severity, number> = {
  critical: 12000,
  warning: 8000,
  info: 6000,
};

function WarningToast({
  warning,
  onDismiss,
  entering,
}: {
  warning: Warning;
  onDismiss: (id: string) => void;
  entering: boolean;
}) {
  const style = SEVERITY_STYLES[warning.severity];

  return (
    <div
      className={`
        ${style.bg} ${style.border} border backdrop-blur-md
        rounded-lg p-3 max-w-xs shadow-lg shadow-black/30
        transition-all duration-500 cursor-pointer
        hover:brightness-110
        ${entering ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"}
      `}
      onClick={() => onDismiss(warning.id)}
      role="alert"
    >
      <div className="flex items-start gap-2">
        <span className={`font-mono text-[10px] ${style.title} shrink-0 mt-0.5`}>
          {style.icon}
        </span>
        <div className="min-w-0">
          <div className={`text-xs font-bold ${style.title}`}>
            {warning.title}
          </div>
          <p className="text-[11px] text-gray-400 leading-snug mt-0.5">
            {warning.message}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function WarningsOverlay() {
  const gridCapacity = useGameStore((s) => s.gridCapacity);
  const gridDemand = useGameStore((s) => s.gridDemand);
  const envScore = useGameStore((s) => s.envScore);
  const publicOpinion = useGameStore((s) => s.publicOpinion);
  const budget = useGameStore((s) => s.budget);
  const turnSpentBudget = useGameStore((s) => s.turnSpentBudget);
  const turnMaintenanceSpend = useGameStore((s) => s.turnMaintenanceSpend);
  const emergencyReserves = useGameStore((s) => s.emergencyReserves);
  const year = useGameStore((s) => s.year);
  const turn = useGameStore((s) => s.turn);
  const phase = useGameStore((s) => s.phase);

  const [activeWarnings, setActiveWarnings] = useState<Warning[]>([]);
  const [visible, setVisible] = useState<Set<string>>(new Set());
  const dismissedRef = useRef<Map<string, number>>(new Map());
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    dismissedRef.current.set(id, Date.now());
    setVisible((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    const timer = timersRef.current.get(id);
    if (timer) clearTimeout(timer);
    timersRef.current.delete(id);
  }, []);

  useEffect(() => {
    if (phase === "pregame" || phase === "gameover") {
      setActiveWarnings([]);
      setVisible(new Set());
      return;
    }

    const warnings = evaluateWarnings({
      gridCapacity,
      gridDemand,
      envScore,
      publicOpinion,
      budget,
      turnSpentBudget,
      turnMaintenanceSpend,
      emergencyReserves,
      year,
      turn,
      phase,
    });

    setActiveWarnings(warnings);

    const newVisible = new Set<string>();
    for (const w of warnings) {
      const dismissedTime = dismissedRef.current.get(w.id);
      // Re-show if dismissed more than 30s ago or never dismissed
      if (!dismissedTime || Date.now() - dismissedTime > 30000) {
        newVisible.add(w.id);

        if (!timersRef.current.has(w.id)) {
          const ms = AUTO_DISMISS_MS[w.severity];
          const timer = setTimeout(() => {
            dismiss(w.id);
          }, ms);
          timersRef.current.set(w.id, timer);
        }
      }
    }
    setVisible(newVisible);

    // Clean up timers for warnings that no longer exist
    Array.from(timersRef.current.entries()).forEach(([id, timer]) => {
      if (!warnings.some((w) => w.id === id)) {
        clearTimeout(timer);
        timersRef.current.delete(id);
      }
    });
  }, [
    gridCapacity, gridDemand, envScore, publicOpinion,
    budget, turnSpentBudget, turnMaintenanceSpend,
    emergencyReserves, year, turn, phase, dismiss,
  ]);

  // Clear all timers on unmount
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Array.from(timers.values()).forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const visibleWarnings = activeWarnings.filter((w) => visible.has(w.id));

  if (visibleWarnings.length === 0) return null;

  return (
    <div className="fixed bottom-16 right-16 z-30 flex flex-col-reverse gap-2 pointer-events-auto">
      {visibleWarnings.map((w) => (
        <WarningToast
          key={w.id}
          warning={w}
          onDismiss={dismiss}
          entering={visible.has(w.id)}
        />
      ))}
    </div>
  );
}
