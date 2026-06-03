import { existsSync } from "node:fs";
import { spawn, type ChildProcess } from "node:child_process";
import { slack } from "../paths";
import { DEBUG_PORT } from "./targets";

export function launchSlack(): ChildProcess | null {
  if (!existsSync(slack.binary)) {
    console.error(`[remiss] Slack binary not found at: ${slack.binary}`);
    process.exit(1);
  }
  console.log(`[remiss] Launching Slack with --remote-debugging-port=${DEBUG_PORT} ...`);
  const child = spawn(slack.binary, [`--remote-debugging-port=${DEBUG_PORT}`], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
  return child;
}
