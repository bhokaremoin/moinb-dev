const DEVICE_IS_DARK = "(prefers-color-scheme: dark)";

/** The light theme shows the scene by day. Follows the same rules as the colours in globals.css. */
export function isDaytime(): boolean {
  const pickedTheme = document.documentElement.dataset.theme;
  if (pickedTheme) return pickedTheme === "light";
  return !window.matchMedia(DEVICE_IS_DARK).matches;
}

/** Calls `onChange` when the theme may have changed. Returns how to stop. */
export function watchDaylight(onChange: () => void): () => void {
  const device = window.matchMedia(DEVICE_IS_DARK);
  const pickedTheme = new MutationObserver(onChange);
  pickedTheme.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  device.addEventListener("change", onChange);
  return () => {
    pickedTheme.disconnect();
    device.removeEventListener("change", onChange);
  };
}
