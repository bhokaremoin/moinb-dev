const SOFTWARE_RENDERERS = /SwiftShader|llvmpipe|Basic Render/i;

/** Without a usable graphics card the browser draws WebGL on the processor, many times slower. */
export function drawsWithoutGraphicsCard(): boolean {
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (context === null) return true;

  // Some browsers draw in software without reporting the caveat.
  const names = context.getExtension("WEBGL_debug_renderer_info");
  const rendererName = names
    ? String(context.getParameter(names.UNMASKED_RENDERER_WEBGL))
    : "";
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return SOFTWARE_RENDERERS.test(rendererName);
}
