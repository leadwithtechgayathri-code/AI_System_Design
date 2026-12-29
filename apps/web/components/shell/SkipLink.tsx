type Props = { href: string; children: string; onClick?: () => void };

export function SkipLink({ href, children, onClick }: Props) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-card focus:bg-surface focus:px-4 focus:py-3 focus:text-ink focus:shadow-lg"
    >
      {children}
    </a>
  );
}
