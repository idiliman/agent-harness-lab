import { randomUUID } from "node:crypto";
import { createInitialCounters } from "@/lib/harness/defaults";
import { parseStoredJson } from "@/lib/redis/parse-stored-json";
import {
  conversationKey,
  conversationMessagesKey,
  sessionConversationsKey,
} from "@/lib/redis/keyspace";
import type { ChatMessage, Conversation } from "./types";

type ConversationRedis = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<unknown>;
  lpush: (key: string, ...values: string[]) => Promise<number>;
  lrange: (key: string, start: number, stop: number) => Promise<string[]>;
};

export class ConversationRepository {
  constructor(
    private readonly redis: ConversationRedis,
    private readonly userPrefix: string,
  ) {}

  async create(
    sessionId: string,
    entryAgentId: string,
  ): Promise<Conversation> {
    const conversation: Conversation = {
      id: randomUUID(),
      sessionId,
      status: "active",
      currentAgentId: entryAgentId,
      counters: createInitialCounters(),
      createdAt: new Date().toISOString(),
    };

    await this.redis.lpush(
      sessionConversationsKey(this.userPrefix, sessionId),
      conversation.id,
    );
    await this.redis.set(
      conversationKey(this.userPrefix, conversation.id),
      JSON.stringify(conversation),
    );
    await this.redis.set(
      conversationMessagesKey(this.userPrefix, conversation.id),
      JSON.stringify([]),
    );

    return conversation;
  }

  async listBySession(sessionId: string): Promise<Conversation[]> {
    const ids = await this.redis.lrange(
      sessionConversationsKey(this.userPrefix, sessionId),
      0,
      -1,
    );
    const conversations = await Promise.all(ids.map((id) => this.getById(id)));

    return conversations
      .filter((conversation): conversation is Conversation => conversation !== null)
      .sort(
        (left, right) =>
          new Date(right.createdAt).getTime() -
          new Date(left.createdAt).getTime(),
      );
  }

  async getById(conversationId: string): Promise<Conversation | null> {
    const raw = await this.redis.get(
      conversationKey(this.userPrefix, conversationId),
    );
    if (!raw) {
      return null;
    }

    return parseStoredJson<Conversation>(raw);
  }

  async update(
    conversationId: string,
    patch: Partial<
      Pick<Conversation, "currentAgentId" | "status" | "counters">
    >,
  ): Promise<Conversation | null> {
    const conversation = await this.getById(conversationId);
    if (!conversation) {
      return null;
    }

    const updated = { ...conversation, ...patch };
    await this.redis.set(
      conversationKey(this.userPrefix, conversationId),
      JSON.stringify(updated),
    );

    return updated;
  }

  async listMessages(conversationId: string): Promise<ChatMessage[]> {
    const raw = await this.redis.get(
      conversationMessagesKey(this.userPrefix, conversationId),
    );
    if (!raw) {
      return [];
    }

    return parseStoredJson<ChatMessage[]>(raw);
  }

  async saveMessages(
    conversationId: string,
    messages: ChatMessage[],
  ): Promise<void> {
    await this.redis.set(
      conversationMessagesKey(this.userPrefix, conversationId),
      JSON.stringify(messages),
    );
  }
}
