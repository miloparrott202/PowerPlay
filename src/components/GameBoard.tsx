"use client";

import React, { useEffect } from "react";
import { useGameStore } from "@/store/gameStore";
import MetricsPanel from "./MetricsPanel";
import TechTreePanel from "./TechTreePanel";
import PurchasePanel from "./PurchasePanel";
import TurnSummary from "./TurnSummary";
import EventModal from "./EventModal";
import EventLogSidebar from "./EventLogSidebar";
import GameOverScreen from "./GameOverScreen";
import DebugPanel from "./DebugPanel";
import StartScreen from "./StartScreen";
import DecadeBackground from "./DecadeBackground";
import MusicPlayer from "./MusicPlayer";
import WarningsOverlay from "./WarningsOverlay";
import SaveLoadPanel from "./SaveLoadPanel";
import FeedbackButton from "./FeedbackButton";

export default function GameBoard() {
  const year = useGameStore((s) => s.year);
  const phase = useGameStore((s) => s.phase);
  const dataLoaded = useGameStore((s) => s.dataLoaded);
  const initializeData = useGameStore((s) => s.initializeData);

  useEffect(() => {
    if (dataLoaded) return;

    async function loadData() {
      const [inflationRes, lcoeRes] = await Promise.all([
        fetch("/data/inflation_rates.csv"),
        fetch("/data/lcoe_modifiers.csv"),
      ]);
      const inflationCSV = await inflationRes.text();
      const lcoeCSV = await lcoeRes.text();
      initializeData(inflationCSV, lcoeCSV);
    }

    loadData();
  }, [dataLoaded, initializeData]);

  if (phase === "pregame") {
    return (
      <DecadeBackground>
        <StartScreen />
        <FeedbackButton />
        <SaveLoadPanel />
        <DebugPanel />
      </DecadeBackground>
    );
  }

  return (
    <DecadeBackground>
      {/* Compact header */}
      <header className="sticky top-0 z-30 bg-black/40 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
          <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            PowerPlay
          </h1>
          <div className="flex items-center gap-4 text-sm text-gray-400 font-mono">
            <span>{year}</span>
            <span className="text-gray-600">|</span>
            <span className="capitalize">{phase}</span>
          </div>
        </div>
      </header>

      {/* Sidebar layout - left panel only, right side shows background */}
      <div className="flex min-h-[calc(100vh-3rem)]">
        <aside className="w-[340px] shrink-0 p-3 space-y-3 overflow-y-auto max-h-[calc(100vh-3rem)] scrollbar-thin">
          <MetricsPanel />
          <TechTreePanel />
          <PurchasePanel />
          <TurnSummary />
          <EventLogSidebar />
        </aside>

        {/* Empty area lets the background show through */}
        <div className="flex-1" />
      </div>

      {/* Overlays */}
      <EventModal />
      <GameOverScreen />
      <WarningsOverlay />
      <MusicPlayer />
      <FeedbackButton />
      <SaveLoadPanel />
      <DebugPanel />
    </DecadeBackground>
  );
}
