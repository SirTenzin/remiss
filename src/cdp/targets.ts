export const DEBUG_PORT = 9222;
export const HOST = "127.0.0.1";

export interface CdpTarget {
  id: string;
  type: string;
  title: string;
  url: string;
  webSocketDebuggerUrl?: string;
}

export async function fetchTargets(): Promise<CdpTarget[]> {
  const res = await fetch(`http://${HOST}:${DEBUG_PORT}/json`);
  if (!res.ok) throw new Error(`/json returned ${res.status}`);
  return (await res.json()) as CdpTarget[];
}

/** Poll the debugger endpoint until a usable page target appears. */
export async function waitForPageTarget(timeoutMs = 20000): Promise<CdpTarget> {
  const deadline = Date.now() + timeoutMs;
  let lastErr: unknown;
  while (Date.now() < deadline) {
    try {
      const targets = await fetchTargets();
      const page = targets.find(
        (t) =>
          t.type === "page" &&
          t.webSocketDebuggerUrl &&
          !t.url.startsWith("devtools://") &&
          (t.url.includes("slack") ||
            t.url.startsWith("https://app.slack.com") ||
            t.url.startsWith("file://") ||
            t.title.length > 0),
      );
      if (page) return page;
    } catch (e) {
      lastErr = e;
    }
    await Bun.sleep(400);
  }
  throw new Error(
    `No Slack page target on :${DEBUG_PORT} within ${timeoutMs}ms` +
      (lastErr ? ` (last error: ${String(lastErr)})` : ""),
  );
}

/** Is something already listening on the debug port? */
export async function portIsLive(): Promise<boolean> {
  try {
    const res = await fetch(`http://${HOST}:${DEBUG_PORT}/json/version`, {
      signal: AbortSignal.timeout(600),
    });
    return res.ok;
  } catch {
    return false;
  }
}
