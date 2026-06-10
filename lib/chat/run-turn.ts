import { randomUUID } from "node:crypto";
import type { ConversationRepository } from "@/lib/conversations/repository";
import type { ChatMessage } from "@/lib/conversations/types";
import { DEFAULT_HARNESS_LIMITS } from "@/lib/harness/defaults";
import {
  incrementTokens,
  terminateOnLimitHit,
  type HarnessLimits,
} from "@/lib/harness/enforce";
import {
  checkTokenBudget,
  checkWallClockTimeout,
} from "@/lib/harness/limits";
import type { AgentGraphNode } from "@/lib/graph/types";
import type { TraceRepository } from "@/lib/trace/repository";
import { blockOnInputGuardrail, blockOnOutputGuardrail } from "@/lib/guardrails/block";

export type ChatModelRunner = (input: {
  model: string;
  system: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}) => Promise<{ text: string; usage?: { totalTokens?: number } }>;

export class ChatTurnError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChatTurnError";
  }
}

export async function runChatTurn(input: {
  conversationId: string;
  userMessage: string;
  agent: AgentGraphNode;
  conversations: ConversationRepository;
  trace: TraceRepository;
  runModel: ChatModelRunner;
  limits?: HarnessLimits;
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string }> {
  const limits = input.limits ?? DEFAULT_HARNESS_LIMITS;
  const conversation = await input.conversations.getById(input.conversationId);
  if (!conversation) {
    throw new ChatTurnError("Conversation not found");
  }

  let counters = conversation.counters;
  const timeoutHit = checkWallClockTimeout(
    counters.runStartedAt,
    limits.wallClockTimeoutMs,
  );
  if (timeoutHit) {
    const existingMessages = await input.conversations.listMessages(
      input.conversationId,
    );
    const userEntry: ChatMessage = {
      id: randomUUID(),
      role: "user",
      content: input.userMessage,
      createdAt: new Date().toISOString(),
    };
    return terminateOnLimitHit({
      conversationId: input.conversationId,
      hit: timeoutHit,
      transcript: [...existingMessages, userEntry],
      conversations: input.conversations,
      trace: input.trace,
      activeAgentId: conversation.currentAgentId ?? input.agent.id,
    });
  }

  const activeAgentId = conversation.currentAgentId ?? input.agent.id;
  const existingMessages = await input.conversations.listMessages(
    input.conversationId,
  );

  const userEntry: ChatMessage = {
    id: randomUUID(),
    role: "user",
    content: input.userMessage,
    createdAt: new Date().toISOString(),
  };

  const modelMessages = [...existingMessages, userEntry].map((message) => ({
    role: message.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: message.content,
  }));

  const inputBlock = await blockOnInputGuardrail({
    conversationId: input.conversationId,
    userMessage: input.userMessage,
    agent: input.agent,
    transcript: [...existingMessages, userEntry],
    conversations: input.conversations,
    trace: input.trace,
  });
  if (inputBlock) {
    return inputBlock;
  }

  const result = await input.runModel({
    model: input.agent.data.model,
    system: input.agent.data.prompt,
    messages: modelMessages,
  });

  const tokensUsed = result.usage?.totalTokens ?? 0;
  counters = incrementTokens(counters, tokensUsed);
  await input.conversations.update(input.conversationId, { counters });

  const budgetHit = checkTokenBudget(counters.tokensUsed, limits.tokenBudget);
  if (budgetHit) {
    return terminateOnLimitHit({
      conversationId: input.conversationId,
      hit: budgetHit,
      transcript: [...existingMessages, userEntry],
      conversations: input.conversations,
      trace: input.trace,
      activeAgentId,
    });
  }

  const assistantEntry: ChatMessage = {
    id: randomUUID(),
    role: "assistant",
    content: result.text,
    createdAt: new Date().toISOString(),
  };

  const outputBlock = await blockOnOutputGuardrail({
    conversationId: input.conversationId,
    responseText: result.text,
    agent: input.agent,
    transcript: [...existingMessages, userEntry],
    conversations: input.conversations,
    trace: input.trace,
  });
  if (outputBlock) {
    return outputBlock;
  }

  await input.conversations.saveMessages(input.conversationId, [
    ...existingMessages,
    userEntry,
    assistantEntry,
  ]);

  await input.trace.append(input.conversationId, {
    type: "llm_call",
    payload: {
      agentId: activeAgentId,
      model: input.agent.data.model,
      inputTokens: tokensUsed,
      userMessage: input.userMessage,
      responsePreview: result.text.slice(0, 120),
    },
  });

  await input.conversations.update(input.conversationId, {
    currentAgentId: activeAgentId,
    status: "active",
  });

  return { assistantMessage: assistantEntry, activeAgentId };
}
