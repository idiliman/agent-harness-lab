import { randomUUID } from "node:crypto";
import type { ConversationRepository } from "@/lib/conversations/repository";
import type { ChatMessage } from "@/lib/conversations/types";
import type { AgentGraphNode } from "@/lib/graph/types";
import type { TraceRepository } from "@/lib/trace/repository";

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
}): Promise<{ assistantMessage: ChatMessage; activeAgentId: string }> {
  const conversation = await input.conversations.getById(input.conversationId);
  if (!conversation) {
    throw new ChatTurnError("Conversation not found");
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

  const result = await input.runModel({
    model: input.agent.data.model,
    system: input.agent.data.prompt,
    messages: modelMessages,
  });

  const assistantEntry: ChatMessage = {
    id: randomUUID(),
    role: "assistant",
    content: result.text,
    createdAt: new Date().toISOString(),
  };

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
      inputTokens: result.usage?.totalTokens ?? null,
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
