/** The same sky as the 3D background, drawn with CSS and standing still: calm enough to read on. */
export function StillSky() {
  return (
    <div
      aria-hidden="true"
      data-testid="still-sky"
      className="plain-sky still-sky pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh overflow-hidden"
    />
  );
}
