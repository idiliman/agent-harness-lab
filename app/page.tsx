import { AppShell } from "@/components/app-shell";
import { listSessions } from "@/lib/sessions/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const sessions = await listSessions();

  return (
    <AppShell sessions={sessions}>
      <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-24 font-sans dark:bg-black">
        <main className="flex w-full max-w-2xl flex-col gap-6 text-center sm:text-left">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">
            Agent Harness Lab
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Choose or create a Session
          </h1>
          <p className="max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Sessions are persistent workspaces for designing Agents on a canvas,
            connecting Handoff Edges, and running Conversations with Harness
            limits and Trace replay.
          </p>
        </main>
      </div>
    </AppShell>
  );
}
