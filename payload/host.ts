import type { Plugin, PluginContext, RemissRegistry } from "./types";

const disposersByPlugin = new Map<string, Array<() => void>>();

function createContext(pluginName: string, logPrefix: string): PluginContext {
  const disposers: Array<() => void> = [];
  disposersByPlugin.set(pluginName, disposers);

  return {
    onDispose(fn) {
      disposers.push(fn);
    },
    observe(target, init, callback) {
      const obs = new MutationObserver(callback);
      obs.observe(target, init);
      disposers.push(() => obs.disconnect());
    },
    addStyle(css, id) {
      const styleId = id ?? `remiss-style-${pluginName}`;
      let el = document.getElementById(styleId) as HTMLStyleElement | null;
      if (!el) {
        el = document.createElement("style");
        el.id = styleId;
        (document.head ?? document.documentElement).appendChild(el);
      }
      el.textContent = css;
      disposers.push(() => el?.remove());
    },
    log(...args) {
      console.log(logPrefix, ...args);
    },
  };
}

function disposePlugin(name: string) {
  const list = disposersByPlugin.get(name);
  if (!list) return;
  for (let i = list.length - 1; i >= 0; i--) {
    try {
      list[i]!();
    } catch (e) {
      console.error(`[remiss:${name}] dispose error`, e);
    }
  }
  disposersByPlugin.delete(name);
}

/**
 * The persistent on-new-document inject runs at document-start, before
 * <head>/<body> exist. Wait until the DOM is usable before mounting plugins.
 */
function whenDomReady(): Promise<void> {
  if (document.body && document.head) return Promise.resolve();
  return new Promise((resolve) => {
    const ready = () => {
      if (!document.body || !document.head) return false;
      resolve();
      return true;
    };
    if (ready()) return;
    document.addEventListener("DOMContentLoaded", ready, { once: true });
    const id = setInterval(() => {
      if (ready()) clearInterval(id);
    }, 20);
  });
}

function ensureRegistry(hostVersion: string): RemissRegistry {
  if (!window.__REMISS__) {
    window.__REMISS__ = {
      hostVersion,
      plugins: {},
    };
  }
  const reg = window.__REMISS__;
  reg.hostVersion = hostVersion;
  return reg;
}

/**
 * Mount plugins into the Slack renderer. On hot-swap, runs prior cleanups
 * before calling setup again so observers/styles cannot leak.
 */
export async function mount(plugins: Plugin[], hostVersion: string): Promise<void> {
  await whenDomReady();

  const registry = ensureRegistry(hostVersion);
  const isHotSwap = Object.keys(registry.plugins).length > 0;

  if (isHotSwap) {
    console.log("[remiss] hot-swap — disposing previous plugin instances");
  }

  for (const plugin of plugins) {
    disposePlugin(plugin.name);
  }

  for (const plugin of plugins) {
    const tag = `[remiss:${plugin.name}]`;
    const ctx = createContext(plugin.name, tag);
    try {
      await plugin.setup(ctx);
      registry.plugins[plugin.name] = {
        version: plugin.version,
        mountedAt: Date.now(),
      };
      ctx.log(isHotSwap ? "reloaded" : "mounted");
    } catch (e) {
      console.error(tag, "setup failed", e);
      disposePlugin(plugin.name);
    }
  }

  if (!isHotSwap) {
    console.log(
      "%c remiss %c plugins on ",
      "background:#611f69;color:#fff;border-radius:3px 0 0 3px;padding:2px 4px;",
      "background:#1264a3;color:#fff;border-radius:0 3px 3px 0;padding:2px 4px;",
    );
  }
}
