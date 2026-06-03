import { DEBUG_PORT } from "./targets";

export async function isSlackRunning(): Promise<boolean> {
  if (process.platform === "win32") {
    const result = await Bun.$`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name = 'slack.exe'\" | Select-Object -First 1"`
      .nothrow()
      .quiet();
    return result.stdout.toString().trim().length > 0;
  }

  const result = await Bun.$`pgrep -x Slack`.nothrow().quiet();
  return result.exitCode === 0;
}

export async function slackHasDebugPort(): Promise<boolean> {
  const flag = `--remote-debugging-port=${DEBUG_PORT}`;

  if (process.platform === "win32") {
    const result = await Bun.$`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name = 'slack.exe'\" | Select-Object -ExpandProperty CommandLine"`
      .nothrow()
      .quiet();
    return result.stdout.toString().includes(flag);
  }

  const result = await Bun.$`pgrep -ax Slack`.nothrow().quiet();
  return result.stdout.toString().includes(flag);
}

export async function quitSlack(): Promise<void> {
  if (!(await isSlackRunning())) return;

  console.log("[remiss] Quitting Slack (no CDP on :9222) ...");

  if (process.platform === "win32") {
    await Bun.$`taskkill /IM slack.exe`.nothrow().quiet();
    await Bun.sleep(600);
    if (await isSlackRunning()) {
      await Bun.$`taskkill /F /IM slack.exe`.nothrow().quiet();
    }
  } else {
    await Bun.$`osascript -e 'tell application "Slack" to quit'`.nothrow().quiet();
    await Bun.sleep(600);
    if (await isSlackRunning()) {
      await Bun.$`pkill -x Slack`.nothrow().quiet();
    }
  }

  const deadline = Date.now() + 12_000;
  while (Date.now() < deadline) {
    if (!(await isSlackRunning())) {
      console.log("[remiss] Slack exited.");
      await Bun.sleep(400);
      return;
    }
    await Bun.sleep(200);
  }

  console.warn("[remiss] Slack did not exit in time — attempting launch anyway.");
}
