## Problem Statement

Learning AI agents and harness engineering today means reading docs and writing config files in isolation. There is no visual environment where you can design a multi-agent system on a canvas, connect specialists with explicit Handoff permissions, run a real Conversation, and inspect exactly what happened — which Agent held the baton, which tools were called, where Guardrails fired, where Retries kicked in.

Without a persistent Session workspace and a flight-recorder Trace, experimentation is opaque: you cannot see why an Agent looped, why a Handoff failed, or how context flowed across Edges. The learning goal — understanding both the Vercel AI SDK and harness engineering — requires a system where configuration, execution, and observability are first-class and visible.

## Solution

Build **Agent Harness Lab**: a single-user web app where you create **Sessions** (persistent workspaces), spawn **Agents** on a React Flow canvas, connect them with directed **Edges** (Handoff permissions), and run **Conversations** through a full **Harness** (limits, tracing, guardrails, retries). Every run produces a **Trace** you can replay on the canvas. Configuration persists in Upstash Redis.

## User Stories

1. As a learner, I want to create a new Session, so that I have a dedicated workspace for one multi-agent design.
2. As a learner, I want to name my Session, so that I can distinguish multiple experiments.
3. As a learner, I want to see a list of my Sessions, so that I can return to previous designs.
4. As a learner, I want to delete a Session, so that I can clean up experiments I no longer need.
5. As a learner, I want to drag an Agent node onto the canvas, so that I can visually spawn a new specialist.
6. As a learner, I want to reposition Agent nodes on the canvas, so that I can organize my design spatially.
7. As a learner, I want to connect two Agents with a directed Edge, so that I can define Handoff permissions between them.
8. As a learner, I want to remove an Edge, so that I can revoke a Handoff permission.
9. As a learner, I want to designate one Agent as the Entry Agent, so that every new Conversation knows where to start.
10. As a learner, I want to edit an Agent's system prompt, so that I can define its personality and expertise.
11. As a learner, I want to choose which model an Agent uses via AI Gateway, so that I can compare model behavior across specialists.
12. As a learner, I want to toggle Tool Catalog entries per Agent (web search, HTTP fetch, calculator), so that each specialist has appropriate capabilities.
13. As a learner, I want to set a Step Limit per Agent, so that tool-call loops cannot run forever.
14. As a learner, I want the canvas to auto-save my graph, so that I do not lose Agent positions and Edge configurations.
15. As a learner, I want to start a new Conversation within a Session, so that I can test my agent design with a fresh chat.
16. As a learner, I want to see a list of Conversations within a Session, so that I can review past runs.
17. As a learner, I want to send a message in a Conversation, so that I can interact with my Entry Agent.
18. As a learner, I want to see streaming responses, so that I get real-time feedback as Agents think and act.
19. As a learner, I want to see which Agent currently holds the baton during a Conversation, so that I know who is responding.
20. As a learner, I want an Agent to Handoff to another Agent when it decides to delegate, so that specialists can take over the Conversation.
21. As a learner, I want the receiving Agent to see the full conversation history by default, so that I do not have to repeat myself after a Handoff.
22. As a learner, I want to configure a Context Filter on an Edge, so that I can experiment with trimmed or briefing-style context at Handoff boundaries.
23. As a learner, I want Handoffs to require an explicit reverse Edge to return control, so that baton-pass semantics are predictable.
24. As a learner, I want cyclic Handoff paths (A → B → A) to be allowed, so that I can model realistic specialist loops.
25. As a learner, I want a per-Conversation Handoff cap enforced by the Harness, so that cyclic paths cannot loop forever.
26. As a learner, I want a per-Conversation token budget enforced by the Harness, so that runs have a cost ceiling.
27. As a learner, I want a per-Conversation timeout enforced by the Harness, so that stuck runs terminate.
28. As a learner, I want every LLM call recorded in the Trace, so that I can inspect prompts, outputs, tokens, and latency.
29. As a learner, I want every tool call recorded in the Trace, so that I can see what data Agents fetched.
30. As a learner, I want every Handoff recorded in the Trace, so that I can follow the baton path.
31. As a learner, I want every Guardrail hit recorded in the Trace, so that I can see what was blocked and why.
32. As a learner, I want every Retry recorded in the Trace, so that I can see transient failures and recovery.
33. As a learner, I want to view a Trace timeline for a completed Conversation, so that I can debug agent behavior step by step.
34. As a learner, I want to replay a Trace on the canvas, so that I can visually see which Agents were active and when Handoffs occurred.
35. As a learner, I want rule-based Guardrails on Agent input, so that obviously bad messages are blocked before an LLM call.
36. As a learner, I want rule-based Guardrails on Agent output, so that obviously bad responses are blocked before reaching me.
37. As a learner, I want LLM-judge Guardrails on Agent input, so that nuanced policy violations are caught.
38. As a learner, I want LLM-judge Guardrails on Agent output, so that nuanced quality or safety issues are caught.
39. As a learner, I want failed LLM calls to Retry automatically with backoff, so that transient API errors do not kill my Conversation.
40. As a learner, I want failed tool calls to Retry automatically with backoff, so that transient fetch errors do not kill my Conversation.
41. As a learner, I want to configure Retry Policy parameters (max attempts, backoff), so that I can tune resilience behavior.
42. As a learner, I want the canvas to highlight the active Agent during a live Conversation, so that I can correlate chat with the graph.
43. As a learner, I want Handoff animations on the canvas during a live Conversation, so that I can see the baton move in real time.
44. As a learner, I want token counts visible on Agent nodes after a run, so that I can understand cost distribution across specialists.
45. As a learner, I want to open an Agent's settings panel by clicking its node, so that configuration is contextual.
46. As a learner, I want to configure an Edge's Context Filter by selecting the Edge, so that handoff context policy is per-connection.
47. As a learner, I want Agents embedded in the Session graph (not shared across Sessions), so that each workspace is self-contained.
48. As a learner, I want Traces to expire after 7 days, so that storage stays manageable on Upstash free tier.
49. As a learner, I want Session graphs and Conversations to persist indefinitely, so that my designs and chat history are not lost.
50. As a learner, I want to use the app without authentication, so that I can focus on learning agents rather than auth plumbing.
51. As a learner, I want the data model keyed in a way that auth can be added later, so that multi-user is possible without a rewrite.
52. As a learner, I want to run the app locally with environment variables for AI Gateway and Upstash, so that setup is straightforward.
53. As a learner, I want a README explaining how to configure and run the project, so that I can get started quickly.
54. As a learner, I want domain terms documented in CONTEXT.md, so that the vocabulary stays consistent as the project grows.
55. As a learner, I want architectural decisions recorded in ADRs, so that I understand why Handoff was chosen over pipeline or orchestrator-worker patterns.

## Implementation Decisions

### Stack

- **Framework**: Next.js App Router (TypeScript, Tailwind). User will scaffold the app; implementation builds on top.
- **Canvas**: React Flow (`@xyflow/react`) — node/edge graph editor with drag, zoom, connection handles, minimap.
- **AI runtime**: Vercel AI SDK v5 with **Vercel AI Gateway** as the sole model access path (one key, many models, usage tracking).
- **Persistence**: Upstash Redis. Single-user, no auth in v1; keyspace designed to allow a user prefix later.

### Edge semantics (ADR 0001)

- **Handoff** (baton pass): source Agent delegates; target Agent takes over the Conversation and responds to the user. Source is inactive until a reverse Edge is used.
- **Not pipeline**: A's output does not automatically become B's input.
- **Not orchestrator-worker**: B does not return a summary to A; B owns the Conversation.
- **Cycles allowed**: A → B → A is valid; Harness enforces a per-Conversation Handoff cap.

### Handoff context

- **Default**: full conversation history passed to receiving Agent, with receiving Agent's system prompt swapped in.
- **Context Filter** (per Edge, harness knob): optional trim, cap, or structured briefing replacement. Default is none (full history).

### Execution engine

Server-side baton loop in the chat route handler:

1. Load Session graph + Conversation state; current baton holder is Entry Agent on first message.
2. Run input Guardrails (rule-based, then LLM-judge if rules pass).
3. Call `streamText` with Agent's prompt, model, enabled Tool Catalog tools, and dynamically generated `handoff_to_{targetAgentId}` tools for each outgoing Edge. Use `stopWhen: stepCountIs(agent.stepLimit)`.
4. On handoff tool call: apply Edge Context Filter, check Handoff cap, append Trace event, swap active Agent, continue loop.
5. Run output Guardrails before streaming final response to user.
6. On transient LLM/tool failure: apply Retry Policy with backoff; record Retry events in Trace.
7. Stream UI metadata (active Agent, Handoff events) as AI SDK data parts for live canvas highlighting.

Handoff tool shape (from prototype decision):

```ts
type HandoffToolInput = {
  reason: string; // why delegating
};
// execute: swap baton to target Agent, apply Context Filter, continue loop
```

### Harness modules

- **Limits**: per-Agent Step Limit; per-Conversation Handoff cap, token budget, wall-clock timeout.
- **Tracing**: append-only event list per Conversation. Event types: `llm_call`, `tool_call`, `handoff`, `guardrail_hit`, `retry`, `limit_hit`.
- **Guardrails**: rule-based (regex/keyword patterns on input/output) + LLM-judge (cheap model via Gateway evaluates policy). On violation: block with template message or single bounce-back attempt.
- **Retry Policy**: configurable max attempts and exponential backoff for LLM and tool failures.

### Tool Catalog (v1)

Built-in tools, toggled per Agent:
- Web search
- HTTP fetch
- Calculator

No user-defined or MCP tools in v1.

### Redis keyspace

- `sessions` — set of Session IDs
- `session:{id}` — JSON: name, entryAgentId, createdAt
- `session:{id}:graph` — single JSON blob: React Flow nodes (Agent configs embedded: prompt, model, tool toggles, limits, position) + edges (Handoff permissions + Context Filter config)
- `session:{id}:conversations` — list of Conversation IDs
- `conv:{id}` — JSON: sessionId, status, current baton holder, budget counters
- `conv:{id}:messages` — message history (AI SDK message format)
- `conv:{id}:trace` — append-only Trace events, **7-day TTL**

Agents are embedded in the graph blob, not separate keys. No cross-Session Agent reuse in v1.

### API surface (conceptual)

- Session CRUD: create, list, get, delete
- Graph persistence: save/load graph for a Session (debounced from canvas)
- Conversation: create, list, get messages
- Chat: POST with conversationId + user message → streaming response + Trace events
- Trace: GET trace events for a Conversation

### UI layout (conceptual)

- Left/sidebar: Session list, Conversation list
- Center: React Flow canvas (Agent nodes, Handoff edges, Entry Agent marker)
- Right: Agent settings panel (on node select) or Edge Context Filter panel (on edge select)
- Bottom or overlay: Chat panel with streaming messages and active-Agent indicator
- Trace viewer: timeline + canvas replay mode

## Testing Decisions

### What makes a good test

Test external behavior, not implementation details. Assert on observable outcomes: HTTP response streams, Trace event sequences, Harness enforcement (blocked messages, capped Handoffs), and Redis round-trips. Do not assert on internal function call order unless it is the contract.

### Seam 1 — Chat API integration tests (highest, preferred)

Test the full Conversation run via HTTP against the chat endpoint with mocked AI Gateway responses.

Scenarios:
- Entry Agent responds without Handoff
- Entry Agent Handoffs to specialist; specialist responds to user
- Handoff cap blocks further Handoffs
- Step Limit stops tool loop
- Guardrail blocks input before LLM call
- Guardrail blocks output before user sees it
- Retry succeeds after transient failure
- Trace contains expected event sequence

Use AI SDK test utilities or a Gateway mock; do not hit real models in CI.

### Seam 2 — Harness module tests

Test limits, guardrails, and retry logic in isolation with injected dependencies (mock LLM, mock tracer).

Scenarios:
- Step Limit reached → loop stops, `limit_hit` Trace event
- Handoff cap reached → Handoff rejected
- Token budget exceeded → Conversation terminated
- Rule-based guardrail matches → blocked
- LLM-judge returns violation → blocked
- Retry exhausts attempts → failure surfaced

### Seam 3 — Redis repository tests

Test Session, graph, Conversation, message, and Trace persistence.

Scenarios:
- Create Session → retrievable
- Save graph → round-trip preserves nodes, edges, Agent configs
- Append Trace events → ordered retrieval
- Trace TTL expires (use short TTL in test config or mock clock)

Use Upstash test instance or local Redis mock; prefer a real Upstash dev instance for integration fidelity.

### Prior art

Greenfield — no existing test patterns. Establish Vitest for unit/integration; consider Playwright for canvas E2E in a later slice (out of scope for this PRD's testing seams).

## Out of Scope

- Multi-user authentication and authorization
- Reusable Agent library across Sessions (Agents are embedded per Session)
- Pipeline / DAG edge semantics (data-flow edges)
- Delegation edges (orchestrator-worker, background sub-agents with curated briefing)
- User-defined tools or MCP integration
- Custom tool authoring UI
- Agent marketplace or sharing
- Persistent Traces beyond 7-day TTL
- Mobile-responsive layout polish
- Production deployment and CI/CD (beyond basic test setup)
- Playwright E2E for canvas UI (deferred; API integration tests are the primary seam)

## Further Notes

- Domain glossary lives in repo `CONTEXT.md`. Use those terms consistently in all issues and code comments.
- ADR 0001 records the Handoff-over-orchestrator-worker decision and context-policy rationale (Anthropic context-engineering research vs OpenAI Agents SDK handoff convention).
- User will scaffold Next.js themselves; first implementation slice should assume an empty or minimal Next.js App Router project.
- Environment variables required: `AI_GATEWAY_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
- This is a learning project; breadth (full Harness in v1) is intentional. Prioritize working end-to-end Conversation with Trace over UI polish.
- Future v2 candidates: Delegation edge type, per-edge structured briefing default, Playwright canvas E2E, multi-user auth.
- Migrated from Linear WOR-8 (published before GitHub issue tracker was configured).
