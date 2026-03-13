"use client";

import React from "react";
import { useGameStore, type GameOverReason } from "@/store/gameStore";
import { getGridDiversityFactor } from "@/lib/techTree";

const GAME_OVER_MESSAGES: Record<
  Exclude<GameOverReason, null>,
  { title: string; subtitle: string; description: string; color: string }
> = {
  year2050: {
    title: "Year 2050 Reached",
    subtitle: "The simulation has ended.",
    description:
      "You guided the nation through 100 years of energy policy. History will be the judge—but we can offer a preliminary grade.",
    color: "text-cyan-400",
  },
  env_collapse: {
    title: "Ecological Collapse",
    subtitle: "The planet has had enough of your management style.",
    description:
      "The rivers caught fire (again), the last honeybee sent a resignation letter, and a delegation of particularly angry trees has surrounded the capitol. The EPA, the UN, and several species of disgruntled waterfowl have collectively decided that your tenure is over. Your legacy will be studied extensively—in environmental disaster courses.",
    color: "text-red-400",
  },
  public_revolt: {
    title: "Removed From Office",
    subtitle: "This was, in fact, not a dictatorship.",
    description:
      "The citizens have spoken—loudly, and with an impressive variety of homemade signs. Purchases of tar and feathers reached an all-time high last quarter, and a convoy of pitchfork-wielding constituents has arrived at your office with a petition (and a catapult). Congress voted unanimously to replace you with a golden retriever, who polls 40 points higher. Your belongings have been placed on the curb.",
    color: "text-amber-400",
  },
};

export default function GameOverScreen() {
  const phase = useGameStore((s) => s.phase);
  const gameOverReason = useGameStore((s) => s.gameOverReason);
  const envScore = useGameStore((s) => s.envScore);
  const publicOpinion = useGameStore((s) => s.publicOpinion);
  const gridCapacity = useGameStore((s) => s.gridCapacity);
  const gridDemand = useGameStore((s) => s.gridDemand);
  const purchasedTechIds = useGameStore((s) => s.purchasedTechIds);
  const year = useGameStore((s) => s.year);
  const startGame = useGameStore((s) => s.startGame);

  if (phase !== "gameover") return null;

  const reason = gameOverReason ?? "year2050";
  const msg = GAME_OVER_MESSAGES[reason];

  const diversityFactor = getGridDiversityFactor(purchasedTechIds);
  const effectiveCapacity = Math.round(gridCapacity * diversityFactor);
  const surplus = effectiveCapacity - gridDemand;
  const techCount = purchasedTechIds.length;

  const earlyEndPenalty = reason !== "year2050" ? -100 : 0;
  const diversityBonus = diversityFactor >= 1.0 ? 25 : diversityFactor >= 0.9 ? 10 : 0;

  const finalScore = Math.max(
    0,
    Math.round(
      envScore * 2 +
        publicOpinion * 1.5 +
        Math.min(100, (effectiveCapacity / Math.max(gridDemand, 1)) * 60) +
        techCount * 5 +
        diversityBonus +
        earlyEndPenalty
    )
  );

  const grade =
    finalScore >= 400
      ? "S"
      : finalScore >= 300
        ? "A"
        : finalScore >= 200
          ? "B"
          : finalScore >= 100
            ? "C"
            : "D";

  const gradeColor: Record<string, string> = {
    S: "text-yellow-400",
    A: "text-emerald-400",
    B: "text-blue-400",
    C: "text-orange-400",
    D: "text-red-400",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md overflow-y-auto py-8">
      <div className="glass-card max-w-md w-full mx-4 p-8 space-y-6 text-center animate-fade-in">
        <h1 className={`text-3xl font-bold tracking-tight ${msg.color}`}>
          {msg.title}
        </h1>
        <p className="text-gray-400 text-sm font-medium">{msg.subtitle}</p>

        {reason !== "year2050" && (
          <p className="text-xs text-gray-500 leading-relaxed italic">
            {msg.description}
          </p>
        )}

        {reason !== "year2050" && (
          <div className="text-xs text-gray-600 font-mono">
            Failed in year {year} (turn {year - 1949}/100)
          </div>
        )}

        <div className={`text-7xl font-black ${gradeColor[grade]}`}>
          {grade}
        </div>
        <div className="text-sm text-gray-500 font-mono">
          Score: {finalScore}
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <StatBox label="ENV Score" value={envScore} color="text-teal-400" />
          <StatBox label="Opinion" value={publicOpinion} color="text-purple-400" />
          <StatBox
            label="Grid Surplus"
            value={`${surplus >= 0 ? "+" : ""}${(surplus / 1000).toFixed(1)} GW`}
            color={surplus >= 0 ? "text-emerald-400" : "text-red-400"}
          />
          <StatBox label="Tech Built" value={techCount} color="text-cyan-400" />
        </div>

        {reason === "year2050" && (
          <p className="text-xs text-gray-500 leading-relaxed">
            {msg.description}
          </p>
        )}

        <button
          onClick={startGame}
          className="w-full py-3 rounded-lg bg-white/10 border border-white/20 text-white font-semibold hover:bg-white/20 transition-colors"
        >
          Play Again
        </button>
      </div>
    </div>
  );
}

function StatBox({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="glass-card p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`text-xl font-bold font-mono ${color}`}>{value}</div>
    </div>
  );
}
