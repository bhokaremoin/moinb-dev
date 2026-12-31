"use client";

import { useState } from "react";

import type { StationKind } from "@/background/station-kinds";
import { FilterChips } from "@/ui/FilterChips";

import { projectTypes } from "./project-queries";
import { ProjectWithStation, stationSideAt } from "./ProjectWithStation";

const ALL_TYPES = "All";

type FilterableProject = {
  slug: string;
  title: string;
  summary: string;
  type: string;
  stack: string[];
  station: StationKind;
  href: string;
};

/** Every card is server-rendered, so the list is complete before (or without) JavaScript. */
export function ProjectFilters({
  projects,
}: {
  projects: FilterableProject[];
}) {
  const [selectedType, setSelectedType] = useState(ALL_TYPES);

  const visibleProjects =
    selectedType === ALL_TYPES
      ? projects
      : projects.filter((project) => project.type === selectedType);

  return (
    <>
      <FilterChips
        label="Filter projects by type"
        options={[ALL_TYPES, ...projectTypes(projects)]}
        selected={selectedType}
        onSelect={setSelectedType}
      />
      <div className="mt-10 grid gap-12 sm:gap-20">
        {projects.map((project) => {
          const position = visibleProjects.indexOf(project);
          // Hidden, not removed: the background only knows the stations the page started with.
          return (
            <ProjectWithStation
              key={project.slug}
              project={project}
              href={project.href}
              stationSide={stationSideAt(position)}
              isHidden={position === -1}
            />
          );
        })}
      </div>
    </>
  );
}
