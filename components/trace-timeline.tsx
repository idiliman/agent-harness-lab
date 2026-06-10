"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import type { CanvasStreamMetadata } from "@/lib/canvas/observability";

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
  onReplayStep?: (metadata: CanvasStreamMetadata) => void;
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
  onReplayStep,
}: TraceTimelineProps) {
  const [events, setEvents] = useState<TraceEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [replayIndex, setReplayIndex] = useState(-1);

  const replaySteps = useMemo(
    () =>
      events.filter(
        (event) => event.type === "handoff" || event.type === "llm_call",
      ),
    [events],
  );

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
        setReplayIndex(-1);
        setError(null);
      } catch {
        setEvents([]);
        setError("Could not load Trace timeline");
      }
    });
  }, [conversationId, refreshKey]);

  function emitReplayStep(index: number) {
    const step = replaySteps[index];
    if (!step || !onReplayStep) {
      return;
    }

    if (step.type === "handoff") {
      onReplayStep({
        type: "handoff",
        handoff: {
          fromAgentId: String(step.payload.fromAgentId),
          toAgentId: String(step.payload.toAgentId),
        },
      });
      return;
    }

    onReplayStep({
      type: "active_agent",
      activeAgentId: String(step.payload.agentId),
    });
  }

  function handleReplayPrev() {
    const nextIndex = Math.max(0, replayIndex <= 0 ? 0 : replayIndex - 1);
    setReplayIndex(nextIndex);
    emitReplayStep(nextIndex);
  }

  function handleReplayNext() {
    if (replaySteps.length === 0) {
      return;
    }

    const nextIndex =
      replayIndex < 0 ? 0 : Math.min(replaySteps.length - 1, replayIndex + 1);
    setReplayIndex(nextIndex);
    emitReplayStep(nextIndex);
  }

  return (
    <section className="flex h-48 flex-col border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-2 dark:border-zinc-800">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
          Trace timeline
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReplayPrev}
            disabled={replaySteps.length === 0}
            className="rounded border border-zinc-300 px-2 py-0.5 text-xs dark:border-zinc-700"
          >
            Replay prev
          </button>
          <button
            type="button"
            onClick={handleReplayNext}
            disabled={replaySteps.length === 0}
            className="rounded border border-zinc-300 px-2 py-0.5 text-xs dark:border-zinc-700"
          >
            Replay next
          </button>
          {isPending ? (
            <span className="text-xs text-zinc-500">Loading...</span>
          ) : null}
        </div>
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
                className={`rounded-lg border px-3 py-2 text-sm ${
                  replayIndex >= 0 && replaySteps[replayIndex]?.id === event.id
                    ? "border-sky-500 bg-sky-50 dark:border-sky-700 dark:bg-sky-950/40"
                    : "border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-950"
                }`}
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
