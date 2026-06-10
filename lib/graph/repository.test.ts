import { describe, expect, it } from "vitest";
import { createMemoryRedis } from "@/lib/redis/memory-store";
import { sessionGraphKey } from "@/lib/redis/keyspace";
import { DEFAULT_AGENT_GUARDRAILS } from "@/lib/guardrails/defaults";
import { DEFAULT_RETRY_POLICY } from "@/lib/harness/retry-policy";
import { createAgentNode } from "./defaults";
import { GraphRepository } from "./repository";

const USER_PREFIX = "user:test";
const SESSION_ID = "session-1";

describe("GraphRepository", () => {
  it("returns an empty graph when none is saved", async () => {
    const repository = new GraphRepository(createMemoryRedis(), USER_PREFIX);

    const graph = await repository.get(SESSION_ID);

    expect(graph).toEqual({ nodes: [], edges: [] });
  });

  it("saves and restores nodes with positions", async () => {
    const repository = new GraphRepository(createMemoryRedis(), USER_PREFIX);
    const node = createAgentNode({ x: 120, y: 80 });
    node.data.label = "Planner";

    await repository.save(SESSION_ID, { nodes: [node], edges: [] });
    const graph = await repository.get(SESSION_ID);

    expect(graph.nodes).toEqual([node]);
    expect(graph.edges).toEqual([]);
  });

  it("fills missing guardrails and retry policy on legacy nodes", async () => {
    const redis = createMemoryRedis();
    const repository = new GraphRepository(redis, USER_PREFIX);
    const legacyNode = createAgentNode({ x: 0, y: 0 });
    delete (legacyNode.data as { guardrails?: unknown }).guardrails;
    delete (legacyNode.data as { retryPolicy?: unknown }).retryPolicy;

    await redis.set(
      sessionGraphKey(USER_PREFIX, SESSION_ID),
      JSON.stringify({ nodes: [legacyNode], edges: [] }),
    );

    const graph = await repository.get(SESSION_ID);

    expect(graph.nodes[0]?.data.guardrails).toEqual(DEFAULT_AGENT_GUARDRAILS);
    expect(graph.nodes[0]?.data.retryPolicy).toEqual(DEFAULT_RETRY_POLICY);
  });

  it("round-trips edges in the graph blob", async () => {
    const repository = new GraphRepository(createMemoryRedis(), USER_PREFIX);
    const left = createAgentNode({ x: 0, y: 0 });
    const right = createAgentNode({ x: 240, y: 0 });
    const edge = {
      id: "edge-1",
      source: left.id,
      target: right.id,
      type: "handoff" as const,
    };

    await repository.save(SESSION_ID, {
      nodes: [left, right],
      edges: [edge],
    });

    const graph = await repository.get(SESSION_ID);
    expect(graph.edges).toEqual([edge]);
  });
});
