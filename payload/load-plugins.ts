import type { Plugin } from "./types";
import { plugins as manifestPlugins } from "./plugins.manifest";

/**
 * Plugins discovered at build time via plugins.manifest.ts (regenerated on each bundle).
 */
export function loadPlugins(): Plugin[] {
  return [...manifestPlugins].sort((a, b) => a.name.localeCompare(b.name));
}
