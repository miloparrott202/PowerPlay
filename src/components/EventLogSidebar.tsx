"use client";

import React, { useState } from "react";
import { useGameStore } from "@/store/gameStore";

export default function EventLogSidebar() {
  const eventLog = useGameStore((s) => s.eventLog);
  const [expanded, setExpanded] = useState(false);

  if (eventLog.length === 0) return null;

  const recent = expanded ? eventLog : eventLog.slice(-5);

  return (
    <div className="glass-card p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-400">Event History</h3>
        {eventLog.length > 5 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-blue-400 hover:underline"
          >
            {expanded ? "Show Less" : `Show All (${eventLog.length})`}
          </button>
        )}
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        {recent.map((event, i) => (
          <div key={i} className="flex items-start gap-2 text-xs">
            <span className="text-gray-600 font-mono shrink-0 w-10">
              {event.year ?? "—"}
            </span>
            <span className="text-gray-400">{event.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
