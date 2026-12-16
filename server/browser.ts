import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import path from "node:path";

/** Playwright is optional: use the project's copy, or a global install (npm i -g playwright). */
export const loadChromium = (): { launch: () => Promise<any> } => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const req = createRequire(import.meta.url);
  const tries = ["playwright", () => path.join(execSync("npm root -g").toString().trim(), "playwright")];
  for (const t of tries) {
    try {
      return req(typeof t === "string" ? t : t()).chromium;
    } catch {
      /* next */
    }
  }
  throw new Error("Playwright is not installed: npm i playwright && npx playwright install chromium");
};
