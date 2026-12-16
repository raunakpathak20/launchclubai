/**
 * A tiny local file server for renders: the bundle is built once, but voice, music and the
 * product's captures are written later, so the renderer fetches them over HTTP.
 *   /cache/...    → LaunchCut's generated files (vo/, music/)
 *   /p/<n>/...    → a product's launchcut/ folder
 */
import http from "node:http";
import path from "node:path";
import { createReadStream, existsSync, statSync } from "node:fs";
import { GEN } from "./project";

const TYPES: Record<string, string> = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif",
  ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4",
  ".json": "application/json", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf",
};

const roots = new Map<string, string>();
let server: Promise<number> | null = null;

const start = () =>
  (server ??= new Promise<number>((resolve, reject) => {
    const s = http.createServer((req, res) => {
      const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
      let base: string | undefined;
      let rel = "";
      if (url.startsWith("/cache/")) {
        base = GEN;
        rel = url.slice("/cache/".length);
      } else {
        const m = url.match(/^\/p\/([^/]+)\/(.*)$/);
        if (m) {
          base = roots.get(m[1]);
          rel = m[2];
        }
      }
      const file = base ? path.resolve(base, rel) : "";
      if (!base || !file.startsWith(path.resolve(base) + path.sep) || !existsSync(file) || !statSync(file).isFile()) {
        res.writeHead(404).end();
        return;
      }
      const size = statSync(file).size;
      const type = TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream";
      const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
      const headers = { "content-type": type, "accept-ranges": "bytes", "access-control-allow-origin": "*", "cache-control": "no-cache" };
      if (range) {
        const a = range[1] ? Number(range[1]) : 0;
        const b = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        res.writeHead(206, { ...headers, "content-range": `bytes ${a}-${b}/${size}`, "content-length": b - a + 1 });
        createReadStream(file, { start: a, end: b }).pipe(res);
        return;
      }
      res.writeHead(200, { ...headers, "content-length": size });
      if (req.method === "HEAD") return void res.end();
      createReadStream(file).pipe(res);
    });
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      s.unref();
      resolve((s.address() as { port: number }).port);
    });
  }));

/** Base URLs for a project's folder and the generated-file cache. */
export const serveFor = async (projectDir: string) => {
  const port = await start();
  let key = [...roots].find(([, v]) => v === projectDir)?.[0];
  if (!key) {
    key = String(roots.size + 1);
    roots.set(key, projectDir);
  }
  return { cache: `http://127.0.0.1:${port}/cache`, project: `http://127.0.0.1:${port}/p/${key}` };
};
