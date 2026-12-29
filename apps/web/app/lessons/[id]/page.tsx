import type { Catalogue, ComponentKind, LessonBlock, LlmTier } from "@lab/content";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Journey } from "@/components/lesson/Journey";
import { LessonCheck } from "@/components/lesson/LessonCheck";
import { OrderExercise } from "@/components/lesson/OrderExercise";
import { Header } from "@/components/shell/Header";
import { SkipLink } from "@/components/shell/SkipLink";
import { content, getLesson, learningPath } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";
import "./lesson.css";

type Props = { params: Promise<{ id: string }> };

/** One static page per file in content/lessons: a new lesson needs no code. */
export function generateStaticParams() {
  return content().lessons.map((l) => ({ id: l.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson((await params).id);
  return { title: lesson ? `${lesson.title} · ${SITE_NAME}` : SITE_NAME };
}

/** How long a component takes, so lessons and simulations always agree. */
function timeOf(catalogue: Catalogue, kind: ComponentKind, tier: LlmTier = "large"): number {
  const c = catalogue.components.find((x) => x.kind === kind)!;
  if (c.kind === "app") return c.baseLatencyMs;
  if (c.kind === "llm") return c.tiers[tier].latencyMs;
  if (c.kind === "vector") return c.retrievalMs;
  if (c.kind === "cache") return c.lookupMs;
  return "latencyMs" in c ? c.latencyMs : 0;
}

/** Names a beginner knows, for the parts whose catalogue name is a short technical one. */
const PLAIN: Partial<Record<ComponentKind, string>> = { client: "User", llm: "AI model" };

function Block({ block: b }: { block: LessonBlock }) {
  const { catalogue } = content();
  if (b.type === "journey") {
    const stops = b.stops.map((s) => {
      const c = catalogue.components.find((x) => x.kind === s.kind)!;
      return {
        name: PLAIN[s.kind] ?? c.name,
        icon: c.icon,
        title: s.title,
        text: s.text,
        ms: s.timed ? timeOf(catalogue, s.kind, s.tier) : 0,
      };
    });
    return (
      <Journey
        title={b.title}
        intro={b.intro}
        question={b.question}
        stops={stops}
        after={b.after}
      />
    );
  }
  if (b.type === "order") return <OrderExercise title={b.title} intro={b.intro} steps={b.steps} />;
  if (b.type === "words") {
    return (
      <section className="lesson-section">
        <h2>{b.title}</h2>
        <dl className="lesson-words">
          {b.words.map((w) => (
            <div key={w.word}>
              <dt>{w.word}</dt>
              <dd>{w.means}</dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }
  return (
    <section className="lesson-section">
      {b.title && <h2>{b.title}</h2>}
      {b.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </section>
  );
}

export default async function LessonPage({ params }: Props) {
  const lesson = getLesson((await params).id);
  if (!lesson) notFound();
  const path = learningPath();
  const item = path.find((p) => p.id === `lesson/${lesson.id}`)!;
  return (
    <>
      <SkipLink href="#main">Skip to the lesson</SkipLink>
      <Header />
      <main id="main" className="lesson">
        <Link href="/#path" className="lesson-back">
          ← Learning path
        </Link>
        <p className="lesson-meta">
          {item.levelLabel} · Lesson {lesson.order} · About {lesson.minutes} min
        </p>
        <h1>{lesson.title}</h1>
        <div className="lesson-goals">
          <b>After this lesson you can</b>
          <ul>
            {lesson.learn.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
        {lesson.blocks.map((b, i) => (
          <Block key={i} block={b} />
        ))}
        <LessonCheck item={item} path={path} questions={lesson.check} recap={lesson.recap} />
      </main>
    </>
  );
}
