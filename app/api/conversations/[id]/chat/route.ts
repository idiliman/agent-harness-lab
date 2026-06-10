import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { gateway } from "@ai-sdk/gateway";
import { NextResponse } from "next/server";
import { buildCatalogToolSet } from "@/lib/chat/catalog-tools";
import { createGatewayBatonRunner } from "@/lib/chat/handoff-tools";
import { runBatonLoop } from "@/lib/chat/handoff-loop";
import { runChatTurn } from "@/lib/chat/run-turn";
import { traceCatalogToolCalls } from "@/lib/chat/trace-tool-calls";
import { aggregateTokenCounts } from "@/lib/canvas/observability";
import type { CanvasStreamMetadata } from "@/lib/canvas/observability";
import { RetryExhaustedError } from "@/lib/harness/retry-policy";
import { createConversationRepository } from "@/lib/conversations/service";
import { createGraphRepository } from "@/lib/graph/service";
import { createSessionRepository } from "@/lib/sessions/service";
import { createTraceRepository } from "@/lib/trace/service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id: conversationId } = await context.params;
    const body = (await request.json()) as {
      messages?: UIMessage[];
      mockResponse?: string;
    };

    const conversations = createConversationRepository();
    const trace = createTraceRepository();
    const conversation = await conversations.getById(conversationId);

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const session = await createSessionRepository().getById(
      conversation.sessionId,
    );
    if (!session?.entryAgentId) {
      return NextResponse.json(
        { error: "Entry Agent is not configured" },
        { status: 400 },
      );
    }

    const graph = await createGraphRepository().get(conversation.sessionId);
    const entryAgent = graph.nodes.find(
      (node) => node.id === session.entryAgentId,
    );

    if (!entryAgent) {
      return NextResponse.json(
        { error: "Entry Agent node not found in graph" },
        { status: 400 },
      );
    }

    const uiMessages = body.messages ?? [];
    const lastUserMessage = [...uiMessages]
      .reverse()
      .find((message) => message.role === "user");
    const userText =
      lastUserMessage?.parts
        ?.filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("") ?? "";

    if (!userText.trim()) {
      return NextResponse.json(
        { error: "User message is required" },
        { status: 400 },
      );
    }

    if (body.mockResponse) {
      const result = await runChatTurn({
        conversationId,
        userMessage: userText,
        agent: entryAgent,
        conversations,
        trace,
        runModel: async () => ({ text: body.mockResponse ?? "" }),
      });

      return NextResponse.json({
        message: result.assistantMessage,
        activeAgentId: result.activeAgentId,
      });
    }

    const hasHandoffEdges = graph.edges.some(
      (edge) => edge.source === entryAgent.id,
    );

    if (hasHandoffEdges) {
      const stream = createUIMessageStream({
        originalMessages: uiMessages,
        execute: async ({ writer }) => {
          const writeCanvas = (data: CanvasStreamMetadata) => {
            writer.write({ type: "data-canvas", data });
          };

          const result = await runBatonLoop({
            conversationId,
            userMessage: userText,
            graph,
            entryAgent,
            conversations,
            trace,
            runModel: createGatewayBatonRunner({ trace, conversationId }),
            onActiveAgent: async (agentId) => {
              writeCanvas({ type: "active_agent", activeAgentId: agentId });
            },
            onHandoff: async (event) => {
              writeCanvas({ type: "handoff", handoff: event });
            },
          });

          const events = await trace.list(conversationId);
          writeCanvas({
            type: "run_complete",
            activeAgentId: result.activeAgentId,
            tokenCounts: aggregateTokenCounts(events),
          });

          const textPartId = crypto.randomUUID();
          writer.write({ type: "text-start", id: textPartId });
          writer.write({
            type: "text-delta",
            id: textPartId,
            delta: result.assistantMessage.content,
          });
          writer.write({ type: "text-end", id: textPartId });
        },
      });

      return createUIMessageStreamResponse({
        stream,
        headers: {
          "X-Active-Agent-Id": entryAgent.id,
        },
      });
    }

    const result = streamText({
      model: gateway(entryAgent.data.model),
      system: entryAgent.data.prompt,
      messages: await convertToModelMessages(uiMessages),
      tools: buildCatalogToolSet(entryAgent.data.tools),
      stopWhen: stepCountIs(entryAgent.data.stepLimit),
      onStepFinish: async ({ toolCalls, toolResults }) => {
        await traceCatalogToolCalls({
          trace,
          conversationId,
          agentId: entryAgent.id,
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
      onFinish: async ({ text, usage }) => {
        const existingMessages = await conversations.listMessages(conversationId);
        const { randomUUID } = await import("node:crypto");
        const userEntry = {
          id: randomUUID(),
          role: "user" as const,
          content: userText,
          createdAt: new Date().toISOString(),
        };
        const assistantEntry = {
          id: randomUUID(),
          role: "assistant" as const,
          content: text,
          createdAt: new Date().toISOString(),
        };

        const hasUser = existingMessages.some(
          (message) =>
            message.role === "user" && message.content === userText,
        );

        await conversations.saveMessages(conversationId, [
          ...existingMessages,
          ...(hasUser ? [] : [userEntry]),
          assistantEntry,
        ]);

        await trace.append(conversationId, {
          type: "llm_call",
          payload: {
            agentId: entryAgent.id,
            model: entryAgent.data.model,
            inputTokens: usage?.totalTokens ?? null,
            userMessage: userText,
            responsePreview: text.slice(0, 120),
          },
        });

        await conversations.update(conversationId, {
          currentAgentId: entryAgent.id,
        });
      },
    });

    return result.toUIMessageStreamResponse({
      headers: {
        "X-Active-Agent-Id": entryAgent.id,
        "X-Active-Agent-Label": entryAgent.data.label,
      },
    });
  } catch (error) {
    if (error instanceof RetryExhaustedError) {
      return NextResponse.json(
        {
          error: `Retry attempts exhausted for ${error.operation}: ${error.message}`,
        },
        { status: 503 },
      );
    }

    const message = error instanceof Error ? error.message : "Chat failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
