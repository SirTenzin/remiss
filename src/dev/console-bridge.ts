import type { CdpSession } from "../cdp/session";

interface RemoteObject {
  type?: string;
  value?: unknown;
  description?: string;
  className?: string;
  preview?: { properties?: Array<{ name: string; value?: RemoteObject }> };
}

interface ConsoleAPICalledParams {
  type: string;
  args?: RemoteObject[];
  timestamp?: number;
}

const FORWARD_PREFIXES = ["[remiss", "remiss:", "[discovery]"];

function formatArg(arg: RemoteObject): string {
  if (arg.type === "string" && arg.value != null) return String(arg.value);
  if (arg.type === "number" || arg.type === "boolean") return String(arg.value);
  if (arg.description) return arg.description;
  if (arg.preview?.properties?.length) {
    const inner = arg.preview.properties
      .map((p) => `${p.name}: ${formatArg(p.value ?? {})}`)
      .join(", ");
    return `{ ${inner} }`;
  }
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

function shouldForward(parts: string[]): boolean {
  const head = parts.join(" ");
  return FORWARD_PREFIXES.some((p) => head.includes(p));
}

function printToTerminal(type: string, parts: string[]) {
  const line = parts.join(" ");
  switch (type) {
    case "error":
      console.error(line);
      break;
    case "warning":
    case "warn":
      console.warn(line);
      break;
    default:
      console.log(line);
  }
}

/**
 * Mirror Slack renderer console.log (remiss plugins) into the bun dev terminal.
 */
export async function attachRendererConsoleBridge(session: CdpSession): Promise<() => void> {
  await session.send("Runtime.enable");

  const off = session.on("Runtime.consoleAPICalled", (params) => {
    const p = params as unknown as ConsoleAPICalledParams;
    const parts = (p.args ?? []).map(formatArg);
    if (!shouldForward(parts)) return;
    printToTerminal(p.type ?? "log", parts);
  });

  console.log("[remiss] Renderer console bridge on.");
  return off;
}
