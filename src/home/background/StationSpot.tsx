import type { StationKind } from "./station-kinds";

/**
 * Keeps room in the page for a small 3D scene, which the background draws exactly here. Its size
 * sets the size of the scene; hide the spot and the scene is gone.
 */
export function StationSpot({
  kind,
  className,
}: {
  kind: StationKind;
  className: string;
}) {
  return <div aria-hidden="true" data-station={kind} className={className} />;
}
