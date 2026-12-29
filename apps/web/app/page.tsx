import { ComponentIcon } from "@/components/canvas/icons";
import { HeroDiagram } from "@/components/home/HeroDiagram";
import { ProblemCard } from "@/components/home/ProblemCard";
import { StartButton } from "@/components/home/StartButton";
import { Header } from "@/components/shell/Header";
import { AUTHOR } from "@/lib/author";
import { content, learningPath } from "@/lib/content";
import "./home.css";

const HOW = [
  {
    title: "Brief",
    text: "Read a real situation: what the product does, what is going wrong, and the targets to meet.",
  },
  {
    title: "Design",
    text: "Change the architecture on a canvas. Add a part, connect it, swap a model.",
  },
  {
    title: "Simulate",
    text: "Run it and watch requests flow. See the speed, cost and errors your design gives.",
  },
  {
    title: "Review",
    text: "Submit it for a score out of 100, with what works, what is missing and what to try next.",
  },
];

export default function Home() {
  const { levels } = content().levels;
  const blocks = content().catalogue.components.filter((c) => c.kind !== "client");
  const path = learningPath();
  return (
    <>
      <Header />
      <main className="home">
        <section className="home-hero">
          <div className="home-wrap home-hero-grid">
            <div>
              <h1>Learn AI system design by fixing real designs</h1>
              <p>
                Take an AI product that is slow, costly or unreliable. Change its design, run it,
                and see at once whether it got better. You learn why each part is there.
              </p>
              <StartButton path={path} />
              <p className="home-small">
                Free for everyone. You need no experience, nothing to install and no sign-up.
              </p>
            </div>
            <HeroDiagram />
          </div>
        </section>

        <section className="home-wrap home-section" aria-labelledby="how-title">
          <h2 id="how-title">How each problem works</h2>
          <ol className="home-how">
            {HOW.map((s, i) => (
              <li key={s.title}>
                <span className="home-num" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="home-note">
            Stuck? Every problem has three hints and a guided run that plays the solution step by
            step.
          </p>
        </section>

        <section id="path" className="home-wrap home-section" aria-labelledby="path-title">
          <h2 id="path-title">Your learning path</h2>
          <p className="home-lead">
            Go from top to bottom. Each lesson prepares you for the problem after it. Your progress
            is saved in this browser.
          </p>
          <ol className="home-path">
            {levels.map((l) => {
              const here = path.filter((p) => p.level === l.id);
              const basics = l.id === "L0";
              return (
                <li key={l.id} className={here.length || basics ? "" : "is-soon"}>
                  <div className="home-level">
                    <span className="home-level-id">{l.id}</span>
                    <h3>{l.name}</h3>
                    <p>{l.goal}</p>
                  </div>
                  <div className="home-level-items">
                    {here.map((p) => (
                      <ProblemCard key={p.id} problem={p} path={path} />
                    ))}
                    {basics && (
                      <a href="#blocks" className="home-card">
                        <span className="home-card-title">Meet the building blocks</span>
                        <span className="home-card-meta">Reading · About 3 min</span>
                        <span className="block">
                          What each part of an AI product does, in plain words. Useful before your
                          first problem.
                        </span>
                      </a>
                    )}
                    {!here.length && !basics && (
                      <p className="home-soon">Coming later: these problems are being written.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section id="blocks" className="home-wrap home-section" aria-labelledby="blocks-title">
          <h2 id="blocks-title">The building blocks</h2>
          <p className="home-lead">
            Most AI products are made from these parts. You can open this guide inside every problem
            too.
          </p>
          <ul className="home-blocks">
            {blocks.map((c) => (
              <li key={c.kind}>
                <h3>
                  <span className="home-block-icon">
                    <ComponentIcon name={c.icon} />
                  </span>
                  {c.name}
                </h3>
                <p>{c.explain.does}</p>
                <p>
                  <b>Use it when:</b> {c.explain.useWhen}
                </p>
              </li>
            ))}
          </ul>
          <a href="#path" className="home-back">
            ↑ Back to the learning path
          </a>
        </section>
      </main>
      <footer className="home-footer">
        <div className="home-wrap">
          Built by <a href={AUTHOR.linkedin}>{AUTHOR.name}</a>. Costs, speeds and scores are
          simulated approximations for teaching.
        </div>
      </footer>
    </>
  );
}
