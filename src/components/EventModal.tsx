"use client";

import React, { useState, useCallback, useMemo } from "react";
import { useGameStore } from "@/store/gameStore";
import { formatBudget } from "@/lib/gameEngine";
import type { EventEffects, EventChoice, GameEvent } from "@/lib/eventEngine";

export default function EventModal() {
  const pendingEvents = useGameStore((s) => s.pendingEvents);
  const acknowledgeEvents = useGameStore((s) => s.acknowledgeEvents);
  const phase = useGameStore((s) => s.phase);

  const [selections, setSelections] = useState<Record<string, string>>({});

  const handleSelectChoice = useCallback(
    (eventId: string, choiceId: string) => {
      setSelections((prev) => ({ ...prev, [eventId]: choiceId }));
    },
    []
  );

  const choiceEventsResolved = useMemo(() => {
    return pendingEvents.every(
      (e) => !e.choices || selections[e.id] !== undefined
    );
  }, [pendingEvents, selections]);

  const handleAcknowledge = useCallback(() => {
    acknowledgeEvents(selections);
    setSelections({});
  }, [acknowledgeEvents, selections]);

  if (phase !== "events" || pendingEvents.length === 0) return null;

  const hasChoiceEvents = pendingEvents.some((e) => e.choices);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg mx-4 space-y-4 max-h-[85vh] overflow-y-auto pr-1">
        {pendingEvents.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            selectedChoiceId={selections[event.id]}
            onSelectChoice={handleSelectChoice}
          />
        ))}

        <button
          onClick={handleAcknowledge}
          disabled={!choiceEventsResolved}
          className={`w-full py-3 rounded-lg border font-semibold transition-colors ${
            choiceEventsResolved
              ? "bg-yellow-500/20 border-yellow-500/40 text-yellow-300 hover:bg-yellow-500/30"
              : "bg-gray-700/30 border-gray-600/30 text-gray-500 cursor-not-allowed"
          }`}
        >
          {choiceEventsResolved
            ? `Acknowledge (${pendingEvents.length} event${pendingEvents.length !== 1 ? "s" : ""})`
            : `Make your choices first${hasChoiceEvents ? "" : ""}`}
        </button>
      </div>
    </div>
  );
}

function EventCard({
  event,
  selectedChoiceId,
  onSelectChoice,
}: {
  event: GameEvent;
  selectedChoiceId?: string;
  onSelectChoice: (eventId: string, choiceId: string) => void;
}) {
  const isChoiceEvent = !!event.choices;
  const selectedChoice = event.choices?.find((c) => c.id === selectedChoiceId);

  return (
    <div
      className={`glass-card p-6 space-y-3 animate-slide-up ${
        isChoiceEvent
          ? "border-purple-500/40"
          : "border-yellow-500/40"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`text-lg font-mono ${
            isChoiceEvent ? "text-purple-400" : "text-yellow-400"
          }`}
        >
          {isChoiceEvent ? "[?]" : "[!]"}
        </span>
        <div>
          <h3
            className={`text-lg font-bold ${
              isChoiceEvent ? "text-purple-300" : "text-yellow-300"
            }`}
          >
            {event.name}
          </h3>
          {event.year && (
            <span className="text-xs text-gray-500 font-mono">
              {event.year}
            </span>
          )}
        </div>
      </div>

      <p className="text-sm text-gray-300 leading-relaxed">
        {event.description}
      </p>

      {isChoiceEvent ? (
        <ChoiceSelector
          eventId={event.id}
          choices={event.choices!}
          selectedId={selectedChoiceId}
          onSelect={onSelectChoice}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <EffectBadges effects={event.effects} />
        </div>
      )}

      {selectedChoice && (
        <div className="pt-2 border-t border-gray-700/50">
          <div className="flex flex-wrap gap-2">
            <EffectBadges effects={selectedChoice.effects} />
          </div>
        </div>
      )}
    </div>
  );
}

function ChoiceSelector({
  eventId,
  choices,
  selectedId,
  onSelect,
}: {
  eventId: string;
  choices: EventChoice[];
  selectedId?: string;
  onSelect: (eventId: string, choiceId: string) => void;
}) {
  return (
    <div className="space-y-2">
      <span className="text-xs text-purple-400 font-mono uppercase tracking-wider">
        Choose your response:
      </span>
      {choices.map((choice) => {
        const isSelected = selectedId === choice.id;
        return (
          <button
            key={choice.id}
            onClick={() => onSelect(eventId, choice.id)}
            className={`w-full text-left px-4 py-3 rounded-lg border transition-all ${
              isSelected
                ? "bg-purple-500/20 border-purple-400/60 text-purple-200"
                : "bg-gray-800/40 border-gray-600/30 text-gray-400 hover:bg-gray-700/40 hover:border-gray-500/40 hover:text-gray-300"
            }`}
          >
            <span className="text-sm font-medium">{choice.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function EffectBadges({ effects }: { effects: EventEffects }) {
  const badges: React.ReactNode[] = [];

  if (effects.budgetDelta) {
    const positive = effects.budgetDelta > 0;
    badges.push(
      <Badge
        key="budget"
        color={positive ? "emerald" : "red"}
        text={`Budget ${positive ? "+" : ""}${formatBudget(effects.budgetDelta)}`}
      />
    );
  }
  if (effects.envScoreDelta) {
    const positive = effects.envScoreDelta > 0;
    badges.push(
      <Badge
        key="env"
        color={positive ? "emerald" : "red"}
        text={`ENV ${positive ? "+" : ""}${effects.envScoreDelta}`}
      />
    );
  }
  if (effects.publicOpinionDelta) {
    const positive = effects.publicOpinionDelta > 0;
    badges.push(
      <Badge
        key="po"
        color={positive ? "emerald" : "red"}
        text={`Opinion ${positive ? "+" : ""}${effects.publicOpinionDelta}`}
      />
    );
  }
  if (effects.demandMultiplier) {
    badges.push(
      <Badge
        key="demand"
        color="orange"
        text={`Demand x${effects.demandMultiplier}`}
      />
    );
  }
  if (effects.gridCapacityDelta) {
    const positive = effects.gridCapacityDelta > 0;
    badges.push(
      <Badge
        key="capacity"
        color={positive ? "emerald" : "red"}
        text={`Capacity ${positive ? "+" : ""}${effects.gridCapacityDelta.toLocaleString()} MW`}
      />
    );
  }
  if (effects.lockCategory) {
    badges.push(
      <Badge
        key="lock"
        color="red"
        text={`${effects.lockCategory.category} locked ${effects.lockCategory.turns}t`}
      />
    );
  }
  if (effects.costPenalty) {
    const cheaper = effects.costPenalty.multiplier < 1;
    badges.push(
      <Badge
        key="cost"
        color={cheaper ? "emerald" : "amber"}
        text={`${effects.costPenalty.category} cost x${effects.costPenalty.multiplier} ${effects.costPenalty.turns}t`}
      />
    );
  }

  return <>{badges}</>;
}

function Badge({ color, text }: { color: string; text: string }) {
  const colorMap: Record<string, string> = {
    emerald: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    red: "bg-red-500/20 text-red-400 border-red-500/30",
    orange: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    amber: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  };

  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full border font-mono ${colorMap[color] || colorMap.amber}`}
    >
      {text}
    </span>
  );
}
