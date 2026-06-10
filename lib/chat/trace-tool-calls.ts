import type { TraceRepository } from "@/lib/trace/repository";

type ToolCallRecord = {
  toolCallId: string;
  toolName: string;
  input: unknown;
};

type ToolResultRecord = {
  toolCallId: string;
  output: unknown;
};

export async function traceCatalogToolCalls(input: {
  trace: TraceRepository;
  conversationId: string;
  agentId: string;
  toolCalls: ToolCallRecord[];
  toolResults: ToolResultRecord[];
}): Promise<void> {
  for (const call of input.toolCalls) {
    if (call.toolName.startsWith("handoff_to_")) {
      continue;
    }

    const output = input.toolResults.find(
      (result) => result.toolCallId === call.toolCallId,
    )?.output;

    await input.trace.append(input.conversationId, {
      type: "tool_call",
      payload: {
        agentId: input.agentId,
        toolName: call.toolName,
        input: call.input,
        output: output ?? null,
      },
    });
  }
}
