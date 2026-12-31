import Link from "next/link";

import { site } from "@content/site";
import { type Section, sectionHref } from "@/routing/site-urls";

const FOOTER_LINK_CLASS =
  "inline-flex min-h-11 items-center no-underline hover:text-foreground";

export function SiteFooter({
  section,
  year,
}: {
  section: Section | undefined;
  year: number;
}) {
  return (
    <footer className="site-footer border-line bg-background/85 border-t pt-5 pb-8 backdrop-blur-lg">
      <div className="page-column text-muted flex flex-wrap items-center justify-between gap-x-4 text-[0.85rem]">
        <span>
          © {year} {site.name} · {site.builtWith}
        </span>
        <span>
          <Link
            href={sectionHref("home", section, "/now")}
            className={FOOTER_LINK_CLASS}
          >
            /now
          </Link>
          {" · "}
          <Link
            href={sectionHref("home", section, "/uses")}
            className={FOOTER_LINK_CLASS}
          >
            /uses
          </Link>
          {" · "}
          <a
            href={sectionHref("blog", section, "/rss.xml")}
            className={FOOTER_LINK_CLASS}
          >
            RSS
          </a>
          {" · "}
          <a href={site.socials.github} className={FOOTER_LINK_CLASS}>
            GitHub
          </a>
        </span>
      </div>
    </footer>
  );
}
