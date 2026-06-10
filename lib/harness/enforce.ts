import { randomUUID } from "node:crypto";
import type { ConversationRepository } from "@/lib/conversations/repository";
import type { ChatMessage } from "@/lib/conversations/types";
import type { ConversationCounters, HarnessLimits, LimitHit } from "@/lib/harness/types";
import type { TraceRepository } from "@/lib/trace/repository";
import { formatLimitHitMessage } from "./limits";

export async function terminateOnLimitHit(input: {
  conversationId: string;
  hit: LimitHit;
  transcript: ChatMessage[];
  conversations: ConversationRepository;
  trace: TraceRepository;
  activeAgentId: string;
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string }> {
  await input.trace.append(input.conversationId, {
    type: "limit_hit",
    payload: {
      kind: input.hit.kind,
      ...input.hit.payload,
    },
  });

  const assistantEntry: ChatMessage = {
    id: randomUUID(),
    role: "assistant",
    content: formatLimitHitMessage(input.hit),
    createdAt: new Date().toISOString(),
  };

  await input.conversations.saveMessages(input.conversationId, [
    ...input.transcript,
    assistantEntry,
  ]);
  await input.conversations.update(input.conversationId, {
    currentAgentId: input.activeAgentId,
    status: "completed",
  });

  return {
    assistantMessage: assistantEntry,
    activeAgentId: input.activeAgentId,
  };
}

export function incrementTokens(
  counters: ConversationCounters,
  tokens: number,
): ConversationCounters {
  return {
    ...counters,
    tokensUsed: counters.tokensUsed + tokens,
  };
}

export function incrementHandoffCount(
  counters: ConversationCounters,
): ConversationCounters {
  return {
    ...counters,
    handoffCount: counters.handoffCount + 1,
  };
}

export type { HarnessLimits };
