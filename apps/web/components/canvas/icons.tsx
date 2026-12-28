/** Component icons from the prototype, keyed by the catalogue's icon name. Decorative. */
const PATHS: Record<string, string> = {
  client: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>',
  app: '<rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/><path d="M8 7h.01M8 17h.01"/>',
  lb: '<circle cx="12" cy="5" r="2"/><path d="M12 7v5M5 19v-4h14v4M12 12v3"/>',
  cache: '<path d="M13 2L5 13h6l-1 9 8-11h-6z"/>',
  vector:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><circle cx="12" cy="8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="8" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="16" cy="12" r="1"/><circle cx="8" cy="16" r="1"/><circle cx="12" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',
  router:
    '<path d="M3 12h6M9 12c4 0 4-6 9-6M9 12c4 0 4 6 9 6"/><path d="M16 4l3 2-3 2M16 16l3 2-3 2"/>',
  llm: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
  guard: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  mon: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
};

export function ComponentIcon({
  name,
  className = "size-5",
}: {
  name: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: PATHS[name] ?? PATHS.app! }}
    />
  );
}
