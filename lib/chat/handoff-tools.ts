import { generateText, stepCountIs, tool } from "ai";
import { gateway } from "@ai-sdk/gateway";
import { z } from "zod";
import type { AgentGraphNode, HandoffGraphEdge } from "@/lib/graph/types";
import type { TraceRepository } from "@/lib/trace/repository";
import { withRetry } from "@/lib/harness/with-retry";
import { buildCatalogToolSet } from "./catalog-tools";
import { readHandoffReason, type BatonModelRunner } from "./handoff-loop";
import { traceCatalogToolCalls } from "./trace-tool-calls";

const handoffInputSchema = z.object({
  reason: z.string().min(1),
});

export function buildHandoffToolSet(
  outgoingEdges: HandoffGraphEdge[],
  nodes: AgentGraphNode[],
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tools: Record<string, any> = {};

  for (const edge of outgoingEdges) {
    const target = nodes.find((node) => node.id === edge.target);
    const toolName = `handoff_to_${edge.target}`;

    tools[toolName] = tool({
      description: `Hand off the Conversation to ${target?.data.label ?? edge.target}`,
      inputSchema: handoffInputSchema,
      execute: async ({ reason }) => ({ accepted: true, reason }),
    });
  }

  return tools;
}

export function buildAgentToolSet(
  agent: AgentGraphNode,
  outgoingEdges: HandoffGraphEdge[],
  nodes: AgentGraphNode[],
) {
  return {
    ...buildCatalogToolSet(agent.data.tools),
    ...buildHandoffToolSet(outgoingEdges, nodes),
  };
}

export function createGatewayBatonRunner(input: {
  trace: TraceRepository;
  conversationId: string;
}): BatonModelRunner {
  return async ({ agent, nodes, messages, outgoingEdges }) => {
    const result = await withRetry({
      operation: "llm_call",
      policy: agent.data.retryPolicy,
      trace: input.trace,
      conversationId: input.conversationId,
      agentId: agent.id,
      run: async () =>
        generateText({
          model: gateway(agent.data.model),
          system: agent.data.prompt,
          messages,
          tools: buildAgentToolSet(agent, outgoingEdges, nodes),
          stopWhen: stepCountIs(agent.data.stepLimit),
          onStepFinish: async ({ toolCalls, toolResults }) => {
            await traceCatalogToolCalls({
              trace: input.trace,
              conversationId: input.conversationId,
              agentId: agent.id,
              toolCalls: toolCalls.map((call) => ({
                toolCallId: call.toolCallId,
                toolName: call.toolName,
                input: call.input,
              })),
              toolResults: toolResults.map((entry) => ({
                toolCallId: entry.toolCallId,
                output: entry.output,
              })),
            });
          },
        }),
    });

    const allToolCalls = result.steps.flatMap((step) => step.toolCalls);
    const handoffCall = allToolCalls.find((call) =>
      call.toolName.startsWith("handoff_to_"),
    );

    return {
      text: result.text,
      toolCalls: handoffCall
        ? [
            {
              toolName: handoffCall.toolName,
              input: { reason: readHandoffReason(handoffCall.input) },
            },
          ]
        : [],
      usage: result.usage
        ? { totalTokens: result.usage.totalTokens }
        : undefined,
    };
  };
}
