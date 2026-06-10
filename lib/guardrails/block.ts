import { randomUUID } from "node:crypto";
import type { ConversationRepository } from "@/lib/conversations/repository";
import type { ChatMessage } from "@/lib/conversations/types";
import type { AgentGraphNode } from "@/lib/graph/types";
import type { TraceRepository } from "@/lib/trace/repository";
import {
  evaluateGuardrails,
  formatGuardrailBlockMessage,
} from "./evaluate";
import { evaluateLlmJudgeGuardrail } from "./llm-judge-evaluate";
import { createGatewayLlmJudgeRunner } from "./llm-judge-runner";
import type { LlmJudgeRunner } from "./llm-judge";
import type { GuardrailMatch } from "./types";

type GuardrailContext = {
  conversationId: string;
  agent: AgentGraphNode;
  transcript: ChatMessage[];
  conversations: ConversationRepository;
  trace: TraceRepository;
  runJudge?: LlmJudgeRunner;
};

export async function blockOnInputGuardrail(
  input: GuardrailContext & { userMessage: string },
): Promise<{ assistantMessage: ChatMessage; activeAgentId: string } | null> {
  const runJudge = input.runJudge ?? createGatewayLlmJudgeRunner();

  const ruleMatch = evaluateGuardrails(
    input.userMessage,
    input.agent.data.guardrails.input,
  );
  if (ruleMatch) {
    return blockWithGuardrailHit({
      ...input,
      match: ruleMatch,
      phase: "input",
      content: input.userMessage,
      judge: "rule",
    });
  }

  const judgeMatch = await evaluateLlmJudgeGuardrail({
    content: input.userMessage,
    phase: "input",
    config: input.agent.data.guardrails.llmJudge,
    runJudge,
  });
  if (judgeMatch) {
    return blockWithGuardrailHit({
      ...input,
      match: judgeMatch,
      phase: "input",
      content: input.userMessage,
      judge: "llm",
    });
  }

  return null;
}

export async function blockOnOutputGuardrail(
  input: GuardrailContext & { responseText: string },
): Promise<{ assistantMessage: ChatMessage; activeAgentId: string } | null> {
  const runJudge = input.runJudge ?? createGatewayLlmJudgeRunner();

  const ruleMatch = evaluateGuardrails(
    input.responseText,
    input.agent.data.guardrails.output,
  );
  if (ruleMatch) {
    return blockWithGuardrailHit({
      ...input,
      match: ruleMatch,
      phase: "output",
      content: input.responseText,
      judge: "rule",
    });
  }

  const judgeMatch = await evaluateLlmJudgeGuardrail({
    content: input.responseText,
    phase: "output",
    config: input.agent.data.guardrails.llmJudge,
    runJudge,
  });
  if (judgeMatch) {
    return blockWithGuardrailHit({
      ...input,
      match: judgeMatch,
      phase: "output",
      content: input.responseText,
      judge: "llm",
    });
  }

  return null;
}

async function blockWithGuardrailHit(
  input: GuardrailContext & {
    match: GuardrailMatch;
    phase: "input" | "output";
    content: string;
    judge: "rule" | "llm";
  },
): Promise<{ assistantMessage: ChatMessage; activeAgentId: string }> {
  await input.trace.append(input.conversationId, {
    type: "guardrail_hit",
    payload: {
      agentId: input.agent.id,
      phase: input.phase,
      judge: input.judge,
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
