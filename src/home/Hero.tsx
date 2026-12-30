import { site } from "@content/site";
import { sectionHref } from "@/routing/site-urls";
import { ButtonLink } from "@/ui/ButtonLink";

import { HeroMiniature } from "./miniature/HeroMiniature";

export function Hero() {
  return (
    <div className="grid items-center gap-8 lg:min-h-[calc(100svh-190px)] lg:grid-cols-[minmax(0,1fr)_520px]">
      <div>
        <p className="text-muted mb-5 inline-flex items-center gap-2 font-mono text-[0.8rem]">
          <span
            aria-hidden="true"
            className="bg-status size-2 rounded-full shadow-[0_0_0_4px_color-mix(in_srgb,var(--status)_20%,transparent)]"
          />
          {site.status} · {site.location}
        </p>
        <h1 className="text-[clamp(2rem,6vw,3rem)] font-bold tracking-[-0.02em]">
          {site.headline.before}
          <em className="text-accent not-italic">{site.headline.emphasis}</em>
          {site.headline.after}
        </h1>
        <p className="text-muted mt-[18px] max-w-[56ch] text-[1.1rem]">
          {site.intro}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href={sectionHref("projects", "home")} variant="primary">
            See my work →
          </ButtonLink>
          <ButtonLink href={site.resumeUrl}>Résumé (PDF)</ButtonLink>
          <ButtonLink href="#contact">Get in touch</ButtonLink>
        </div>
      </div>
      <div className="relative">
        <HeroMiniature greeting={site.greeting} />
        <span
          data-cable-start
          aria-hidden="true"
          className="absolute bottom-[15%] left-1/2"
        />
      </div>
    </div>
  );
}
