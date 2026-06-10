import { NextResponse } from "next/server";
import { createSessionRepository } from "@/lib/sessions/service";

export async function GET() {
  try {
    const repository = createSessionRepository();
    const sessions = await repository.list();
    return NextResponse.json({ sessions });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list Sessions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { name?: string };
    const name = body.name?.trim();

    if (!name) {
      return NextResponse.json(
        { error: "Session name is required" },
        { status: 400 },
      );
    }

    const repository = createSessionRepository();
    const session = await repository.create({ name });
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create Session";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
