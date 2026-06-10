# Conversational handoff over orchestrator-worker

We chose full conversational handoff (baton pass) as the edge semantics: when Agent A delegates to Agent B, B takes over the Conversation and responds to the user directly. A is out of the picture until a reverse edge is used. We rejected the pipeline pattern (A's output always flows into B as input) and the orchestrator-worker pattern (A calls B as a tool and keeps control).

The baton-pass model matches user-facing multi-agent systems where each specialist owns the conversation for their domain — like a call-center transfer. The pipeline pattern is better for background data processing but breaks conversational continuity. The orchestrator-worker pattern (agents-as-tools) is Anthropic's recommended default for research and coding systems, but it keeps a single orchestrator in control; we want each agent to feel like a distinct specialist the user is talking to.

For handoff context, we default to passing the full conversation history to the receiving agent (per OpenAI Agents SDK convention for user-facing handoffs), with a per-edge Context Filter as a harness knob. Anthropic's context-engineering guidance favors curated briefings for background workers, but for conversational handoffs, full history prevents the user from repeating themselves. The filter exists so we can learn the trade-off firsthand.

Considered options:
- **Pipeline / DAG**: deterministic, easy to debug, but agents don't converse — they process data. Rejected for v1.
- **Orchestrator-worker (agents-as-tools)**: A calls B, B's result returns to A. Simpler harness, single trace owner. Deferred — may add as a second edge type later.
- **Visual-only edges**: no execution semantics. Rejected — edges must mean something at runtime.

Consequences:
- Cycles are allowed (A → B → A), requiring a per-Conversation handoff cap in the harness.
- Each Handoff is a trace event, enabling canvas replay animation.
- The structured-briefing pattern becomes mandatory only if we later add Delegation edges for background workers.
