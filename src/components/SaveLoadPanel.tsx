"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useGameStore } from "@/store/gameStore";
import {
  getSavesIndex,
  deleteSave,
  type SaveMeta,
} from "@/lib/saveManager";

function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SaveLoadPanel() {
  const phase = useGameStore((s) => s.phase);
  const year = useGameStore((s) => s.year);
  const saveGameAction = useGameStore((s) => s.saveGame);
  const loadGameAction = useGameStore((s) => s.loadGame);
  const dataLoaded = useGameStore((s) => s.dataLoaded);

  const [open, setOpen] = useState(false);
  const [saves, setSaves] = useState<SaveMeta[]>([]);
  const [saveName, setSaveName] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const refreshSaves = useCallback(() => {
    setSaves(getSavesIndex());
  }, []);

  useEffect(() => {
    if (open) refreshSaves();
  }, [open, refreshSaves]);

  if (phase === "pregame" && !dataLoaded) return null;

  const handleSave = () => {
    const name = saveName.trim() || `Year ${year} Save`;
    const slot = `save_${Date.now()}`;
    saveGameAction(slot, name);
    setSaveName("");
    setFeedback(`Saved: "${name}"`);
    refreshSaves();
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleLoad = (slot: string) => {
    const success = loadGameAction(slot);
    if (success) {
      setFeedback("Game loaded successfully.");
      setOpen(false);
    } else {
      setFeedback("Failed to load save.");
    }
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleDelete = (slot: string) => {
    deleteSave(slot);
    refreshSaves();
    setFeedback("Save deleted.");
    setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <>
      {/* Toggle button — bottom-right, left of debug button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-16 z-40 w-10 h-10 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs font-mono flex items-center justify-center hover:bg-gray-700 transition-colors"
        title="Save / Load Game"
      >
        {open ? "x" : "S/L"}
      </button>

      {/* Panel — opens upward from bottom-right */}
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-end">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />

          <div className="relative z-10 w-80 mb-16 mr-4 glass-card bg-black/80 backdrop-blur-md border-white/15 p-4 space-y-4 animate-fade-in max-h-[70vh] overflow-y-auto">
            <h3 className="text-sm font-bold tracking-tight">Save / Load Game</h3>

            {/* Save section */}
            {phase !== "pregame" && (
              <div className="space-y-2">
                <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-widest">
                  Save Current Game
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={`Year ${year} Save`}
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSave()}
                    className="flex-1 px-2 py-1.5 rounded bg-white/5 border border-white/10 text-xs font-mono text-white placeholder:text-gray-700 focus:outline-none focus:ring-1 focus:ring-white/20"
                  />
                  <button
                    onClick={handleSave}
                    className="px-3 py-1.5 rounded text-xs font-medium bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            {/* Feedback */}
            {feedback && (
              <div className="text-xs text-emerald-400 font-mono animate-fade-in">
                {feedback}
              </div>
            )}

            {/* Load section */}
            <div className="space-y-2">
              <div className="text-[10px] font-semibold text-gray-600 uppercase tracking-widest">
                Saved Games ({saves.length})
              </div>

              {saves.length === 0 && (
                <p className="text-xs text-gray-600 italic">No saves yet.</p>
              )}

              <div className="space-y-1.5">
                {saves.map((s) => (
                  <div
                    key={s.slot}
                    className="glass-card p-2.5 space-y-1.5 border-white/5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-medium text-gray-300">
                          {s.name}
                        </div>
                        <div className="text-[10px] font-mono text-gray-600">
                          Year {s.year} / Turn {s.turn} -- {formatTimestamp(s.timestamp)}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleLoad(s.slot)}
                        className="flex-1 px-2 py-1 rounded text-[10px] font-medium bg-blue-500/20 border border-blue-500/30 text-blue-400 hover:bg-blue-500/30 transition-colors"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDelete(s.slot)}
                        className="px-2 py-1 rounded text-[10px] font-medium bg-red-500/10 border border-red-500/20 text-red-400/70 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
