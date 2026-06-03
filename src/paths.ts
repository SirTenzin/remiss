import { homedir } from "node:os";
import { existsSync } from "node:fs";
import { join } from "node:path";

function xdg(envVar: string, fallback: string): string {
  const v = process.env[envVar];
  if (v && v.trim().length > 0) return v;
  return join(homedir(), fallback);
}

function dataFallback(): string {
  if (process.platform === "win32") return join("AppData", "Local");
  return join(".local", "share");
}

function configFallback(): string {
  if (process.platform === "win32") return join("AppData", "Roaming");
  return ".config";
}

const APP = "remiss";

export const dataHome = join(xdg("XDG_DATA_HOME", dataFallback()), APP);

export const configHome = join(xdg("XDG_CONFIG_HOME", configFallback()), APP);

export const payloadDir = join(dataHome, "payload");

function resolveSlackBinary(): string {
  if (process.platform === "win32") {
    const local = process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local");
    const candidates = [
      join(local, "slack", "slack.exe"),
      join(local, "Programs", "slack", "Slack.exe"),
    ];
    return candidates.find((path) => existsSync(path)) ?? candidates[0]!;
  }

  return "/Applications/Slack.app/Contents/MacOS/Slack";
}

export const slack = {
  binary: resolveSlackBinary(),
};
