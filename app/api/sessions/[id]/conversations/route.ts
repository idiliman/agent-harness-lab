import { NextResponse } from "next/server";
import { createConversationRepository } from "@/lib/conversations/service";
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

    const conversations = await createConversationRepository().listBySession(id);
    return NextResponse.json({ conversations });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list Conversations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const sessions = createSessionRepository();
    const session = await sessions.getById(id);

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (!session.entryAgentId) {
      return NextResponse.json(
        { error: "Set an Entry Agent before starting a Conversation" },
        { status: 400 },
      );
    }

    const conversation = await createConversationRepository().create(
      id,
      session.entryAgentId,
    );

    return NextResponse.json({ conversation }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create Conversation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
