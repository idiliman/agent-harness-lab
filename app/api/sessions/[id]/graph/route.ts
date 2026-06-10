import { NextResponse } from "next/server";
import { createGraphRepository } from "@/lib/graph/service";
import type { SessionGraph } from "@/lib/graph/types";
import { createSessionRepository } from "@/lib/sessions/service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const sessions = createSessionRepository();
    const session = await sessions.getById(id);

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const graph = await createGraphRepository().get(id);
    return NextResponse.json({ graph, entryAgentId: session.entryAgentId });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load graph";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const sessions = createSessionRepository();
    const session = await sessions.getById(id);

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const body = (await request.json()) as {
      graph?: SessionGraph;
      entryAgentId?: string | null;
    };

    if (!body.graph) {
      return NextResponse.json({ error: "Graph is required" }, { status: 400 });
    }

    await createGraphRepository().save(id, body.graph);

    if (body.entryAgentId !== undefined) {
      await sessions.update(id, { entryAgentId: body.entryAgentId });
    }

    const updatedSession = await sessions.getById(id);
    return NextResponse.json({
      graph: body.graph,
      entryAgentId: updatedSession?.entryAgentId ?? null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save graph";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
