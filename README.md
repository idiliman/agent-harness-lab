# Agent Harness Lab

A visual playground for designing multi-agent systems: spawn Agents on a canvas, connect them with Handoff Edges, and run Conversations through a Harness that enforces limits, records Traces, and applies Guardrails.

Domain vocabulary lives in [`CONTEXT.md`](./CONTEXT.md). Architectural decisions are in [`docs/adr/`](./docs/adr/).

## Prerequisites

- [Bun](https://bun.sh/) 1.x
- [Vercel AI Gateway](https://vercel.com/docs/ai-gateway) API key
- [Upstash Redis](https://upstash.com/) REST credentials

## Setup

1. Install dependencies:

   ```bash
   bun install
   ```

2. Copy the environment template and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Purpose |
   | --- | --- |
   | `AI_GATEWAY_API_KEY` | Model access via Vercel AI Gateway |
   | `UPSTASH_REDIS_REST_URL` | Redis REST endpoint |
   | `UPSTASH_REDIS_REST_TOKEN` | Redis REST token |

3. Start the dev server:

   ```bash
   bun run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start Next.js dev server |
| `bun run build` | Production build |
| `bun run start` | Start production server |
| `bun run lint` | Run ESLint |
| `bun run test` | Run Vitest once |
| `bun run test:watch` | Run Vitest in watch mode |

## Stack

- **Framework**: Next.js App Router (TypeScript, Tailwind CSS)
- **Canvas**: React Flow (`@xyflow/react`) — added in a later slice
- **AI runtime**: Vercel AI SDK v5 + Vercel AI Gateway
- **Persistence**: Upstash Redis

## Issue tracker

Implementation work is tracked as GitHub issues. See the parent PRD issue for the full product spec.
