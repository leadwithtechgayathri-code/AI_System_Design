import Link from "next/link";
import { Header } from "@/components/shell/Header";
import { content, levelLabel } from "@/lib/content";

export default function Home() {
  const { problems } = content();
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-4xl font-bold text-brand">AI System Design Lab</h1>
        <p className="mt-3 text-quiet">
          Build an architecture, run it in a live simulation and get a scored design review.
        </p>
        <h2 className="mt-10 text-xl font-bold">Problems</h2>
        <ul className="mt-4 grid gap-3 p-0">
          {problems.map((p) => (
            <li key={p.id} className="list-none">
              <Link
                href={`/problems/${p.id}`}
                className="block min-h-11 rounded-panel border border-line bg-surface px-5 py-4 hover:border-brand"
              >
                <span className="font-display text-lg font-bold text-brand">{p.title}</span>
                <span className="mt-1 block text-sm text-quiet">
                  {levelLabel(p.level)} · {p.type} · About {p.minutes} min
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
