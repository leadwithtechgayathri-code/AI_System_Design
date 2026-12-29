import { AUTHOR } from "@/lib/author";

/**
 * Ribbon at the top right with the author's name, linking to their LinkedIn profile.
 * The notched shape is on the inner element, so it never clips the link's focus ring.
 */
export function AuthorRibbon() {
  return (
    <a
      href={AUTHOR.linkedin}
      target="_blank"
      rel="noopener noreferrer"
      className="group -mr-[max(2vw,16px)] ml-auto flex min-h-11 items-center focus-visible:outline-on-head focus-visible:-outline-offset-2 split:ml-0"
    >
      <span className="flex items-center gap-1.5 bg-on-head py-2 pr-2.5 pl-4 text-[13px] font-semibold whitespace-nowrap text-head split:pr-3 split:pl-5 split:text-sm [clip-path:polygon(0_0,100%_0,100%_100%,0_100%,10px_50%)]">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] flex-none">
          <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" />
          <g fill="none" stroke="var(--on-head)" strokeWidth="2.4">
            <path d="M7.2 10v7.5M11.4 17.5V10M11.4 13.6c0-4.4 5.6-4.4 5.6 0v3.9" />
          </g>
          <circle cx="7.2" cy="6.9" r="1.4" fill="var(--on-head)" />
        </svg>
        <span className="group-hover:underline">{AUTHOR.name}</span>
        <span className="sr-only"> on LinkedIn (opens in a new tab)</span>
      </span>
    </a>
  );
}
