import { site } from "@content/site";
import { ButtonLink } from "@/ui/ButtonLink";
import { CopyButton } from "@/ui/CopyButton";

import { StationSpot } from "./background/StationSpot";

export function ContactBox() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="mt-36 mb-24 grid items-center gap-8 sm:grid-cols-[minmax(0,1fr)_200px] lg:mt-52 lg:grid-cols-[minmax(0,600px)_1fr] lg:gap-16"
    >
      <StationSpot
        kind="launch"
        className="h-52 w-full sm:order-2 sm:h-64 lg:h-72"
      />
      <div className="border-line bg-surface/65 rounded-xl border p-7 backdrop-blur-md lg:p-9">
        <h2 id="contact-heading" className="text-[1.8rem] font-semibold">
          {site.contact.heading}
        </h2>
        <p className="text-muted max-w-[65ch]">{site.contact.body}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <a
            href={`mailto:${site.email}`}
            className="bg-code rounded-md px-3 py-2 font-mono no-underline select-all"
          >
            {site.email}
          </a>
          <CopyButton text={site.email} label="Copy email" />
          <ButtonLink href={site.socials.linkedin}>LinkedIn</ButtonLink>
        </div>
      </div>
    </section>
  );
}
