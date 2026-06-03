import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { generatePluginManifest } from "./generate-plugin-manifest";
import { payloadDir } from "./paths";

const HERE = import.meta.dir;
const PAYLOAD_ROOT = join(HERE, "..", "payload");
const ENTRY = join(PAYLOAD_ROOT, "index.ts");

/**
 * Bundle the renderer payload into a self-contained IIFE and stage it as
 * payload.js. Returns the bundled source for immediate CDP injection.
 */
export async function buildPayload(): Promise<string> {
  mkdirSync(payloadDir, { recursive: true });

  const count = await generatePluginManifest();
  console.log(`[remiss] Plugin manifest: ${count} plugin(s)`);

  const result = await Bun.build({
    entrypoints: [ENTRY],
    target: "browser",
    format: "iife",
    minify: true,
    define: {
      "process.env.VSCODE_TEXTMATE_DEBUG": "false",
      "process.env.NODE_ENV": '"production"',
      "process.env.NODE_DEBUG": "false",
    },
  });

  if (!result.success) {
    console.error("[remiss] payload bundle failed:");
    for (const log of result.logs) console.error(log);
    throw new Error("payload bundle failed");
  }

  const code = await result.outputs[0]!.text();
  const outPath = join(payloadDir, "payload.js");
  await Bun.write(outPath, code);

  const kb = (code.length / 1024).toFixed(0);
  console.log(`[remiss] Bundled payload (${kb} KB) -> ${outPath}`);
  return code;
}
