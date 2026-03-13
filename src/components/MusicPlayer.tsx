"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useGameStore } from "@/store/gameStore";
import { getMusicEngine } from "@/lib/musicEngine";

export default function MusicPlayer() {
  const year = useGameStore((s) => s.year);
  const phase = useGameStore((s) => s.phase);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.4);
  const [showControls, setShowControls] = useState(false);
  const engineRef = useRef(getMusicEngine());

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
    } else {
      engine.init();
      engine.volume = volume;
      engine.play(year);
      setIsPlaying(true);
    }
  }, [isPlaying, volume, year]);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = parseFloat(e.target.value);
      setVolume(v);
      engineRef.current.volume = v;
    },
    []
  );

  // Transition music when decade changes
  useEffect(() => {
    if (!isPlaying) return;
    engineRef.current.transition(year);
  }, [year, isPlaying]);

  // Stop music when game is over or pregame
  useEffect(() => {
    if (phase === "pregame" || phase === "gameover") {
      engineRef.current.stop();
      setIsPlaying(false);
    }
  }, [phase]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      engineRef.current.stop();
    };
  }, []);

  if (phase === "pregame") return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex items-end gap-2">
      <button
        onClick={togglePlay}
        className="w-10 h-10 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs font-mono flex items-center justify-center hover:bg-gray-700 transition-colors"
        title={isPlaying ? "Mute music" : "Play music"}
      >
        {isPlaying ? "||" : "|>"}
      </button>

      <button
        onClick={() => setShowControls(!showControls)}
        className="w-8 h-8 rounded-full bg-gray-800/60 border border-gray-700/40 text-gray-500 text-[10px] font-mono flex items-center justify-center hover:bg-gray-700/60 transition-colors"
        title="Volume controls"
      >
        {showControls ? "x" : "~"}
      </button>

      {showControls && (
        <div className="glass-card p-3 mb-1 animate-slide-up flex items-center gap-3">
          <span className="text-[10px] text-gray-500 font-mono w-4">--</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={handleVolumeChange}
            className="w-24 h-1 accent-cyan-400 cursor-pointer"
          />
          <span className="text-[10px] text-gray-500 font-mono w-4">++</span>
          <span className="text-[10px] text-gray-600 font-mono">
            {Math.round(volume * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}
