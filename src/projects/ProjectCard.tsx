import Link from "next/link";

import { TagList } from "@/ui/TagList";

import { ProjectThumbnail } from "./ProjectThumbnail";

type CardProject = { title: string; summary: string; stack: string[] };

export function ProjectCard({
  project,
  href,
  hasThumbnail = true,
}: {
  project: CardProject;
  href: string;
  hasThumbnail?: boolean;
}) {
  return (
    <article>
      <Link
        href={href}
        className={`border-line bg-surface/65 hover:border-accent grid gap-[18px] rounded-[10px] border no-underline backdrop-blur-md transition-[border-color,transform] duration-200 hover:-translate-y-0.5 ${
          hasThumbnail ? "p-4 sm:grid-cols-[150px_1fr]" : "p-6"
        }`}
      >
        {hasThumbnail && (
          <div className="max-sm:hidden">
            <ProjectThumbnail />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="text-[1.15rem]">{project.title}</h3>
          <p className="text-muted mt-1.5 mb-2.5 max-w-[65ch] text-[0.95rem]">
            {project.summary}
          </p>
          <TagList tags={project.stack} />
        </div>
      </Link>
    </article>
  );
}
