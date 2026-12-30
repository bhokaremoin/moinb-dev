import type { Metadata } from "next";

import { projects } from "#site/content";
import { CableStart } from "@/background/CableStart";
import { PageBackground } from "@/background/PageBackground";
import { ProjectArchive } from "@/projects/ProjectArchive";
import { ProjectFilters } from "@/projects/ProjectFilters";
import { caseStudies } from "@/projects/project-queries";
import { sectionPath } from "@/routing/site-urls";
import { PageIntro } from "@/ui/PageIntro";
import { PageSection } from "@/ui/PageSection";

import { pageMetadata } from "@/seo/page-metadata";

const INTRO =
  "Case studies of my best work, plus an archive of everything else.";

export const metadata: Metadata = pageMetadata({
  section: "projects",
  path: "/",
  title: "Projects",
  description: INTRO,
});

export default function ProjectsPage() {
  const cards = caseStudies(projects).map((project) => ({
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    type: project.type,
    stack: project.stack,
    station: project.station,
    href: sectionPath("projects", `/${project.slug}`),
  }));

  return (
    <PageBackground>
      <CableStart className="top-0 right-0 sm:right-[18%] lg:right-[34%]" />
      <PageIntro eyebrow="Projects" title="Things I've built" intro={INTRO} />
      <section aria-labelledby="case-studies-heading">
        <h2 id="case-studies-heading" className="sr-only">
          Case studies
        </h2>
        <ProjectFilters projects={cards} />
      </section>
      <PageSection id="archive" title="Archive" className="mt-28" isProminent>
        <ProjectArchive projects={projects} />
      </PageSection>
    </PageBackground>
  );
}
