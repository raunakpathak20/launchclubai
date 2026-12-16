/**
 * LaunchCut CLI.
 *
 *   launchcut setup                       connect every agent found on this machine, download the browsers, check ffmpeg
 *   launchcut setup <agent> [--project <dir>] [--print]
 *                                         connect one agent: claude, codex, cursor, gemini, antigravity, vscode, windsurf
 *   launchcut example [dir]               copy Relay, the example app with a finished launchcut/ folder, to try it
 *   launchcut doctor                      check what rendering and capturing need
 *   launchcut mcp                         start the MCP server (stdio); this is what agents run
 *   launchcut skill <product-dir>         add the LaunchCut skill to a product repo (.claude/skills, .agents/skills)
 *   launchcut qa <video.mp4> [spec.json]  run the QA checks on a video
 *
 * Without a global install: node /path/to/launchcut/bin/launchcut.mjs <command>
 */
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { CACHE, NM, ROOT } from "./project";

const BIN = path.join(ROOT, "bin", "launchcut.mjs");
// The absolute path of this Node: apps started from a dock or start menu often have no `node` on their PATH.
const SERVER = { command: process.execPath, args: [BIN, "mcp"] };
const SKILL = path.join(ROOT, "skills", "launchcut", "SKILL.md");
const HOME = os.homedir();

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const say = (s = "") => process.stdout.write(s + "\n");
const has = (cmd: string) => spawnSync(process.platform === "win32" ? "where" : "which", [cmd], { stdio: "ignore" }).status === 0;
const show = (file: string) => file.replace(HOME, "~");

/* ------------------------------------------------------------------ setup */

/** Merge `server` under key `group` of a JSON config file, keeping everything else (and a backup). */
const mergeJson = (file: string, group: string, entry: object, print: boolean) => {
  let cfg: Record<string, Record<string, unknown>> = {};
  if (existsSync(file)) {
    try {
      cfg = JSON.parse(readFileSync(file, "utf8") || "{}");
    } catch {
      say(`${show(file)} is not plain JSON (comments?). Add this under "${group}" by hand:`);
      say(JSON.stringify({ launchcut: entry }, null, 2));
      return;
    }
  }
  cfg[group] = { ...(cfg[group] ?? {}), launchcut: entry };
  const out = JSON.stringify(cfg, null, 2) + "\n";
  if (print) {
    say(`${show(file)}:`);
    say(out);
    return;
  }
  mkdirSync(path.dirname(file), { recursive: true });
  if (existsSync(file)) copyFileSync(file, file + ".bak");
  writeFileSync(file, out);
  say(`Wrote the launchcut server to ${show(file)}${existsSync(file + ".bak") ? ` (backup: ${show(file)}.bak)` : ""}.`);
};

const installSkill = (dir: string, print: boolean) => {
  const to = path.join(dir, "launchcut", "SKILL.md");
  if (print) return say(`Skill: ${show(to)}`);
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(SKILL, to);
  say(`Added the skill: ${show(to)}`);
};

const TOML_BLOCK = `[mcp_servers.launchcut]
command = ${JSON.stringify(SERVER.command)}
args = [${JSON.stringify(BIN)}, "mcp"]
startup_timeout_sec = 30
tool_timeout_sec = 300
`;

const setup = (agent: string | undefined, print: boolean, projectDir?: string, hint = true) => {
  switch (agent) {
    case "claude": {
      const cmd = ["mcp", "add", "--scope", "user", "launchcut", "--", SERVER.command, ...SERVER.args];
      if (print || !has("claude")) {
        say("Run:");
        say(`  claude ${cmd.map((c) => (/\s/.test(c) ? JSON.stringify(c) : c)).join(" ")}`);
      } else {
        spawnSync("claude", ["mcp", "remove", "--scope", "user", "launchcut"], { stdio: "ignore" });
        const r = spawnSync("claude", cmd, { stdio: "inherit" });
        if (r.status !== 0) say("claude mcp add failed; run the command above by hand.");
      }
      installSkill(path.join(HOME, ".claude", "skills"), print);
      break;
    }
    case "codex": {
      const file = path.join(HOME, ".codex", "config.toml");
      if (print) {
        say(`${show(file)} (add):`);
        say(TOML_BLOCK);
      } else {
        let toml = existsSync(file) ? readFileSync(file, "utf8") : "";
        if (existsSync(file)) copyFileSync(file, file + ".bak");
        // replace an earlier launchcut block, up to the next table header
        toml = toml.replace(/\n?\[mcp_servers\.launchcut\][\s\S]*?(?=\n\[|$)/, "");
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, toml.trimEnd() + (toml.trim() ? "\n\n" : "") + TOML_BLOCK);
        say(`Wrote [mcp_servers.launchcut] to ${show(file)}.`);
      }
      installSkill(path.join(HOME, ".codex", "skills"), print);
      break;
    }
    case "cursor":
      mergeJson(path.join(HOME, ".cursor", "mcp.json"), "mcpServers", SERVER, print);
      break;
    case "gemini":
      mergeJson(path.join(HOME, ".gemini", "settings.json"), "mcpServers", { ...SERVER, timeout: 300000 }, print);
      break;
    case "antigravity":
      mergeJson(path.join(HOME, ".gemini", "config", "mcp_config.json"), "mcpServers", SERVER, print);
      say("If Antigravity shows a different path (MCP panel, \"Copy Config File Path\"), copy the entry there.");
      break;
    case "windsurf":
      mergeJson(path.join(HOME, ".codeium", "windsurf", "mcp_config.json"), "mcpServers", SERVER, print);
      break;
    case "vscode": {
      const dir = projectDir ? path.resolve(projectDir) : undefined;
      if (!dir) {
        say("VS Code reads MCP servers per workspace. Run: launchcut setup vscode --project <your-product-repo>");
        say(`or add to .vscode/mcp.json:\n${JSON.stringify({ servers: { launchcut: { type: "stdio", ...SERVER } } }, null, 2)}`);
        break;
      }
      mergeJson(path.join(dir, ".vscode", "mcp.json"), "servers", { type: "stdio", ...SERVER }, print);
      break;
    }
    case "all":
      for (const a of AGENTS) {
        say(`\n# ${a}`);
        setup(a, print, projectDir, false);
      }
      if (!print) say(RESTART);
      return;
    default:
      say("Usage: launchcut setup <claude|codex|cursor|gemini|antigravity|vscode|windsurf|all> [--project <dir>] [--print]");
      say("\nOr add this stdio server to any MCP client:");
      say(JSON.stringify({ mcpServers: { launchcut: SERVER } }, null, 2));
      process.exitCode = 2;
      return;
  }
  if (!print && hint) say(RESTART);
};

const RESTART = "Restart the agent (or reload its MCP servers), then ask it: \"Make a launch video for this app with LaunchCut.\"";

const AGENTS = ["claude", "codex", "cursor", "gemini", "antigravity", "windsurf"];
const at = (...p: string[]) => existsSync(path.join(HOME, ...p));
/** Agents that look installed here: their command is on the PATH or their config folder exists. */
const found = () =>
  AGENTS.filter((a) =>
    a === "claude" ? has("claude") || at(".claude")
    : a === "codex" ? has("codex") || at(".codex")
    : a === "cursor" ? has("cursor") || at(".cursor")
    : a === "gemini" ? has("gemini") || at(".gemini", "settings.json")
    : a === "antigravity" ? has("antigravity") || at(".gemini", "antigravity") || at(".gemini", "config")
    : has("windsurf") || at(".codeium", "windsurf"),
  );

/** Playwright's Chromium (captures, recorded flows, live brand checks): downloaded once if missing. */
const playwrightChromium = async () => {
  try {
    const { loadChromium } = await import("../server/browser");
    const exe = (loadChromium() as { executablePath?: () => string }).executablePath?.();
    if (exe && existsSync(exe)) return;
  } catch {
    /* not installed yet */
  }
  const cli = path.join(NM, "playwright", "cli.js");
  if (!existsSync(cli)) return say("Playwright is not installed (optional). For captures and recorded flows: npm i -g playwright && npx playwright install chromium");
  say("\nDownloading Chromium for captures and recorded flows (once)…");
  spawnSync(process.execPath, [cli, "install", "chromium"], { stdio: "inherit" });
};

/** `launchcut setup` with no agent: connect every agent found, then get the machine ready. */
const setupAll = async (print: boolean) => {
  const agents = found();
  if (!agents.length) {
    say("No coding agent found in the usual places. Name one:");
    setup(undefined, print);
    return;
  }
  say(`Connecting: ${agents.join(", ")}`);
  for (const a of agents) {
    say(`\n# ${a}`);
    setup(a, print, undefined, false);
  }
  if (print) return;
  await playwrightChromium();
  say("\n# This machine");
  await doctor(`Ready. ${RESTART}\nTo try it first: launchcut example   (copies Relay, a small app with a finished launchcut/ folder)`);
};

/* ---------------------------------------------------------------- example */

const example = (to?: string) => {
  const dir = path.resolve(to ?? "relay-example");
  if (existsSync(dir)) {
    say(`${show(dir)} already exists. Pick another folder: launchcut example <dir>`);
    process.exitCode = 2;
    return;
  }
  const from = path.join(ROOT, "examples", "relay");
  cpSync(from, dir, { recursive: true, filter: (f) => !/[\\/](node_modules|out|\.cache)$/.test(f) });
  say(`Copied Relay to ${show(dir)}: a small support-inbox app (src/) with a finished launchcut/ folder.`);
  say("\nOpen your agent in that folder and ask:");
  say('  "Render the launch film, the teaser and the carousel in this folder with LaunchCut."');
  say('  "Now make a new teaser with a different hook."');
  say(`\nWith Claude Code: cd ${JSON.stringify(dir)} && claude`);
};

/* ----------------------------------------------------------------- doctor */

const doctor = async (ready = "Ready. Connect an agent: launchcut setup") => {
  let bad = 0;
  const line = (ok: boolean | "warn", what: string, fix?: string) => {
    if (ok !== true) bad += ok === false ? 1 : 0;
    say(`${ok === true ? "ok  " : ok === "warn" ? "warn" : "FAIL"}  ${what}${ok !== true && fix ? `\n      → ${fix}` : ""}`);
  };
  const major = Number(process.versions.node.split(".")[0]);
  line(major >= 20, `Node ${process.versions.node}`, "Install Node 20 or newer (nodejs.org).");

  const ffmpeg = has("ffmpeg") && has("ffprobe");
  const hint = process.platform === "darwin" ? "brew install ffmpeg" : process.platform === "win32" ? "winget install ffmpeg" : "sudo apt install ffmpeg (or your package manager)";
  if (!ffmpeg) line(false, "ffmpeg and ffprobe on the PATH (voice-over, mastering, QA)", hint);
  else {
    const filters = execFileSync("ffmpeg", ["-hide_banner", "-filters"], { encoding: "utf8" });
    const need = ["loudnorm", "ebur128", "silencedetect", "blackdetect", "freezedetect", "scdet", "equalizer", "acompressor", "silenceremove"];
    const missing = need.filter((f) => !new RegExp(`\\s${f}\\s`).test(filters));
    line(missing.length ? "warn" : true, `ffmpeg${missing.length ? ` (missing filters: ${missing.join(", ")})` : " with every filter QA uses"}`, `Install a full ffmpeg build: ${hint}`);
  }

  try {
    const { ensureBrowser } = await import("@remotion/renderer");
    const { browserExecutable } = await import("../server/remotion");
    if (browserExecutable) line(true, `Chrome for rendering: ${browserExecutable}`);
    else {
      say("…    checking Chrome Headless Shell for rendering (downloads once if missing)");
      await ensureBrowser();
      line(true, "Chrome Headless Shell for rendering");
    }
  } catch (e) {
    line(false, "Chrome for rendering", `${(e as Error).message}. Set REMOTION_CHROME to a Chrome / Chromium binary.`);
  }

  try {
    const { loadChromium } = await import("../server/browser");
    const chromium = loadChromium() as { executablePath?: () => string };
    const exe = chromium.executablePath?.();
    line(!!exe && existsSync(exe), "Playwright Chromium (extract_brand, capture_screens, record_flow)", "npx playwright install chromium");
  } catch {
    line(false, "Playwright (extract_brand, capture_screens, record_flow)", "npm i playwright && npx playwright install chromium");
  }

  const { elevenAvailable } = await import("../server/voice");
  const eleven = await elevenAvailable();
  line(eleven ? true : "warn", eleven ? "ElevenLabs: studio voices, generated score, speech QA" : "No working ELEVENLABS_API_KEY: a free local voice (Kokoro) and the built-in score are used", "Optional. Add ELEVENLABS_API_KEY to the MCP server's env for studio voices.");

  try {
    mkdirSync(CACHE, { recursive: true });
    line(true, `Cache folder ${show(CACHE)}`);
  } catch {
    line(false, `Cache folder ${show(CACHE)} is not writable`, "Set LAUNCHCUT_HOME to a folder you can write to.");
  }
  say(bad ? `\n${bad} problem(s) to fix.` : `\n${ready}`);
  process.exitCode = bad ? 1 : 0;
};

/* ------------------------------------------------------------------- main */

const [cmd, a1] = args;
switch (cmd) {
  case "mcp":
    await import("./mcp");
    break;
  case "setup":
    if (!a1 || a1.startsWith("--")) await setupAll(flag("print"));
    else setup(a1, flag("print"), opt("project"));
    break;
  case "example":
    example(a1);
    break;
  case "skill": {
    const dir = path.resolve(a1 ?? process.cwd());
    installSkill(path.join(dir, ".claude", "skills"), flag("print"));
    installSkill(path.join(dir, ".agents", "skills"), flag("print"));
    break;
  }
  case "doctor":
    await doctor();
    break;
  case "qa": {
    const { qa, formatQa } = await import("./qa");
    const spec = args[2] ? JSON.parse(readFileSync(args[2], "utf8")) : undefined;
    const r = await qa(a1, spec, { stt: flag("stt") });
    say(formatQa(r));
    process.exitCode = r.status === "fail" ? 1 : 0;
    break;
  }
  default:
    say(readFileSync(new URL(import.meta.url), "utf8").match(/\/\*\*([\s\S]*?)\*\//)![1].replace(/^ \* ?/gm, "").trim());
}
