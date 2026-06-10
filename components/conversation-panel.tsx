"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useMemo, useState, useTransition } from "react";
import { TraceTimeline } from "@/components/trace-timeline";
import type { CanvasStreamMetadata } from "@/lib/canvas/observability";
import { aggregateTokenCounts } from "@/lib/canvas/observability";

type ConversationSummary = {
  id: string;
  currentAgentId: string | null;
  createdAt: string;
};

type ConversationPanelProps = {
  sessionId: string;
  agentLabels: Record<string, string>;
  onCanvasMetadata?: (metadata: CanvasStreamMetadata) => void;
  onTraceLoaded?: (events: Array<{ type: string; payload: Record<string, unknown> }>) => void;
  onReplayStep?: (metadata: CanvasStreamMetadata) => void;
};

async function fetchConversations(
  sessionId: string,
): Promise<ConversationSummary[]> {
  const response = await fetch(`/api/sessions/${sessionId}/conversations`);
  if (!response.ok) {
    throw new Error("Failed to load Conversations");
  }

  const data = (await response.json()) as {
    conversations: ConversationSummary[];
  };
  return data.conversations;
}

export function ConversationPanel({
  sessionId,
  agentLabels,
  onCanvasMetadata,
  onTraceLoaded,
  onReplayStep,
}: ConversationPanelProps) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const transport = useMemo(
    () =>
      activeConversationId
        ? new DefaultChatTransport({
            api: `/api/conversations/${activeConversationId}/chat`,
          })
        : undefined,
    [activeConversationId],
  );

  const { messages, sendMessage, status } = useChat({
    id: activeConversationId ?? "inactive",
    transport,
    onData: (part) => {
      if (part.type === "data-canvas") {
        onCanvasMetadata?.(part.data as CanvasStreamMetadata);
      }
    },
    onFinish: async () => {
      if (!activeConversationId) {
        return;
      }

      const response = await fetch(`/api/conversations/${activeConversationId}/trace`);
      if (!response.ok) {
        return;
      }

      const data = (await response.json()) as {
        events: Array<{ type: string; payload: Record<string, unknown> }>;
      };
      onTraceLoaded?.(data.events);
      onCanvasMetadata?.({
        type: "run_complete",
        tokenCounts: aggregateTokenCounts(data.events),
        activeAgentId: activeConversation?.currentAgentId ?? undefined,
      });
    },
  });

  const activeConversation = conversations.find(
    (conversation) => conversation.id === activeConversationId,
  );
  const activeAgentLabel = activeConversation?.currentAgentId
    ? agentLabels[activeConversation.currentAgentId] ?? "Agent"
    : "No baton holder";

  useEffect(() => {
    startTransition(async () => {
      try {
        const nextConversations = await fetchConversations(sessionId);
        setConversations(nextConversations);
        setActiveConversationId((current) => current ?? nextConversations[0]?.id ?? null);
        setError(null);
      } catch {
        setError("Could not load Conversations");
      }
    });
  }, [sessionId]);

  function handleCreateConversation() {
    startTransition(async () => {
      try {
        const response = await fetch(`/api/sessions/${sessionId}/conversations`, {
          method: "POST",
        });

        if (!response.ok) {
          const data = (await response.json()) as { error?: string };
          throw new Error(data.error ?? "Failed to create Conversation");
        }

        const data = (await response.json()) as {
          conversation: ConversationSummary;
        };
        setConversations((current) => [data.conversation, ...current]);
        setActiveConversationId(data.conversation.id);
        setError(null);
      } catch (createError) {
        setError(
          createError instanceof Error
            ? createError.message
            : "Could not create Conversation",
        );
      }
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const message = String(formData.get("message") ?? "").trim();
    if (!message || !activeConversationId) {
      return;
    }

    void sendMessage({ text: message });
    event.currentTarget.reset();
  }

  return (
    <section className="flex min-h-80 flex-col border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
            Conversation
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Baton holder: <span className="font-medium">{activeAgentLabel}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={activeConversationId ?? ""}
            onChange={(event) => setActiveConversationId(event.target.value)}
            className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="" disabled>
              Select Conversation
            </option>
            {conversations.map((conversation) => (
              <option key={conversation.id} value={conversation.id}>
                {new Date(conversation.createdAt).toLocaleString()}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleCreateConversation}
            disabled={isPending}
            className="rounded-lg border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            New
          </button>
        </div>
      </div>

      {error ? (
        <p className="px-4 py-2 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {!activeConversationId ? (
          <p className="text-sm text-zinc-500">
            Create a Conversation after setting an Entry Agent.
          </p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-3xl rounded-lg px-3 py-2 text-sm ${
                message.role === "user"
                  ? "ml-auto bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
              }`}
            >
              {message.parts
                .filter((part) => part.type === "text")
                .map((part) => part.text)
                .join("")}
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-zinc-200 p-4 dark:border-zinc-800">
        <input
          name="message"
          placeholder={
            activeConversationId
              ? "Send a message to the Entry Agent"
              : "Start a Conversation first"
          }
          disabled={!activeConversationId || status === "streaming"}
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        <button
          type="submit"
          disabled={!activeConversationId || status === "streaming"}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
        >
          Send
        </button>
      </form>

      <TraceTimeline
        conversationId={activeConversationId}
        agentLabels={agentLabels}
        refreshKey={messages.length}
        onReplayStep={onReplayStep}
      />
    </section>
  );
}
