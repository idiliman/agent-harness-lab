export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-24 font-sans dark:bg-black">
      <main className="flex w-full max-w-2xl flex-col gap-6 text-center sm:text-left">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">
          Agent Harness Lab
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Visual multi-agent playground
        </h1>
        <p className="max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          Create Sessions, design Agents on a canvas, connect Handoff Edges,
          and run Conversations with limits, Guardrails, and Trace replay.
        </p>
        <p className="text-sm text-zinc-500 dark:text-zinc-500">
          Copy <code className="font-mono">.env.example</code> to{" "}
          <code className="font-mono">.env.local</code> and run{" "}
          <code className="font-mono">bun run dev</code> to get started.
        </p>
      </main>
    </div>
  );
}
