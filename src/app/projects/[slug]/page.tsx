import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { projects } from "#site/content";
import { CableStart } from "@/background/CableStart";
import { PageBackground } from "@/background/PageBackground";
import { StationSpot } from "@/background/StationSpot";
import { adjacentItems } from "@/content/adjacent-items";
import { MdxContent } from "@/content/MdxContent";
import { ArchitectureDiagram } from "@/projects/ArchitectureDiagram";
import { FactsGrid } from "@/projects/FactsGrid";
import { MetricCards } from "@/projects/MetricCards";
import { caseStudies } from "@/projects/project-queries";
import { sectionPath } from "@/routing/site-urls";
import { pageMetadata } from "@/seo/page-metadata";
import { BackLink } from "@/ui/BackLink";
import { ButtonLink } from "@/ui/ButtonLink";
import { PrevNextLinks } from "@/ui/PrevNextLinks";

// Every real slug is prerendered by generateStaticParams; only unknown slugs reach the
// request-time fallback, which renders a 404, so blocking on params there is fine.
export const instant = false;

export function generateStaticParams() {
  return caseStudies(projects).map((project) => ({ slug: project.slug }));
}

function findCaseStudy(slug: string) {
  return caseStudies(projects).find((study) => study.slug === slug);
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = findCaseStudy(slug);
  if (!project) {
    return {};
  }
  return pageMetadata({
    section: "projects",
    path: `/${slug}`,
    title: project.title,
    description: project.summary,
    ogImagePath: `/${slug}/og.png`,
  });
}

export default async function CaseStudyPage({
  params,
}: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const studies = caseStudies(projects);
  const project = findCaseStudy(slug);
  if (!project) {
    notFound();
  }

  const { previous, next } = adjacentItems(studies, slug);
  const caseStudyLink = (
    title: string,
    neighbourSlug: string,
    label: string,
  ) => ({
    label,
    title,
    href: sectionPath("projects", `/${neighbourSlug}`),
  });

  return (
    <PageBackground>
      <article>
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
          <div>
            <BackLink href={sectionPath("projects")}>← All projects</BackLink>
            <h1 className="mt-4 text-[clamp(1.9rem,5vw,2.6rem)] font-bold tracking-[-0.02em]">
              {project.tagline
                ? `${project.title}: ${project.tagline}`
                : project.title}
            </h1>
            <p className="text-muted mt-3 max-w-[65ch] text-[1.08rem]">
              {project.summary}
            </p>
            {(project.liveUrl || project.repoUrl) && (
              <div className="mt-7 flex flex-wrap gap-3">
                {project.liveUrl && (
                  <ButtonLink href={project.liveUrl} variant="primary">
                    Live site ↗
                  </ButtonLink>
                )}
                {project.repoUrl && (
                  <ButtonLink href={project.repoUrl}>Source code ↗</ButtonLink>
                )}
              </div>
            )}
          </div>
          <div className="relative">
            <StationSpot
              kind={project.station}
              className="h-52 w-full lg:h-72"
            />
            {/* Outside the window, so the cable comes in from its right edge. */}
            <CableStart className="top-2/3 left-[calc(100%+30vw)]" />
          </div>
        </div>
        <FactsGrid project={project} />
        <div className="article-prose border-line bg-surface/75 mt-7 rounded-xl border px-5 pb-8 backdrop-blur-md sm:px-8">
          <MdxContent
            code={project.content}
            components={{
              ArchitectureDiagram: () => (
                <ArchitectureDiagram nodes={project.architecture} />
              ),
              MetricCards: () => <MetricCards metrics={project.metrics} />,
            }}
          />
        </div>
        <PrevNextLinks
          previous={
            previous && caseStudyLink(previous.title, previous.slug, "Previous")
          }
          next={next && caseStudyLink(next.title, next.slug, "Next")}
        />
      </article>
    </PageBackground>
  );
}
