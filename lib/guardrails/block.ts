import { randomUUID } from "node:crypto";
import type { ConversationRepository } from "@/lib/conversations/repository";
import type { ChatMessage } from "@/lib/conversations/types";
import type { AgentGraphNode } from "@/lib/graph/types";
import type { TraceRepository } from "@/lib/trace/repository";
import {
  evaluateGuardrails,
  formatGuardrailBlockMessage,
} from "./evaluate";
import type { GuardrailMatch } from "./types";

export async function blockOnInputGuardrail(input: {
  conversationId: string;
  userMessage: string;
  agent: AgentGraphNode;
  transcript: ChatMessage[];
  conversations: ConversationRepository;
  trace: TraceRepository;
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string } | null> {
  const match = evaluateGuardrails(
    input.userMessage,
    input.agent.data.guardrails.input,
  );

  if (!match) {
    return null;
  }

  return blockWithGuardrailHit({
    ...input,
    match,
    phase: "input",
    content: input.userMessage,
  });
}

export async function blockOnOutputGuardrail(input: {
  conversationId: string;
  responseText: string;
  agent: AgentGraphNode;
  transcript: ChatMessage[];
  conversations: ConversationRepository;
  trace: TraceRepository;
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string } | null> {
  const match = evaluateGuardrails(
    input.responseText,
    input.agent.data.guardrails.output,
  );

  if (!match) {
    return null;
  }

  return blockWithGuardrailHit({
    conversationId: input.conversationId,
    agent: input.agent,
    transcript: input.transcript,
    conversations: input.conversations,
    trace: input.trace,
    match,
    phase: "output",
    content: input.responseText,
  });
}

async function blockWithGuardrailHit(input: {
  conversationId: string;
  agent: AgentGraphNode;
  transcript: ChatMessage[];
  conversations: ConversationRepository;
  trace: TraceRepository;
  match: GuardrailMatch;
  phase: "input" | "output";
  content: string;
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string }> {
  await input.trace.append(input.conversationId, {
    type: "guardrail_hit",
    payload: {
      agentId: input.agent.id,
      phase: input.phase,
      ruleId: input.match.ruleId,
      pattern: input.match.pattern,
      message: input.match.message,
      matchedText: input.match.matchedText,
      blockedContent: input.content.slice(0, 200),
    },
  });

  const assistantEntry: ChatMessage = {
    id: randomUUID(),
    role: "assistant",
    content: formatGuardrailBlockMessage(
      input.agent.data.guardrails.blockMessage,
      input.match,
    ),
    createdAt: new Date().toISOString(),
  };

  await input.conversations.saveMessages(input.conversationId, [
    ...input.transcript,
    assistantEntry,
  ]);
  await input.conversations.update(input.conversationId, {
    currentAgentId: input.agent.id,
  });

  return {
    assistantMessage: assistantEntry,
    activeAgentId: input.agent.id,
  };
}
