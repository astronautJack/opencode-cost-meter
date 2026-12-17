/**
 * The server half gives the package an id and makes OpenCode list it as an
 * active plugin. All work happens in the desktop GUI plugin under `gui/`.
 *
 * This object is the shape `Plugin.define` returns, kept dependency-free so a
 * Git install needs no build step and no runtime packages.
 */
const plugin = {
  id: "opencode-cost-meter",
  setup() {},
}

export default plugin
