import type { ComponentKind, Lesson, LessonBlock } from "@lab/content";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Answers } from "@/components/lesson/Answers";
import { Compare } from "@/components/lesson/Compare";
import { Journey } from "@/components/lesson/Journey";
import { LessonCheck } from "@/components/lesson/LessonCheck";
import { OrderExercise } from "@/components/lesson/OrderExercise";
import { Header } from "@/components/shell/Header";
import { SkipLink } from "@/components/shell/SkipLink";
import { content, getLesson, getProblem, learningPath } from "@/lib/content";
import { measure, timeOf } from "@/lib/lesson-sim";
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

/** Names a beginner knows, for the parts whose catalogue name is a short technical one. */
const PLAIN: Partial<Record<ComponentKind, string>> = { client: "User", llm: "AI model" };

function Block({ block: b, lesson }: { block: LessonBlock; lesson: Lesson }) {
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
  if (b.type === "compare") {
    const problem = getProblem(lesson.problem!)!;
    const bar = (c: typeof b.base) => ({
      label: c.label,
      text: c.text,
      ...measure(catalogue, problem, b, c),
    });
    return (
      <Compare
        title={b.title}
        intro={b.intro}
        label={b.label}
        base={bar(b.base)}
        options={b.options.map(bar)}
        after={b.after}
      />
    );
  }
  if (b.type === "answers") return <Answers {...b} />;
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
          <Block key={i} block={b} lesson={lesson} />
        ))}
        <LessonCheck item={item} path={path} questions={lesson.check} recap={lesson.recap} />
      </main>
    </>
  );
}
