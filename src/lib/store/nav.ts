import { OBSTACLES, type Obstacle, type Point } from "./plan";

/** Walkable bounds, concourse included. */
export const BOUNDS = { x0: -2.5, y0: -7.5, x1: 14.5, y1: 8 } as const;
/** Half-width of the visitor used for collisions, in metres. */
export const BODY = 0.24;

function distance(o: Obstacle, p: Point): number {
  if ("r" in o) return Math.hypot(p.x - o.cx, p.y - o.cy) - o.r;
  const dx = Math.max(o.x0 - p.x, 0, p.x - o.x1);
  const dy = Math.max(o.y0 - p.y, 0, p.y - o.y1);
  return Math.hypot(dx, dy);
}

/** True when a disc of the given radius centred on p touches nothing. */
export function isFree(p: Point, radius = BODY): boolean {
  if (p.x < BOUNDS.x0 || p.x > BOUNDS.x1 || p.y < BOUNDS.y0 || p.y > BOUNDS.y1) return false;
  return OBSTACLES.every((o) => distance(o, p) >= radius);
}

/** Move with wall sliding: tries the full step, then each axis separately. */
export function slide(p: Point, dx: number, dy: number): Point {
  for (const q of [{ x: p.x + dx, y: p.y + dy }, { x: p.x + dx, y: p.y }, { x: p.x, y: p.y + dy }]) if (isFree(q)) return q;
  return p;
}

function segmentFree(a: Point, b: Point, radius: number): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.05);
  for (let i = 0; i <= n; i++) {
    const k = n === 0 ? 0 : i / n;
    if (!isFree({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }, radius)) return false;
  }
  return true;
}

const STEP = 0.1;
const COLS = Math.round((BOUNDS.x1 - BOUNDS.x0) / STEP) + 1;
const ROWS = Math.round((BOUNDS.y1 - BOUNDS.y0) / STEP) + 1;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/**
 * Path between two points for a disc of the given radius: breadth-first search on a 10 cm grid,
 * then shortened in straight lines. Returns null when no passage is wide enough.
 */
export function findPath(from: Point, to: Point, radius = 0.35): Point[] | null {
  const pt = (i: number): Point => ({ x: BOUNDS.x0 + (i % COLS) * STEP, y: BOUNDS.y0 + Math.floor(i / COLS) * STEP });
  const cache = new Int8Array(COLS * ROWS);
  const free = (i: number) => {
    if (cache[i] === 0) cache[i] = isFree(pt(i), radius) ? 1 : -1;
    return cache[i] === 1;
  };
  // Nearest usable cell: the visitor may be standing closer to a wall than `radius`.
  const snap = (p: Point): number => {
    let best = -1, bestD = 1;
    for (let i = 0; i < COLS * ROWS; i++) {
      const q = pt(i), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestD && free(i)) { best = i; bestD = d; }
    }
    return best;
  };
  const start = snap(from), goal = snap(to);
  if (start < 0 || goal < 0) return null;
  const prev = new Int32Array(COLS * ROWS).fill(-1);
  prev[start] = start;
  const queue = [start];
  for (let h = 0; h < queue.length && prev[goal] === -1; h++) {
    const i = queue[h]!, cx = i % COLS, cy = Math.floor(i / COLS);
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const j = ny * COLS + nx;
      if (prev[j] !== -1 || !free(j)) continue;
      if (dx !== 0 && dy !== 0 && (!free(cy * COLS + nx) || !free(ny * COLS + cx))) continue;
      prev[j] = i;
      queue.push(j);
    }
  }
  if (prev[goal] === -1) return null;
  const cells: Point[] = [];
  for (let i = goal; i !== start; i = prev[i]!) cells.push(pt(i));
  cells.push(pt(start));
  cells.reverse();
  const out: Point[] = [from];
  let a = 0;
  while (a < cells.length - 1) {
    let b = cells.length - 1;
    while (b > a + 1 && !segmentFree(cells[a]!, cells[b]!, radius)) b--;
    out.push(cells[b]!);
    a = b;
  }
  out.push(to);
  return out;
}

/** Widest passage (metres, 10 cm resolution) that still links two points. */
export function clearWidth(from: Point, to: Point): number {
  let w = 0;
  for (let r = 0.3; r <= 1.2; r += 0.05) if (findPath(from, to, r)) w = r * 2;
  return Math.round(w * 10) / 10;
}
