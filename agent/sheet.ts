/**
 * Image helpers (sharp, no Python): labelled contact sheets, region-marked captures and stitched
 * page screenshots. Labels are drawn as SVG text, so they need no font files.
 */
import sharp from "sharp";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const label = (text: string, w: number, h: number, size: number, fill = "#E6E6EB", bg?: string) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ""}<text x="4" y="${Math.round(h * 0.74)}" font-family="DejaVu Sans, Arial, Helvetica, sans-serif" font-size="${size}" fill="${fill}">${esc(text)}</text></svg>`,
  );

/** Tile images into one labelled sheet. */
export const contactSheet = async (files: { file: string; label: string }[], out: string, o: { cols: number; w: number; quality?: number }) => {
  if (!files.length) return out;
  const pad = 8, lab = 26;
  const meta = await sharp(files[0].file).metadata();
  const h = Math.round((o.w * (meta.height ?? 1)) / (meta.width ?? 1));
  const cols = Math.min(o.cols, files.length);
  const rows = Math.ceil(files.length / cols);
  const W = cols * (o.w + pad) + pad, H = rows * (h + lab + pad) + pad;
  const layers: sharp.OverlayOptions[] = [];
  for (const [i, f] of files.entries()) {
    const x = pad + (i % cols) * (o.w + pad), y = pad + Math.floor(i / cols) * (h + lab + pad);
    layers.push({ input: await sharp(f.file).resize(o.w, h, { fit: "fill" }).toBuffer(), left: x, top: y + lab });
    layers.push({ input: label(f.label, o.w, lab, 16), left: x, top: y });
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: "#18181B" } }).composite(layers).jpeg({ quality: o.quality ?? 82 }).toFile(out);
  return out;
};

const KIND_COL: Record<string, string> = { heading: "#E63946", button: "#1D6EF5", input: "#10A064", image: "#F08C00", card: "#963CDC", nav: "#787878", text: "#0096AA" };

/** Draw numbered region boxes on a page capture, then cut it into chunks a model can read. */
export const markRegions = async (s: { src: string; cssW: number; width: number; regions: { id: string; kind: string; x: number; y: number; w: number; h: number }[]; chunk: number; out: string }) => {
  const base = sharp(s.src).resize({ width: s.width });
  const { height = s.width } = await sharp(await base.clone().toBuffer()).metadata();
  const k = s.width / s.cssW;
  const boxes = s.regions
    .map((r) => {
      const c = KIND_COL[r.kind] ?? "#FF0000";
      const x = r.x * k, y = r.y * k, w = r.w * k, h = r.h * k, tw = r.id.length * 9 + 10;
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${c}" stroke-width="3"/><rect x="${x}" y="${Math.max(0, y - 20)}" width="${tw}" height="20" fill="${c}"/><text x="${x + 4}" y="${Math.max(0, y - 20) + 15}" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="bold" fill="#fff">${esc(r.id)}</text>`;
    })
    .join("");
  const marked = await base.composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.width}" height="${height}">${boxes}</svg>`), left: 0, top: 0 }]).jpeg({ quality: 90 }).toBuffer();
  const outs: string[] = [];
  for (let y = 0, i = 1; y < height; y += s.chunk, i++) {
    const p = s.out.replace(/\.jpg$/, `-${i}.jpg`);
    await sharp(marked).extract({ left: 0, top: y, width: s.width, height: Math.min(s.chunk, height - y) }).jpeg({ quality: 80 }).toFile(p);
    outs.push(p);
  }
  return outs;
};

/** Join viewport screenshots into one tall page image (later parts win where they overlap). */
export const stitch = async (s: { w: number; h: number; parts: { file: string; y: number }[]; out: string }) => {
  await sharp({ create: { width: s.w, height: s.h, channels: 3, background: "#FFFFFF" } })
    .composite(s.parts.map((p) => ({ input: p.file, left: 0, top: p.y })))
    .jpeg({ quality: 84 })
    .toFile(s.out);
  return s.out;
};

/** Frames in a grid, each stamped with its time (for picking exact seconds of a recording). */
export const timelineSheets = async (frames: { file: string; t: number }[], out: string) => {
  const per = 24, outs: string[] = [];
  for (let k = 0; k < frames.length; k += per) {
    const p = out.replace(/\.jpg$/, `-${outs.length + 1}.jpg`);
    await contactSheet(frames.slice(k, k + per).map((f) => ({ file: f.file, label: `${Math.floor(f.t / 60)}:${(f.t % 60).toFixed(1).padStart(4, "0")}` })), p, { cols: 6, w: 316, quality: 78 });
    outs.push(p);
  }
  return outs;
};
