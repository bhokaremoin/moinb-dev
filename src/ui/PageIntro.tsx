/** The eyebrow, title and one-line intro that open every index page. */
export function PageIntro({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro: string;
}) {
  return (
    <header>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="text-[clamp(2rem,6vw,3rem)] font-bold tracking-[-0.02em]">
        {title}
      </h1>
      <p className="text-muted mt-3 max-w-[65ch]">{intro}</p>
    </header>
  );
}
