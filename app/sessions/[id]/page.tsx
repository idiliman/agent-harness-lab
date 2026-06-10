import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { SessionWorkspace } from "@/components/session-workspace";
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
      <SessionWorkspace sessionId={session.id} sessionName={session.name} />
    </AppShell>
  );
}
