/** A diagram drawn at build time by remarkMermaidDiagrams. Wide ones scroll inside their box. */
export function MermaidDiagram({ title, svg }: { title: string; svg: string }) {
  return (
    <figure className="article-figure">
      <div
        role="img"
        aria-label={title}
        // Lets keyboard users scroll a wide diagram.
        tabIndex={0}
        className="mermaid-diagram border-line rounded-lg border"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <figcaption>{title}</figcaption>
    </figure>
  );
}
