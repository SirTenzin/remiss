/// <reference lib="dom" />

export interface PluginContext {
  /** Teardown callback; run in reverse order on hot-swap. */
  onDispose(fn: () => void): void;
  /** MutationObserver disconnected automatically on dispose. */
  observe(target: Node, init: MutationObserverInit, callback: MutationCallback): void;
  /** Injected <style>; removed automatically on dispose. */
  addStyle(css: string, id?: string): void;
  log(...args: unknown[]): void;
}

export interface Plugin {
  readonly name: string;
  readonly version?: string;
  setup(ctx: PluginContext): void | Promise<void>;
}

export interface RemissRegistry {
  hostVersion: string;
  plugins: Record<string, { version?: string; mountedAt: number }>;
}

declare global {
  interface Window {
    __REMISS__?: RemissRegistry;
  }
}
