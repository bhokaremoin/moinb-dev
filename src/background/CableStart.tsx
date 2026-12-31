/** Where the background's cable starts. A page with a `PageBackground` has exactly one. */
export function CableStart({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      data-cable-start
      className={`absolute ${className}`}
    />
  );
}
