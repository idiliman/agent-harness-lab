import { SessionSidebar } from "@/components/session-sidebar";
import type { Session } from "@/lib/sessions/types";

type AppShellProps = {
  sessions: Session[];
  activeSessionId?: string;
  children: React.ReactNode;
};

export function AppShell({
  sessions,
  activeSessionId,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-full flex-1">
      <SessionSidebar
        initialSessions={sessions}
        activeSessionId={activeSessionId}
      />
      <div className="flex min-h-full flex-1 flex-col">{children}</div>
    </div>
  );
}
