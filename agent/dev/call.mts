/**
 * Drive the MCP server like an agent would (for development):
 *   npx tsx agent/dev/call.mts '[["list_templates",{}],["check_film",{"project_dir":"...","film":"launchcut/launch.json"}]]' [outDir]
 * Text results print; images are saved to outDir.
 */
import path from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const calls = JSON.parse(process.argv[2]) as [string, Record<string, unknown>][];
const out = process.argv[3] ?? "/tmp/launchcut-mcp";
mkdirSync(out, { recursive: true });
// LAUNCHCUT_BIN drives another install (e.g. a global one) instead of this checkout.
const bin = process.env.LAUNCHCUT_BIN ?? path.join(import.meta.dirname, "../../bin/launchcut.mjs");
const transport = new StdioClientTransport({ command: process.execPath, args: [bin, "mcp"], stderr: "inherit", env: process.env as Record<string, string> });
const client = new Client({ name: "dev", version: "0" });
await client.connect(transport);
let n = 0;
for (const [name, args] of calls) {
  const t = Date.now();
  // Renders are polled until they finish.
  let res = await client.callTool({ name, arguments: args }, undefined, { timeout: 30 * 60_000 });
  const content = res.content as { type: string; text?: string; data?: string }[];
  console.log(`\n=== ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)${res.isError ? " ERROR" : ""}`);
  for (const c of content) {
    if (c.type === "text") console.log(c.text);
    else if (c.type === "image") {
      const f = path.join(out, `${String(++n).padStart(2, "0")}-${name}.jpg`);
      writeFileSync(f, Buffer.from(c.data!, "base64"));
      console.log(`[image] ${f}`);
    }
  }
  if (name === "render" && !res.isError) {
    const id = content[0].text!.match(/job (\w+)/)![1];
    for (;;) {
      res = await client.callTool({ name: "render_status", arguments: { job_id: id, wait_seconds: 50 } }, undefined, { timeout: 120_000 });
      const txt = (res.content as { text?: string }[])[0].text!;
      console.log(txt.split("\n")[0]);
      if (/: (done|error)/.test(txt.split("\n")[0])) {
        console.log(txt);
        break;
      }
    }
  }
}
await client.close();
