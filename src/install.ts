import { existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { buildPayload } from "./build";
import { dataHome } from "./paths";

const LABEL = "com.remiss.agent";
const WINDOWS_TASK_NAME = "Remiss Agent";
const ENTRY_PATH = join(import.meta.dir, "..", "index.ts");
const BUN_PATH = process.execPath;

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function launchAgentPath(): string {
  return join(homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);
}

function macLaunchAgentPlist(): string {
  const logPath = join(dataHome, "agent.log");
  const errPath = join(dataHome, "agent.err.log");

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${xmlEscape(BUN_PATH)}</string>
    <string>${xmlEscape(ENTRY_PATH)}</string>
    <string>agent</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${xmlEscape(logPath)}</string>
  <key>StandardErrorPath</key>
  <string>${xmlEscape(errPath)}</string>
</dict>
</plist>
`;
}

async function installMacAgent(): Promise<void> {
  const plistPath = launchAgentPath();
  mkdirSync(dataHome, { recursive: true });
  mkdirSync(join(homedir(), "Library", "LaunchAgents"), { recursive: true });
  writeFileSync(plistPath, macLaunchAgentPlist());

  const uid = typeof process.getuid === "function" ? process.getuid() : undefined;
  const domain = uid == null ? "gui/$(id -u)" : `gui/${uid}`;
  await Bun.$`launchctl bootout ${domain} ${plistPath}`.nothrow().quiet();
  const result = await Bun.$`launchctl bootstrap ${domain} ${plistPath}`.nothrow();
  if (result.exitCode !== 0) {
    throw new Error(`launchctl bootstrap failed: ${result.stderr.toString().trim()}`);
  }
  console.log("[remiss] Installed LaunchAgent:", plistPath);
}

async function uninstallMacAgent(): Promise<void> {
  const plistPath = launchAgentPath();
  const uid = typeof process.getuid === "function" ? process.getuid() : undefined;
  const domain = uid == null ? "gui/$(id -u)" : `gui/${uid}`;
  await Bun.$`launchctl bootout ${domain} ${plistPath}`.nothrow().quiet();
  if (existsSync(plistPath)) unlinkSync(plistPath);
  console.log("[remiss] Removed LaunchAgent.");
}

function windowsTaskCommand(): string {
  return `\"${BUN_PATH}\" \"${ENTRY_PATH}\" agent`;
}

async function installWindowsAgent(): Promise<void> {
  mkdirSync(dataHome, { recursive: true });
  const result = await Bun.$`schtasks /Create /TN ${WINDOWS_TASK_NAME} /SC ONLOGON /TR ${windowsTaskCommand()} /F`.nothrow();
  if (result.exitCode !== 0) {
    throw new Error(`schtasks create failed: ${result.stderr.toString().trim()}`);
  }

  await Bun.$`schtasks /Run /TN ${WINDOWS_TASK_NAME}`.nothrow().quiet();
  console.log("[remiss] Installed scheduled task:", WINDOWS_TASK_NAME);
}

async function uninstallWindowsAgent(): Promise<void> {
  await Bun.$`schtasks /End /TN ${WINDOWS_TASK_NAME}`.nothrow().quiet();
  await Bun.$`schtasks /Delete /TN ${WINDOWS_TASK_NAME} /F`.nothrow().quiet();
  console.log("[remiss] Removed scheduled task.");
}

async function installAgent(): Promise<void> {
  if (process.platform === "darwin") {
    await installMacAgent();
    return;
  }
  if (process.platform === "win32") {
    await installWindowsAgent();
    return;
  }
  throw new Error(`Unsupported platform: ${process.platform}`);
}

async function uninstallAgent(): Promise<void> {
  if (process.platform === "darwin") {
    await uninstallMacAgent();
    return;
  }
  if (process.platform === "win32") {
    await uninstallWindowsAgent();
    return;
  }
  throw new Error(`Unsupported platform: ${process.platform}`);
}

export async function install(): Promise<void> {
  console.log("[remiss] Building payload...");
  await buildPayload();

  await installAgent();
  console.log("[remiss] Install complete. The Remiss agent is running now and will also run at login.");
}

export async function uninstall(): Promise<void> {
  await uninstallAgent();
  console.log("[remiss] Uninstall complete. Slack will launch normally again.");
}
