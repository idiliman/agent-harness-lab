"use client";

import type { ContextFilter, ContextFilterMode } from "@/lib/harness/context-filter";
import { DEFAULT_CONTEXT_FILTER } from "@/lib/harness/context-filter";
import type { HandoffGraphEdge } from "@/lib/graph/types";

type EdgeContextFilterPanelProps = {
  edge: HandoffGraphEdge;
  sourceLabel: string;
  targetLabel: string;
  onChange: (edge: HandoffGraphEdge) => void;
  onClose: () => void;
};

const MODES: Array<{ value: ContextFilterMode; label: string }> = [
  { value: "full_history", label: "Full history" },
  { value: "trim", label: "Trim (keep last N)" },
  { value: "cap", label: "Cap (max N messages)" },
  { value: "briefing", label: "Structured briefing" },
];

export function EdgeContextFilterPanel({
  edge,
  sourceLabel,
  targetLabel,
  onChange,
  onClose,
}: EdgeContextFilterPanelProps) {
  const filter = edge.contextFilter ?? DEFAULT_CONTEXT_FILTER;

  function updateFilter(patch: Partial<ContextFilter>) {
    onChange({
      ...edge,
      contextFilter: { ...filter, ...patch },
    });
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
            Context Filter
          </p>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {sourceLabel} → {targetLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
        >
          Close
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Filter mode
          <select
            value={filter.mode}
            onChange={(event) =>
              updateFilter({ mode: event.target.value as ContextFilterMode })
            }
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            {MODES.map((mode) => (
              <option key={mode.value} value={mode.value}>
                {mode.label}
              </option>
            ))}
          </select>
        </label>

        {filter.mode === "trim" ? (
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Keep last messages
            <input
              type="number"
              min={1}
              value={filter.keepLastMessages ?? 5}
              onChange={(event) =>
                updateFilter({ keepLastMessages: Number(event.target.value) })
              }
              className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
        ) : null}

        {filter.mode === "cap" ? (
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Max messages
            <input
              type="number"
              min={1}
              value={filter.maxMessages ?? 10}
              onChange={(event) =>
                updateFilter({ maxMessages: Number(event.target.value) })
              }
              className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
        ) : null}

        {filter.mode === "briefing" ? (
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Briefing template
            <textarea
              value={filter.briefingTemplate ?? "Handoff briefing: {reason}"}
              onChange={(event) =>
                updateFilter({ briefingTemplate: event.target.value })
              }
              rows={4}
              className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
          </label>
        ) : null}
      </div>
    </aside>
  );
}
