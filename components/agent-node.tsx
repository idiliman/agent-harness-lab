"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { AgentNodeData } from "@/lib/graph/types";

export function AgentNode({ data, selected }: NodeProps) {
  const agentData = data as AgentNodeData;

  return (
    <div
      className={`min-w-40 rounded-lg border bg-white px-4 py-3 shadow-sm dark:bg-zinc-900 ${
        agentData.isEntryAgent
          ? "border-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-900"
          : selected
            ? "border-zinc-900 dark:border-zinc-100"
            : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-zinc-500" />
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        Agent
      </p>
      <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {agentData.label}
      </p>
      {agentData.isEntryAgent ? (
        <p className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          Entry Agent
        </p>
      ) : null}
      <Handle type="source" position={Position.Right} className="!bg-zinc-500" />
    </div>
  );
}
