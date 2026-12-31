import type { StationKind } from "@/background/station-kinds";
import { StationSpot } from "@/background/StationSpot";

import { ProjectCard } from "./ProjectCard";

type StationProject = {
  title: string;
  summary: string;
  stack: string[];
  station: StationKind;
};

const ROW_CLASS = "grid items-center gap-5 sm:gap-8 lg:gap-16";
const COLUMNS = {
  left: "sm:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[400px_minmax(0,1fr)]",
  right:
    "sm:grid-cols-[minmax(0,1fr)_240px] lg:grid-cols-[minmax(0,1fr)_400px]",
};

/** Stations alternate between the sides of the page, so the cable winds between the projects. */
export function stationSideAt(position: number): "left" | "right" {
  return position % 2 === 0 ? "right" : "left";
}

/** A project's card with its small 3D scene beside it; on phones the scene is above the card. */
export function ProjectWithStation({
  project,
  href,
  stationSide,
  isHidden = false,
}: {
  project: StationProject;
  href: string;
  stationSide: "left" | "right";
  isHidden?: boolean;
}) {
  return (
    <div hidden={isHidden} className={`${ROW_CLASS} ${COLUMNS[stationSide]}`}>
      <StationSpot
        kind={project.station}
        className={`h-44 w-full lg:h-60 ${stationSide === "right" ? "sm:order-2" : ""}`}
      />
      <ProjectCard project={project} href={href} />
    </div>
  );
}
