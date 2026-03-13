"use client";

import React from "react";
import { useGameStore } from "@/store/gameStore";

export default function StartScreen() {
  const phase = useGameStore((s) => s.phase);
  const dataLoaded = useGameStore((s) => s.dataLoaded);
  const startGame = useGameStore((s) => s.startGame);

  if (phase !== "pregame") return null;

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-lg w-full text-center space-y-8 animate-fade-in">
        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-5xl font-black tracking-tight bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
            PowerPlay
          </h1>
          <p className="text-sm font-mono bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            Energy Policy Simulator / 1950--2050
          </p>
        </div>

        {/* Description */}
        <div className="glass-card p-6 text-left space-y-3 text-sm text-gray-400">
          <p>
            Guide your nation through <strong className="text-white">100 years</strong> of
            energy policy. Balance economic growth with environmental protection
            while keeping the lights on and the public on your side.
          </p>
          <ul className="space-y-1.5 list-none font-mono text-xs">
            <li className="flex items-center gap-3">
              <span className="text-yellow-400 w-6 text-right">[$]</span>
              <span className="font-sans text-sm">Manage billion-dollar budgets shaped by inflation</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-cyan-400 w-6 text-right">[=]</span>
              <span className="font-sans text-sm">Build grid capacity to meet rising demand</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-emerald-400 w-6 text-right">[~]</span>
              <span className="font-sans text-sm">Research clean energy to protect the environment</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-purple-400 w-6 text-right">[%]</span>
              <span className="font-sans text-sm">Navigate public opinion and NIMBY pushback</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-red-400 w-6 text-right">[!]</span>
              <span className="font-sans text-sm">React to historical crises and random events</span>
            </li>
          </ul>
        </div>

        {/* Start button */}
        <button
          onClick={startGame}
          disabled={!dataLoaded}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 text-white font-bold text-lg hover:from-cyan-500/30 hover:to-purple-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
        >
          {dataLoaded ? "Start Simulation" : "Loading data..."}
        </button>
      </div>
    </div>
  );
}
