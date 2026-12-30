import { Callout } from "@/ui/Callout";

import { ArticleImage } from "./ArticleImage";
import { MermaidDiagram } from "./MermaidDiagram";

export type MdxComponents = Record<string, React.ComponentType<never>>;

/** Components every MDX file can use. Pages add their own, e.g. case-study diagrams. */
export const mdxComponents: MdxComponents = {
  Callout,
  MermaidDiagram,
  img: ArticleImage,
};
