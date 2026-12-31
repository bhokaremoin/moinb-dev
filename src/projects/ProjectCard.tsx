import Link from "next/link";

import { TagList } from "@/ui/TagList";

type CardProject = { title: string; summary: string; stack: string[] };

export function ProjectCard({
  project,
  href,
}: {
  project: CardProject;
  href: string;
}) {
  return (
    <article>
      <Link
        href={href}
        className="border-line bg-surface/65 hover:border-accent block rounded-[10px] border p-6 no-underline backdrop-blur-md transition-[border-color,transform] duration-200 hover:-translate-y-0.5"
      >
        <h3 className="text-[1.15rem]">{project.title}</h3>
        <p className="text-muted mt-1.5 mb-2.5 max-w-[65ch] text-[0.95rem]">
          {project.summary}
        </p>
        <TagList tags={project.stack} />
      </Link>
    </article>
  );
}
