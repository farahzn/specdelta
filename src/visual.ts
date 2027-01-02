// © 2027 Farah Zainab
export type Point = [number, number];
export type Box = [number, number, number, number]; // normalized page edges
export const page: Box = [0, 0, 1, 1];
export const tools = [
  "Point",
  "Rectangle",
  "Text note",
  "Reference line",
  "Dimension reference",
] as const;
export type Note = {
  type: (typeof tools)[number];
  a: Point;
  b: Point;
  text: string;
  link: string;
};
export type Entry = { area?: Box; notes: Note[] };
export type Book = Map<string, Entry>;
export type Capture = {
  imported?: boolean;
  extent?: number[];
  label: string;
  image: string;
  legend: string[];
};
export type View = { scale: number; x: number; y: number };
export const home: View = { scale: 1, x: 0, y: 0 };
export function bounds([x, y]: Point, [u, v]: Point): Box {
  return [Math.min(x, u), Math.min(y, v), Math.max(x, u), Math.max(y, v)];
}

// Split scored pages at broad whitespace gutters. Suggestions only, never measurements.
export function regions(source: HTMLCanvasElement, drawing = false) {
  const sample = document.createElement("canvas");
  const w = (sample.width = 320),
    h = (sample.height = Math.min(
      800,
      Math.round((320 * source.height) / source.width),
    ));
  const ctx = sample.getContext("2d");
  if (!ctx || !h) return [];
  ctx.drawImage(source, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const groups: Box[] = [];
  const spans: number[] = [];
  for (let y = 0; y < h; y++) {
    let first = w,
      last = 0,
      count = 0;
    for (let x = 3; x < w - 3; x++) {
      const i = (y * w + x) * 4;
      if (data[i] + data[i + 1] + data[i + 2] < 670) {
        first = Math.min(first, x);
        last = x;
        count++;
      }
    }
    // Long continuous strokes favor dimension leaders and orthographic outlines.
    let run = 0;
    for (let x = first; x <= last; x++) {
      const i = (y * w + x) * 4;
      run = data[i] + data[i + 1] + data[i + 2] < 710 ? run + 1 : 0;
      if (run >= w * 0.14) {
        spans.push(y);
        break;
      }
    }
    if (count < 4) continue;
    const g = groups.at(-1);
    if (!g || y - g[3] > h * (drawing ? 0.12 : 0.035))
      groups.push([first, y, last, y]);
    else {
      g[0] = Math.min(first, g[0]);
      g[2] = Math.max(last, g[2]);
      g[3] = y;
    }
  }
  const area = ([l, t, r, b]: Box) => (r - l) * (b - t);
  const rank = (g: Box) =>
    area(g) *
    (1 +
      Math.min(10, spans.filter((y) => y >= g[1] && y <= g[3]).length) * 0.12) *
    (g[1] < h * 0.08 ? 0.82 : 1);
  return groups
    .filter(
      (g) =>
        g[3] - g[1] > h * 0.16 &&
        g[2] - g[0] > w * 0.32 &&
        area(g) < w * h * 0.88,
    )
    .sort((a, b) => rank(b) - rank(a))
    .map(([l, t, r, b]): Box => [
      Math.max(0, l / w - 0.03),
      Math.max(0, t / h - 0.024),
      Math.min(1, r / w + 0.03),
      Math.min(1, b / h + 0.024),
    ]);
}
export function paint(
  source: HTMLCanvasElement,
  target: HTMLCanvasElement,
  [l, t, r, b]: Box,
  notes: Note[],
) {
  const w = source.width,
    h = source.height;
  target.width = Math.max(1, Math.round((r - l) * w));
  target.height = Math.max(1, Math.round((b - t) * h));
  const c = target.getContext("2d");
  if (!c) throw Error("Canvas unavailable");
  c.drawImage(source, -Math.round(l * w), -Math.round(t * h));
  const size = Math.max(10, Math.min(target.width, target.height) * 0.045);
  c.font = "bold " + size * 0.58 + "px sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const legend: string[] = [];
  notes.forEach(({ a, b: end, type, text, link }, i) => {
    const [x, y] = [(a[0] - l) * w, (a[1] - t) * h],
      u = (end[0] - l) * w,
      v = (end[1] - t) * h;
    if (x < 0 || y < 0 || x > target.width || y > target.height) return;
    const id = "U" + (i + 1);
    legend.push([id, type, text, link].filter(Boolean).join(" / "));
    c.strokeStyle = c.fillStyle = "#174bd1";
    c.lineWidth = size * 0.085;
    if (type === "Rectangle") {
      c.strokeRect(x, y, u - x, v - y);
      c.fillStyle = "#174bd122";
      c.fillRect(x, y, u - x, v - y);
    }
    if (type === "Reference line" || type === "Dimension reference") {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      if (type === "Dimension reference") {
        const angle = Math.atan2(v - y, u - x),
          dx = Math.sin(angle) * size * 0.22,
          dy = Math.cos(angle) * size * 0.22;
        for (const [p, q] of [
          [x, y],
          [u, v],
        ]) {
          c.moveTo(p - dx, q + dy);
          c.lineTo(p + dx, q - dy);
        }
      }
      c.stroke();
    }
    const cx = Math.max(
        size * 0.8,
        Math.min(target.width - size * 0.8, x + size * 0.7),
      ),
      cy = y < size * 1.3 ? y + size * 0.66 : y - size * 0.66;
    c.fillStyle = "#174bd1";
    c.beginPath();
    c.arc(x, y, size * 0.115, 0, Math.PI * 2);
    c.fill();
    c.fillRect(cx - size * 0.79, cy - size * 0.5, size * 1.58, size);
    c.fillStyle = "white";
    c.fillText(id, cx, cy, size * 1.5);
  });
  return legend;
}
