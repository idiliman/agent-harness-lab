import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getSession, listSessions } from "@/lib/sessions/server";

export const dynamic = "force-dynamic";

type SessionPageProps = {
  params: Promise<{ id: string }>;
};

export default async function SessionPage({ params }: SessionPageProps) {
  const { id } = await params;
  const [sessions, session] = await Promise.all([
    listSessions(),
    getSession(id),
  ]);

  if (!session) {
    notFound();
  }

  return (
    <AppShell sessions={sessions} activeSessionId={session.id}>
      <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">
        <header className="border-b border-zinc-200 bg-white px-6 py-4 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
            Session workspace
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-950 dark:text-zinc-50">
            {session.name}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Canvas and Conversation UI arrive in later slices. This workspace
            persists your Session metadata in Redis.
          </p>
        </header>
        <div className="flex flex-1 items-center justify-center px-6 py-16">
          <p className="max-w-lg text-center text-sm text-zinc-500">
            Entry Agent is not configured yet. The next slices add the canvas,
            Agent nodes, and Handoff Edges.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
