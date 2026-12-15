import { ENGINE_VERSION } from "@lab/sim-engine";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
      <h1 className="text-4xl font-bold tracking-tight">AI System Design Lab</h1>
      <p className="text-base">
        Build an architecture, run it in a live simulation and get a scored design review.
      </p>
      <p className="text-sm">Release 0 in progress · engine v{ENGINE_VERSION}</p>
    </main>
  );
}
