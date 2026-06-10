import { NextResponse } from "next/server";
import { createTraceRepository } from "@/lib/trace/service";
import { createConversationRepository } from "@/lib/conversations/service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const conversations = createConversationRepository();
    const conversation = await conversations.getById(id);

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const events = await createTraceRepository().list(id);
    return NextResponse.json({ events });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load Trace";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
