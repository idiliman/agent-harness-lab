# Agent Harness Lab

A visual playground for designing multi-agent systems: spawn agents on a canvas, connect them with handoff edges, and run conversations through a harness that enforces limits, records traces, and applies guardrails.

## Language

**Session**:
A persistent workspace that holds a canvas of agents and their connections. A Session can host many Conversations over time.
_Avoid_: Project, workspace (when meaning the canvas unit)

**Conversation**:
A single chat run within a Session. Every Conversation starts at the Session's Entry Agent and ends when an agent responds to the user without handing off.
_Avoid_: Thread, chat session

**Agent**:
A node on the canvas with its own system prompt, model, tool toggles, and harness settings. An Agent exists only within the Session that defines it.
_Avoid_: Bot, assistant, worker (when meaning a canvas node)

**Edge**:
A directed permission from one Agent to another. At runtime, the source Agent may delegate to the target Agent. Returning control requires an explicit reverse Edge — there is no implicit return.
_Avoid_: Connection, link, arrow

**Entry Agent**:
The designated Agent where every new Conversation begins.
_Avoid_: Root agent, start node

**Handoff**:
A baton pass where the receiving Agent takes over the Conversation and responds to the user directly. The delegating Agent is no longer active until a reverse Edge is used.
_Avoid_: Transfer, delegation (when meaning a baton pass)

**Delegation**:
A background worker pattern where an orchestrator assigns a focused task to a sub-agent, which returns a distilled summary. Not used in v1 — reserved for future non-conversational edges.
_Avoid_: Handoff (when meaning a baton pass)

**Context Filter**:
A per-Edge harness setting that controls what conversation history the receiving Agent sees at a Handoff. Default is full history; filters can trim, cap, or replace history with a structured briefing.
_Avoid_: Context window, compaction

**Harness**:
The enforcement layer wrapped around agent execution: limits, tracing, guardrails, and retry policies.
_Avoid_: Middleware, wrapper, framework

**Trace**:
The step-by-step flight recording of a Conversation run — every LLM call, tool call, Handoff, guardrail hit, and retry event.
_Avoid_: Log, audit trail

**Guardrail**:
A check that validates or blocks an Agent's input or output before or after an LLM call. v1 includes rule-based checks and LLM-judge checks.
_Avoid_: Filter, validator, safety check

**Retry Policy**:
Rules for automatically re-attempting failed LLM or tool calls, with backoff.
_Avoid_: Resilience, fault tolerance

**Step Limit**:
The maximum number of tool-call loop iterations a single Agent may perform before stopping.
_Avoid_: Max loops, max tool calls, iteration cap

**Tool Catalog**:
The set of built-in tools available to Agents: web search, HTTP fetch, and calculator. Each Agent toggles which catalog tools it may use.
_Avoid_: Toolkit, integrations, plugins
