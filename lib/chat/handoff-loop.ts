import { randomUUID } from "node:crypto";
import type { ConversationRepository } from "@/lib/conversations/repository";
import type { ChatMessage } from "@/lib/conversations/types";
import { DEFAULT_HARNESS_LIMITS } from "@/lib/harness/defaults";
import {
  incrementHandoffCount,
  incrementTokens,
  terminateOnLimitHit,
  type HarnessLimits,
} from "@/lib/harness/enforce";
import {
  checkHandoffCap,
  checkTokenBudget,
  checkWallClockTimeout,
} from "@/lib/harness/limits";
import {
  applyContextFilter,
  describeContextPolicy,
} from "@/lib/harness/apply-context-filter";
import type { AgentGraphNode, HandoffGraphEdge, SessionGraph } from "@/lib/graph/types";
import type { TraceRepository } from "@/lib/trace/repository";
import { blockOnInputGuardrail, blockOnOutputGuardrail } from "@/lib/guardrails/block";

export type ModelStepResult = {
  text: string;
  toolCalls: Array<{
    toolName: string;
    input: { reason: string };
  }>;
  usage?: { totalTokens?: number };
};

export type BatonModelRunner = (input: {
  agent: AgentGraphNode;
  nodes: AgentGraphNode[];
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  outgoingEdges: HandoffGraphEdge[];
}) => Promise<ModelStepResult>;

export function getOutgoingEdges(
  graph: SessionGraph,
  agentId: string,
): HandoffGraphEdge[] {
  return graph.edges.filter((edge) => edge.source === agentId);
}

export function parseHandoffTarget(toolName: string): string | null {
  if (!toolName.startsWith("handoff_to_")) {
    return null;
  }

  return toolName.slice("handoff_to_".length);
}

export function readHandoffReason(input: unknown): string {
  if (
    typeof input === "object" &&
    input !== null &&
    "reason" in input &&
    typeof (input as { reason: unknown }).reason === "string" &&
    (input as { reason: string }).reason.trim()
  ) {
    return (input as { reason: string }).reason.trim();
  }

  return "Handoff requested";
}

export async function runBatonLoop(input: {
  conversationId: string;
  userMessage: string;
  graph: SessionGraph;
  entryAgent: AgentGraphNode;
  conversations: ConversationRepository;
  trace: TraceRepository;
  runModel: BatonModelRunner;
  limits?: HarnessLimits;
  onActiveAgent?: (agentId: string) => void | Promise<void>;
  onHandoff?: (event: {
    fromAgentId: string;
    toAgentId: string;
    edgeId?: string;
  }) => void | Promise<void>;
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string }> {
  const limits = input.limits ?? DEFAULT_HARNESS_LIMITS;
  const conversation = await input.conversations.getById(input.conversationId);
  if (!conversation) {
    throw new Error("Conversation not found");
  }

  const existingMessages = await input.conversations.listMessages(
    input.conversationId,
  );

  const userEntry: ChatMessage = {
    id: randomUUID(),
    role: "user",
    content: input.userMessage,
    createdAt: new Date().toISOString(),
  };

  let transcript = [...existingMessages, userEntry];
  let activeAgent = input.entryAgent;
  let counters = conversation.counters;

  await input.onActiveAgent?.(activeAgent.id);

  const inputBlock = await blockOnInputGuardrail({
    conversationId: input.conversationId,
    userMessage: input.userMessage,
    agent: input.entryAgent,
    transcript,
    conversations: input.conversations,
    trace: input.trace,
  });
  if (inputBlock) {
    return inputBlock;
  }

  while (true) {
    const timeoutHit = checkWallClockTimeout(
      counters.runStartedAt,
      limits.wallClockTimeoutMs,
    );
    if (timeoutHit) {
      return terminateOnLimitHit({
        conversationId: input.conversationId,
        hit: timeoutHit,
        transcript,
        conversations: input.conversations,
        trace: input.trace,
        activeAgentId: activeAgent.id,
      });
    }

    const modelMessages = transcript.map((message) => ({
      role: message.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: message.content,
    }));

    const outgoingEdges = getOutgoingEdges(input.graph, activeAgent.id);
    const step = await input.runModel({
      agent: activeAgent,
      nodes: input.graph.nodes,
      messages: modelMessages,
      outgoingEdges,
    });

    const tokensUsed = step.usage?.totalTokens ?? 0;
    counters = incrementTokens(counters, tokensUsed);
    await input.conversations.update(input.conversationId, { counters });

    const budgetHit = checkTokenBudget(counters.tokensUsed, limits.tokenBudget);
    if (budgetHit) {
      return terminateOnLimitHit({
        conversationId: input.conversationId,
        hit: budgetHit,
        transcript,
        conversations: input.conversations,
        trace: input.trace,
        activeAgentId: activeAgent.id,
      });
    }

    await input.trace.append(input.conversationId, {
      type: "llm_call",
      payload: {
        agentId: activeAgent.id,
        model: activeAgent.data.model,
        userMessage: input.userMessage,
        responsePreview: step.text.slice(0, 120),
        tokensUsed,
      },
    });

    const handoffCall = step.toolCalls.find((call) =>
      call.toolName.startsWith("handoff_to_"),
    );

    if (!handoffCall) {
      const outputBlock = await blockOnOutputGuardrail({
        conversationId: input.conversationId,
        responseText: step.text,
        agent: activeAgent,
        transcript,
        conversations: input.conversations,
        trace: input.trace,
      });
      if (outputBlock) {
        return outputBlock;
      }

      const assistantEntry: ChatMessage = {
        id: randomUUID(),
        role: "assistant",
        content: step.text,
        createdAt: new Date().toISOString(),
      };

      await input.conversations.saveMessages(input.conversationId, [
        ...transcript,
        assistantEntry,
      ]);
      await input.conversations.update(input.conversationId, {
        currentAgentId: activeAgent.id,
      });

      return { assistantMessage: assistantEntry, activeAgentId: activeAgent.id };
    }

    const handoffCapHit = checkHandoffCap(counters.handoffCount, limits.handoffCap);
    if (handoffCapHit) {
      return terminateOnLimitHit({
        conversationId: input.conversationId,
        hit: handoffCapHit,
        transcript,
        conversations: input.conversations,
        trace: input.trace,
        activeAgentId: activeAgent.id,
      });
    }

    const targetAgentId = parseHandoffTarget(handoffCall.toolName);
    const targetAgent = input.graph.nodes.find((node) => node.id === targetAgentId);

    if (!targetAgent) {
      throw new Error(`Handoff target Agent not found: ${targetAgentId}`);
    }

    const handoffEdge = outgoingEdges.find((edge) => edge.target === targetAgent.id);
    const contextFilter = handoffEdge?.contextFilter ?? { mode: "full_history" as const };
    transcript = applyContextFilter(
      transcript,
      contextFilter,
      readHandoffReason(handoffCall.input),
    );

    counters = incrementHandoffCount(counters);
    await input.conversations.update(input.conversationId, { counters });

    await input.trace.append(input.conversationId, {
      type: "handoff",
      payload: {
        fromAgentId: activeAgent.id,
        toAgentId: targetAgent.id,
        reason: readHandoffReason(handoffCall.input),
        contextPolicy: describeContextPolicy(contextFilter),
        contextFilter: contextFilter.mode,
      },
    });

    const fromAgentId = activeAgent.id;
    activeAgent = targetAgent;
    await input.onHandoff?.({
      fromAgentId,
      toAgentId: targetAgent.id,
      edgeId: handoffEdge?.id,
    });
    await input.onActiveAgent?.(activeAgent.id);
    await input.conversations.update(input.conversationId, {
      currentAgentId: activeAgent.id,
    });
  }
}
