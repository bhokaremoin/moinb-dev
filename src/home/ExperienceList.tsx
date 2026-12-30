import { site } from "@content/site";
import { MoreLink } from "@/ui/MoreLink";
import { PageSection } from "@/ui/PageSection";
import { TagList } from "@/ui/TagList";

import { StationSpot } from "@/background/StationSpot";

export function ExperienceList() {
  return (
    <PageSection id="about" title="Experience" className="mt-28" isProminent>
      <div className="grid gap-12">
        {site.experience.map((entry) => (
          <div
            key={`${entry.company}-${entry.period}`}
            className="relative grid gap-x-4 gap-y-3 sm:grid-cols-[120px_1fr_120px] lg:grid-cols-[120px_1fr_160px]"
          >
            <span className="text-muted font-mono text-[0.8rem]">
              {entry.period}
            </span>
            <div className="min-w-0">
              <h3 className="font-sans text-[1.1rem] font-semibold max-sm:pr-24">
                {entry.role} · {entry.company}
              </h3>
              <p className="text-muted mt-1.5 mb-2.5 max-w-[65ch]">
                {entry.impact}
              </p>
              <TagList tags={entry.tags} />
            </div>
            <StationSpot
              kind={entry.station}
              className="h-[76px] w-[88px] max-sm:absolute max-sm:-top-3 max-sm:right-0 sm:h-[110px] sm:w-full lg:h-[130px]"
            />
          </div>
        ))}
      </div>
      <MoreLink href={site.resumeUrl}>View full résumé →</MoreLink>
    </PageSection>
  );
}
