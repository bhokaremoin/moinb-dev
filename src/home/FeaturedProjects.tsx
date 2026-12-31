import { projects } from "#site/content";
import { featuredProjects } from "@/projects/project-queries";
import {
  ProjectWithStation,
  stationSideAt,
} from "@/projects/ProjectWithStation";
import { sectionHref } from "@/routing/site-urls";
import { MoreLink } from "@/ui/MoreLink";
import { PageSection } from "@/ui/PageSection";

export function FeaturedProjects() {
  return (
    <PageSection
      id="featured-projects"
      title="Featured projects"
      className="mt-36"
      isProminent
    >
      <div className="grid gap-12 sm:gap-20">
        {featuredProjects(projects).map((project, position) => (
          <ProjectWithStation
            key={project.slug}
            project={project}
            href={sectionHref("projects", "home", `/${project.slug}`)}
            stationSide={stationSideAt(position)}
          />
        ))}
      </div>
      <MoreLink href={sectionHref("projects", "home")}>
        All projects on projects.moinb.dev →
      </MoreLink>
    </PageSection>
  );
}
