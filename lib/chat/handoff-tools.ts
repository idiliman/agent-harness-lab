import { generateText, tool } from "ai";
import { gateway } from "@ai-sdk/gateway";
import { z } from "zod";
import type { AgentGraphNode, HandoffGraphEdge } from "@/lib/graph/types";
import type { BatonModelRunner } from "./handoff-loop";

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

export function createGatewayBatonRunner(): BatonModelRunner {
  return async ({ agent, nodes, messages, outgoingEdges }) => {
    const result = await generateText({
      model: gateway(agent.data.model),
      system: agent.data.prompt,
      messages,
      tools: buildHandoffToolSet(outgoingEdges, nodes),
    });

    return {
      text: result.text,
      toolCalls: result.toolCalls.map((call) => ({
        toolName: call.toolName,
        input: call.input as { reason: string },
      })),
      usage: result.usage
        ? { totalTokens: result.usage.totalTokens }
        : undefined,
    };
  };
}
