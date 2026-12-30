/** A labelled page region. Its heading is a small uppercase "eyebrow", or large if `isProminent`. */
export function PageSection({
  id,
  title,
  className = "mt-16",
  isProminent = false,
  children,
}: {
  id: string;
  title: string;
  className?: string;
  isProminent?: boolean;
  children: React.ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className={className}>
      <h2
        id={headingId}
        className={isProminent ? "section-heading" : "eyebrow"}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
