"use client";

import React, { useMemo, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import {
  TECH_TREE,
  getNodeStatus,
  getEffectiveCost,
  type TechNode,
  type TechCategory,
  type NodeStatus,
} from "@/lib/techTree";
import { getLCOEMultiplier, formatBudget, computeRDDiscount, type CostCategory } from "@/lib/gameEngine";

const CATEGORY_META: Record<
  TechCategory,
  { label: string; color: string; icon: string }
> = {
  fossil: {
    label: "Fossil Fuels",
    color: "text-orange-400",
    icon: "[#]",
  },
  renewable: {
    label: "Renewables",
    color: "text-emerald-400",
    icon: "[~]",
  },
  nuclear: {
    label: "Nuclear",
    color: "text-cyan-400",
    icon: "[*]",
  },
};

function TechNodeCard({
  node,
  status,
  effectiveCost,
  onPurchase,
}: {
  node: TechNode;
  status: NodeStatus;
  effectiveCost: number;
  onPurchase: (id: string) => void;
}) {
  const meta = CATEGORY_META[node.category];
  const statusClass =
    status === "purchased"
      ? "tech-node-purchased"
      : status === "available"
        ? "tech-node-available"
        : "tech-node-locked";

  return (
    <div
      className={`tech-node glass-card p-3 space-y-2 ${statusClass}`}
      onClick={() => status === "available" && onPurchase(node.id)}
      role={status === "available" ? "button" : undefined}
      tabIndex={status === "available" ? 0 : undefined}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-mono opacity-60">{meta.icon}</span>
          <h4 className="text-sm font-semibold leading-tight">{node.name}</h4>
        </div>
        {status === "purchased" && (
          <span className="text-xs px-1.5 py-0.5 rounded bg-green-500/20 text-green-400 font-medium shrink-0">
            BUILT
          </span>
        )}
      </div>

      <p className="text-xs text-gray-400 leading-relaxed">
        {node.description}
      </p>

      <div className="flex items-center gap-3 text-xs font-mono">
        {status !== "purchased" && (
          <span className="text-yellow-400">{formatBudget(effectiveCost)}</span>
        )}
        {node.capacityGain > 0 && (
          <span className="text-cyan-400">+{node.capacityGain.toLocaleString()} MW</span>
        )}
        <span
          className={node.envImpact >= 0 ? "text-emerald-400" : "text-red-400"}
        >
          {node.envImpact >= 0 ? "+" : ""}
          {node.envImpact} ENV
        </span>
        <span className="text-gray-600 ml-auto">{node.minYear}+</span>
      </div>
    </div>
  );
}

const TechNodeCardMemo = React.memo(TechNodeCard);

function CategoryColumn({ category }: { category: TechCategory }) {
  const year = useGameStore((s) => s.year);
  const purchasedIds = useGameStore((s) => s.purchasedTechIds);
  const categoryLocks = useGameStore((s) => s.categoryLocks);
  const costPenalties = useGameStore((s) => s.costPenalties);
  const lcoeTable = useGameStore((s) => s.lcoeTable);
  const cumulativeRD = useGameStore((s) => s.cumulativeRD);
  const purchaseTech = useGameStore((s) => s.purchaseTech);
  const phase = useGameStore((s) => s.phase);

  const meta = CATEGORY_META[category];
  const purchasedSet = useMemo(() => new Set(purchasedIds), [purchasedIds]);
  const lockedCats = useMemo(
    () => new Set(categoryLocks.map((l) => l.category)),
    [categoryLocks]
  );

  const nodes = TECH_TREE.filter((n) => n.category === category);
  const rdDiscount = computeRDDiscount(cumulativeRD);

  const handlePurchase = (id: string) => {
    if (phase === "purchasing") purchaseTech(id);
  };

  const availableCount = nodes.filter(
    (n) => getNodeStatus(n, purchasedSet, year, lockedCats) === "available"
  ).length;
  const purchasedCount = nodes.filter(
    (n) => getNodeStatus(n, purchasedSet, year, lockedCats) === "purchased"
  ).length;

  return (
    <div className="space-y-3 flex-1 min-w-[260px]">
      <h3 className={`text-sm font-bold uppercase tracking-wider ${meta.color} flex items-center gap-2`}>
        <span className="font-mono">{meta.icon}</span> {meta.label}
        <span className="text-[10px] font-normal text-gray-500 ml-auto">
          {purchasedCount}/{nodes.length} built
          {availableCount > 0 && ` | ${availableCount} ready`}
        </span>
        {lockedCats.has(category) && (
          <span className="text-red-400 text-xs normal-case">
            (LOCKED)
          </span>
        )}
      </h3>
      <div className="space-y-2">
        {nodes.map((node) => {
          const status = getNodeStatus(node, purchasedSet, year, lockedCats);
          const lcoe = getLCOEMultiplier(lcoeTable, year, category as CostCategory);
          let penaltyMul = 1;
          for (const p of costPenalties) {
            if (p.category === category) penaltyMul *= p.multiplier;
          }
          const cost = getEffectiveCost(node, lcoe * penaltyMul * (1 - rdDiscount));

          return (
            <TechNodeCardMemo
              key={node.id}
              node={node}
              status={status}
              effectiveCost={cost}
              onPurchase={handlePurchase}
            />
          );
        })}
      </div>
    </div>
  );
}

const CategoryColumnMemo = React.memo(CategoryColumn);

function TechTreeBudgetBar() {
  const budget = useGameStore((s) => s.budget);
  const spent = useGameStore((s) => s.turnSpentBudget);
  const remaining = Math.round((budget - spent) * 10) / 10;

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-gray-500">Treasury:</span>
      <span className="font-mono font-bold text-yellow-400">
        {formatBudget(remaining)}
      </span>
      <span className="text-gray-600 font-mono text-xs">
        / {formatBudget(budget)}
      </span>
      <div className="flex-1 h-1.5 rounded-full bg-white/10 min-w-[60px]">
        <div
          className="h-full rounded-full bg-yellow-500 transition-all duration-300"
          style={{ width: `${Math.max(0, (remaining / Math.max(budget, 0.1)) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export default function TechTreePanel() {
  const [open, setOpen] = useState(false);
  const purchasedIds = useGameStore((s) => s.purchasedTechIds);
  const totalNodes = TECH_TREE.length;

  return (
    <>
      {/* Toggle button - always visible */}
      <button
        onClick={() => setOpen(!open)}
        className="glass-card px-4 py-3 flex items-center justify-between w-full hover:bg-white/10 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-gray-500">{open ? "[-]" : "[+]"}</span>
          <span className="text-sm font-bold tracking-tight">Tech Tree</span>
        </div>
        <span className="text-xs font-mono text-gray-500">
          {purchasedIds.length}/{totalNodes} researched
        </span>
      </button>

      {/* Overlay panel */}
      {open && (
        <div className="fixed inset-0 z-40 flex flex-col">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          {/* Panel */}
          <div className="relative z-10 mt-16 mx-4 mb-4 flex-1 flex flex-col max-h-[calc(100vh-5rem)] animate-fade-in">
            <div className="glass-card border-white/15 bg-black/80 backdrop-blur-md p-4 flex-1 overflow-hidden flex flex-col">
              {/* Header with budget */}
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold tracking-tight">Tech Tree</h2>
                <button
                  onClick={() => setOpen(false)}
                  className="text-gray-500 hover:text-white text-sm font-mono px-2 py-1 rounded hover:bg-white/10 transition-colors"
                >
                  [x] close
                </button>
              </div>
              {/* Budget bar - sticky at top of overlay */}
              <div className="pb-3 mb-3 border-b border-white/10">
                <TechTreeBudgetBar />
              </div>
              <div className="flex gap-4 overflow-x-auto overflow-y-auto flex-1 pb-2">
                <CategoryColumnMemo category="fossil" />
                <CategoryColumnMemo category="renewable" />
                <CategoryColumnMemo category="nuclear" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
