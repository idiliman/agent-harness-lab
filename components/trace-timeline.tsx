"use client";

import { useEffect, useState, useTransition } from "react";

type TraceEvent = {
  id: string;
  type: string;
  timestamp: string;
  payload: Record<string, unknown>;
};

type TraceTimelineProps = {
  conversationId: string | null;
  agentLabels: Record<string, string>;
  refreshKey?: number;
};

function formatEventDetail(event: TraceEvent, agentLabels: Record<string, string>) {
  const payload = event.payload;

  switch (event.type) {
    case "llm_call":
      return `${agentLabels[String(payload.agentId)] ?? payload.agentId} · ${String(payload.model ?? "model")}`;
    case "tool_call":
      return `${String(payload.toolName)} on ${agentLabels[String(payload.agentId)] ?? payload.agentId}`;
    case "handoff":
      return `${agentLabels[String(payload.fromAgentId)] ?? payload.fromAgentId} → ${agentLabels[String(payload.toAgentId)] ?? payload.toAgentId}`;
    case "guardrail_hit":
      return `${String(payload.phase)} · ${String(payload.message ?? payload.ruleId)}`;
    case "retry":
      return `${String(payload.operation)} attempt ${String(payload.attempt)}`;
    case "limit_hit":
      return String(payload.kind ?? "limit");
    default:
      return JSON.stringify(payload).slice(0, 80);
  }
}

export function TraceTimeline({
  conversationId,
  agentLabels,
  refreshKey = 0,
}: TraceTimelineProps) {
  const [events, setEvents] = useState<TraceEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!conversationId) {
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/conversations/${conversationId}/trace`);
        if (!response.ok) {
          throw new Error("Failed to load Trace");
        }

        const data = (await response.json()) as { events: TraceEvent[] };
        setEvents(data.events);
        setError(null);
      } catch {
        setEvents([]);
        setError("Could not load Trace timeline");
      }
    });
  }, [conversationId, refreshKey]);

  return (
    <section className="flex h-48 flex-col border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-2 dark:border-zinc-800">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
          Trace timeline
        </p>
        {isPending ? (
          <span className="text-xs text-zinc-500">Loading...</span>
        ) : null}
      </div>

      {error ? (
        <p className="px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <div className="flex-1 overflow-y-auto px-4 py-2">
        {!conversationId ? (
          <p className="text-sm text-zinc-500">Select a Conversation to inspect its Trace.</p>
        ) : events.length === 0 && !isPending ? (
          <p className="text-sm text-zinc-500">No Trace events yet.</p>
        ) : (
          <ol className="space-y-2">
            {events.map((event) => (
              <li
                key={event.id}
                className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {event.type}
                  </span>
                  <time className="text-xs text-zinc-500">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </time>
                </div>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">
                  {formatEventDetail(event, agentLabels)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
