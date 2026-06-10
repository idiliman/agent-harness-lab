---
name: afk-agent
description: Picks and completes ready-for-agent GitHub issues using TDD, feedback loops, and structured commits. Accepts an optional task count (default 1). Use when running AFK autonomous agent loops, picking up triaged issues labeled ready-for-agent.
---

# AFK Agent

Autonomous loop: pick `ready-for-agent` issues, implement each with TDD, run feedback loops, commit, and update the issue. Repeat until the requested task count is reached or no tasks remain.

Repo conventions: `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`, `docs/agents/domain.md`.

## Task count

Read how many issues to complete from the user's message. **Default: 1.**

| User says                           | Tasks |
| ----------------------------------- | ----- |
| `/afk-agent`                        | 1     |
| `/afk-agent 3`                      | 3     |
| `run afk-agent for 2 tasks`         | 2     |
| `complete 5 ready-for-agent issues` | 5     |

Rules:

- Parse a positive integer from the invocation or message body.
- If multiple numbers appear, use the one closest to "task", "issue", or the skill name.
- If ambiguous or missing, use **1**.
- Cap at **5** unless the user explicitly requests more.
- Complete tasks **sequentially** — finish one issue (commit + issue update) before starting the next.

## Issues

Issues live as GitHub issues in this repo. See `docs/agents/issue-tracker.md` for `gh` CLI conventions.

At the start of context, list open issues with the `ready-for-agent` label:

```bash
gh issue list --state open --label ready-for-agent --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'
```

Work on `ready-for-agent` issues only — not `ready-for-human` (HITL) ones.

You've also been passed a file containing the last few commits. Review these to understand what work has been done.

If no `ready-for-agent` issues remain before the task count is met, output <promise>NO MORE TASKS</promise>.

## Task selection

For each iteration, pick the next task. Prioritize in this order:

1. Critical bugfixes
2. Development infrastructure

Getting development infrastructure like tests and types and dev scripts ready is an important precursor to building features.

3. Tracer bullets for new features

Tracer bullets are small slices of functionality that go through all layers of the system, allowing you to test and validate your approach early. This helps in identifying potential issues and ensures that the overall architecture is sound before investing significant time in development.

TL;DR - build a tiny, end-to-end slice of the feature first, then expand it out.

4. Polish and quick wins
5. Refactors

Skip issues blocked by open dependencies. Re-list issues after each completed task.

## Exploration

Before exploring the codebase, read `CONTEXT.md` for domain vocabulary and `docs/adr/` for decisions that touch the area you're working in. See `docs/agents/domain.md`.

Use the glossary terms (Session, Conversation, Agent, Edge, Handoff, Harness, Trace, etc.) — don't drift to synonyms the glossary avoids.

Then explore the repo.

## Implementation

Use the local `tdd` skill and red-green-refactor workflow to complete each task.

## Feedback loops

Before each commit, run the feedback loops:

- `bun run test` to run the tests
- `bun run lint` to run ESLint

## Commit

Make a git commit per completed task. The commit message must:

1. Include key decisions made
2. Include files changed
3. Blockers or notes for next iteration

This skill overrides the default "commit only when asked" rule — AFK runs always commit after a completed task.

## The issue

If the task is complete, close the GitHub issue with a summary comment:

```bash
gh issue close <number> --comment "..."
```

If the task is not complete, comment on the issue with what was done:

```bash
gh issue comment <number> --body "..."
```

## Final rules

- Work on at most the requested number of tasks (default **1**).
- One issue per iteration — no parallel tasks.
- Stop early when no eligible `ready-for-agent` issues remain.
