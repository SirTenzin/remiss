#!/usr/bin/env bun
import { inspect } from "./src/inspect";
import { cdp } from "./src/cdp";
import { dev } from "./src/dev";
import { buildPayload } from "./src/build";
import { install, uninstall } from "./src/install";
import { runAgent } from "./src/agent";
import { dataHome, configHome, payloadDir, slack } from "./src/paths";

function paths() {
  console.log("Slack binary   :", slack.binary);
  console.log("XDG data        :", dataHome);
  console.log("XDG config      :", configHome);
  console.log("payload dir     :", payloadDir);
}

function usage() {
  console.log(`remiss — Slack desktop client modding (macOS & Windows)

Usage: bun run index.ts <command>

Commands:
  install         Install the resident agent and inject Slack now
  uninstall       Remove the resident agent
  agent           Run the resident background injector
  build-payload   Bundle renderer plugins into the XDG payload dir
  cdp             One-shot inject via DevTools protocol (no file changes)
  dev             Quit/relaunch Slack if needed, inject, hot-reload on save
  inspect         Launch Slack with --remote-debugging-port=9222
  paths           Print resolved paths
  help            Show this help

Recommended flow:
  bun run index.ts build-payload
  bun run index.ts cdp

One-shot dev (kills Slack if CDP is off, injects, HMR on save):
  bun run index.ts dev
`);
}

const cmd = process.argv[2];

switch (cmd) {
  case "inspect":
    inspect();
    break;
  case "install":
    await install();
    break;
  case "uninstall":
    await uninstall();
    break;
  case "agent":
    await runAgent();
    break;
  case "build-payload":
    await buildPayload();
    break;
  case "cdp":
    await cdp();
    break;
  case "dev":
    await dev();
    break;
  case "paths":
    paths();
    break;
  case "help":
  case "--help":
  case "-h":
  case undefined:
    usage();
    break;
  default:
    console.error(`[remiss] unknown command: ${cmd}\n`);
    usage();
    process.exit(1);
}
