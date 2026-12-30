import { projects } from "#site/content";
import { ProjectCard } from "@/projects/ProjectCard";
import { featuredProjects } from "@/projects/project-queries";
import { sectionHref } from "@/routing/site-urls";
import { MoreLink } from "@/ui/MoreLink";
import { PageSection } from "@/ui/PageSection";

import { StationSpot } from "./background/StationSpot";

export function FeaturedProjects() {
  return (
    <PageSection
      id="featured-projects"
      title="Featured projects"
      className="mt-36"
      isProminent
    >
      <div className="grid gap-12 sm:gap-20">
        {featuredProjects(projects).map((project) => (
          // Every second project has its station on the left, so the cable winds between them.
          <div
            key={project.slug}
            className="group/project grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_240px] sm:gap-8 sm:even:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16 lg:even:grid-cols-[400px_minmax(0,1fr)]"
          >
            <StationSpot
              kind={project.station}
              className="h-44 w-full sm:order-2 sm:group-even/project:order-none lg:h-60"
            />
            <ProjectCard
              project={project}
              href={sectionHref("projects", "home", `/${project.slug}`)}
              hasThumbnail={false}
            />
          </div>
        ))}
      </div>
      <MoreLink href={sectionHref("projects", "home")}>
        All projects on projects.moinb.dev →
      </MoreLink>
    </PageSection>
  );
}
