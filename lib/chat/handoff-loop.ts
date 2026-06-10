import { randomUUID } from "node:crypto";
import type { ConversationRepository } from "@/lib/conversations/repository";
import type { ChatMessage } from "@/lib/conversations/types";
import type { AgentGraphNode, HandoffGraphEdge, SessionGraph } from "@/lib/graph/types";
import type { TraceRepository } from "@/lib/trace/repository";

export type ModelStepResult = {
  text: string;
  toolCalls: Array<{
    toolName: string;
    input: { reason: string };
  }>;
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

export async function runBatonLoop(input: {
  conversationId: string;
  userMessage: string;
  graph: SessionGraph;
  entryAgent: AgentGraphNode;
  conversations: ConversationRepository;
  trace: TraceRepository;
  runModel: BatonModelRunner;
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string }> {
  const existingMessages = await input.conversations.listMessages(
    input.conversationId,
  );

  const userEntry: ChatMessage = {
    id: randomUUID(),
    role: "user",
    content: input.userMessage,
    createdAt: new Date().toISOString(),
  };

  const transcript = [...existingMessages, userEntry];
  let activeAgent = input.entryAgent;

  while (true) {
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

    await input.trace.append(input.conversationId, {
      type: "llm_call",
      payload: {
        agentId: activeAgent.id,
        model: activeAgent.data.model,
        userMessage: input.userMessage,
        responsePreview: step.text.slice(0, 120),
      },
    });

    const handoffCall = step.toolCalls.find((call) =>
      call.toolName.startsWith("handoff_to_"),
    );

    if (!handoffCall) {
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

    const targetAgentId = parseHandoffTarget(handoffCall.toolName);
    const targetAgent = input.graph.nodes.find((node) => node.id === targetAgentId);

    if (!targetAgent) {
      throw new Error(`Handoff target Agent not found: ${targetAgentId}`);
    }

    await input.trace.append(input.conversationId, {
      type: "handoff",
      payload: {
        fromAgentId: activeAgent.id,
        toAgentId: targetAgent.id,
        reason: handoffCall.input.reason,
        contextPolicy: "full_history",
      },
    });

    activeAgent = targetAgent;
    await input.conversations.update(input.conversationId, {
      currentAgentId: activeAgent.id,
    });
  }
}
