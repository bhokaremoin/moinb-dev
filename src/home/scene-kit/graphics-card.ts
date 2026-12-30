/** Without a usable graphics card the browser draws WebGL on the processor, many times slower. */
export function drawsWithoutGraphicsCard(): boolean {
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context === null;
}
