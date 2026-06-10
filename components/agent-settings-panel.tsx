"use client";

import { GATEWAY_MODELS, type AgentGraphNode } from "@/lib/graph/types";

type AgentSettingsPanelProps = {
  node: AgentGraphNode;
  onChange: (node: AgentGraphNode) => void;
  onSetEntryAgent: () => void;
  onClose: () => void;
};

export function AgentSettingsPanel({
  node,
  onChange,
  onSetEntryAgent,
  onClose,
}: AgentSettingsPanelProps) {
  function updateData(patch: Partial<AgentGraphNode["data"]>) {
    onChange({
      ...node,
      data: { ...node.data, ...patch },
    });
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
            Agent settings
          </p>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {node.data.label}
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
          Label
          <input
            value={node.data.label}
            onChange={(event) => updateData({ label: event.target.value })}
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          System prompt
          <textarea
            value={node.data.prompt}
            onChange={(event) => updateData({ prompt: event.target.value })}
            rows={6}
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Model
          <select
            value={node.data.model}
            onChange={(event) => updateData({ model: event.target.value })}
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            {GATEWAY_MODELS.map((model) => (
              <option key={model} value={model}>
                {model}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Tool Catalog
          </legend>
          {(
            [
              ["webSearch", "Web search"],
              ["httpFetch", "HTTP fetch"],
              ["calculator", "Calculator"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm text-zinc-600">
              <input
                type="checkbox"
                checked={node.data.tools[key]}
                onChange={(event) =>
                  updateData({
                    tools: { ...node.data.tools, [key]: event.target.checked },
                  })
                }
              />
              {label}
            </label>
          ))}
        </fieldset>

        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Step Limit
          <input
            type="number"
            min={1}
            max={50}
            value={node.data.stepLimit}
            onChange={(event) =>
              updateData({ stepLimit: Number(event.target.value) || 1 })
            }
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        <button
          type="button"
          onClick={onSetEntryAgent}
          disabled={node.data.isEntryAgent}
          className="w-full rounded-lg border border-emerald-600 px-3 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
        >
          {node.data.isEntryAgent ? "Current Entry Agent" : "Set as Entry Agent"}
        </button>
      </div>
    </aside>
  );
}
