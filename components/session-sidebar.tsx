"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  createSession,
  deleteSession,
  fetchSessions,
} from "@/lib/sessions/api";
import type { Session } from "@/lib/sessions/types";

type SessionSidebarProps = {
  initialSessions: Session[];
  activeSessionId?: string;
};

export function SessionSidebar({
  initialSessions,
  activeSessionId,
}: SessionSidebarProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState(initialSessions);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function refreshSessions() {
    startTransition(async () => {
      try {
        setSessions(await fetchSessions());
        setError(null);
      } catch {
        setError("Could not refresh Sessions");
      }
    });
  }

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      return;
    }

    startTransition(async () => {
      try {
        const session = await createSession(trimmedName);
        setName("");
        setSessions((current) => [session, ...current]);
        setError(null);
        router.push(`/sessions/${session.id}`);
      } catch {
        setError("Could not create Session");
      }
    });
  }

  function handleDelete(sessionId: string) {
    startTransition(async () => {
      try {
        await deleteSession(sessionId);
        setSessions((current) =>
          current.filter((session) => session.id !== sessionId),
        );
        setError(null);

        if (activeSessionId === sessionId) {
          router.push("/");
        }
      } catch {
        setError("Could not delete Session");
      }
    });
  }

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="border-b border-zinc-200 px-4 py-5 dark:border-zinc-800">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
          Sessions
        </p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Persistent workspaces for your agent designs.
        </p>
      </div>

      <form onSubmit={handleCreate} className="space-y-3 border-b border-zinc-200 p-4 dark:border-zinc-800">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          New Session
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Research bots"
            className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </label>
        <button
          type="submit"
          disabled={isPending || !name.trim()}
          className="w-full rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Create Session
        </button>
      </form>

      {error ? (
        <p className="px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <div className="flex-1 overflow-y-auto p-2">
        {sessions.length === 0 ? (
          <p className="px-2 py-4 text-sm text-zinc-500">
            No Sessions yet. Create one to open a workspace.
          </p>
        ) : (
          <ul className="space-y-1">
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;

              return (
                <li
                  key={session.id}
                  className={`group flex items-center gap-2 rounded-lg px-2 py-2 ${
                    isActive
                      ? "bg-zinc-100 dark:bg-zinc-900"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                  }`}
                >
                  <Link
                    href={`/sessions/${session.id}`}
                    className="min-w-0 flex-1"
                  >
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {session.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {new Date(session.createdAt).toLocaleString()}
                    </p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(session.id)}
                    disabled={isPending}
                    className="rounded px-2 py-1 text-xs text-zinc-500 opacity-0 transition group-hover:opacity-100 hover:bg-zinc-200 hover:text-zinc-900 disabled:opacity-50 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    aria-label={`Delete ${session.name}`}
                  >
                    Delete
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
        <button
          type="button"
          onClick={refreshSessions}
          disabled={isPending}
          className="text-sm text-zinc-500 transition hover:text-zinc-800 disabled:opacity-50 dark:hover:text-zinc-300"
        >
          Refresh list
        </button>
      </div>
    </aside>
  );
}
