import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { AuthorRibbon } from "./AuthorRibbon";
import { ProgressSteps } from "./ProgressSteps";
import type { ReactNode } from "react";
import type { StepId } from "./steps";
import { ThemeToggle } from "./ThemeToggle";

function Logo() {
  return (
    <svg
      viewBox="0 0 26 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
      className="size-[26px] flex-none"
    >
      <rect x="2" y="9" width="7" height="8" rx="2" />
      <rect x="17" y="3" width="7" height="8" rx="2" />
      <rect x="17" y="15" width="7" height="8" rx="2" />
      <path d="M9 13h4m0 0V7h4m-4 6v6h4" />
    </svg>
  );
}

/**
 * Site header: logo, problem steps (only with `step` or `progress`), theme switch and the author
 * ribbon. On narrow screens the ribbon moves up beside the logo, so it stays at the top right.
 */
export function Header({ step, progress }: { step?: StepId; progress?: ReactNode }) {
  const steps = progress ?? (step && <ProgressSteps current={step} />);
  return (
    <header className="flex flex-wrap items-center gap-x-2 gap-y-1 split:gap-x-6 bg-head px-[max(2vw,16px)] py-1.5 text-on-head">
      <Link
        href="/"
        className="flex min-h-11 min-w-0 flex-1 basis-0 items-center gap-2.5 font-display split:flex-none split:basis-auto text-base font-bold focus-visible:outline-on-head split:text-lg"
      >
        <Logo />
        {/* Takes the room the ribbon leaves and wraps, so the ribbon never drops to a new row. */}
        <span className="max-w-[17ch] leading-tight min-[1300px]:max-w-none">{SITE_NAME}</span>
        <span className="sr-only"> home</span>
      </Link>
      {steps && (
        <nav aria-label="Problem steps" className="order-2 split:order-none split:ml-auto">
          {steps}
        </nav>
      )}
      <div className={`order-3 split:order-none ${steps ? "" : "split:ml-auto"}`}>
        <ThemeToggle />
      </div>
      <div className="order-1 ml-auto split:order-none split:ml-0">
        <AuthorRibbon />
      </div>
      {/* Narrow screens: ends the first row after the ribbon (the margin cancels the extra row gap). */}
      <span aria-hidden="true" className="order-1 -mt-1 h-0 basis-full split:hidden" />
    </header>
  );
}
