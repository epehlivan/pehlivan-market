// OSM yol grafiği üzerinde A* — minimapte GPS rotası ve polis aracı için
import { GEO } from './city';
const xs: number[] = [], zs: number[] = [], adj: number[][] = [], idx = new Map<string, number>();
function node(x: number, z: number) {
  const k = x.toFixed(1) + ',' + z.toFixed(1); let i = idx.get(k);
  if (i === undefined) { i = xs.length; idx.set(k, i); xs.push(x); zs.push(z); adj.push([]); } return i;
}
for (const r of GEO.roads) {
  if (r.k === 'footway' || r.k === 'steps' || r.k === 'pedestrian') continue;
  let prev = -1;
  for (const [x, z] of r.p) {
    const i = node(x, z);
    if (prev >= 0 && prev !== i) {
      // uzun segmentleri böl (ara düğüm) — en yakın düğüm araması daha iyi olsun
      const L = Math.hypot(xs[i] - xs[prev], zs[i] - zs[prev]), n = Math.floor(L / 25);
      let a = prev;
      for (let s = 1; s <= n; s++) { const b = node(xs[prev] + (xs[i] - xs[prev]) * s / (n + 1), zs[prev] + (zs[i] - zs[prev]) * s / (n + 1)); adj[a].push(b); adj[b].push(a); a = b; }
      adj[a].push(i); adj[i].push(a);
    }
    prev = i;
  }
}
/** Deneme mahallelerinin yollarını navigasyon ağına ekle. */
export function addRouteRoads(roads: [number, number][][]) {
  const baseCount = xs.length, added = new Set<number>();
  const link = (a: number, b: number) => { if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } };
  for (const p of roads) {
    let prev = -1;
    for (let i = 0; i < p.length; i++) {
      if (i > 0) {
        const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 20));
        for (let k = 1; k <= n; k++) {
          const id = node(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n);
          link(prev, id); prev = id; added.add(id);
        }
      } else { prev = node(p[0][0], p[0][1]); added.add(prev); }
    }
  }
  const cells = new Map<string, number[]>();
  for (let i = 0; i < xs.length; i++) {
    const k = Math.floor(xs[i] / 24) + ',' + Math.floor(zs[i] / 24);
    let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(i);
  }
  for (const i of added) {
    const ci = Math.floor(xs[i] / 24), cj = Math.floor(zs[i] / 24);
    let nearestBase = -1, best = 24;
    for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) for (const j of cells.get(a + ',' + b) ?? []) {
      if (i === j) continue;
      const d = Math.hypot(xs[i] - xs[j], zs[i] - zs[j]);
      if (d < 11) link(i, j);
      if (j < baseCount && d < best) { best = d; nearestBase = j; }
    }
    if (nearestBase >= 0 && adj[i].length <= 1) link(i, nearestBase);
  }
  connectAddedRoutes(added);
}
function connectAddedRoutes(added: Set<number>) {
  // Yeni yolun ucu mevcut bir yol parçasının ortasına denk gelebilir.
  const edges: [number, number][] = [];
  for (let a = 0; a < adj.length; a++) for (const b of adj[a]) if (a < b) edges.push([a, b]);
  const grid = new Map<string, number[]>(), cell = 50;
  edges.forEach(([a, b], id) => {
    for (let i = Math.floor((Math.min(xs[a], xs[b]) - 8) / cell); i <= Math.floor((Math.max(xs[a], xs[b]) + 8) / cell); i++)
      for (let j = Math.floor((Math.min(zs[a], zs[b]) - 8) / cell); j <= Math.floor((Math.max(zs[a], zs[b]) + 8) / cell); j++) {
        const k = i + ',' + j; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(id);
      }
  });
  const link = (a: number, b: number) => { if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } };
  for (const i of added) {
    if (adj[i].length > 1) continue;
    // Consider every nearby non-adjacent edge so junctions and parallel connections are retained.
    let best = -1, bd = 8, bt = 0;
    for (const id of grid.get(Math.floor(xs[i] / cell) + ',' + Math.floor(zs[i] / cell)) ?? []) {
      const [a, b] = edges[id];
      if (a === i || b === i || adj[i].includes(a) || adj[i].includes(b)) continue;
      const dx = xs[b] - xs[a], dz = zs[b] - zs[a], L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((xs[i] - xs[a]) * dx + (zs[i] - zs[a]) * dz) / L));
      const d = Math.hypot(xs[a] + dx * t - xs[i], zs[a] + dz * t - zs[i]);
      if (d < bd) { bd = d; best = id; bt = t; }
    }
    if (best >= 0) {
      const [a, b] = edges[best];
      if (bt <= .01) link(i, a);
      else if (bt >= .99) link(i, b);
      else {
        const n = node(xs[a] + (xs[b] - xs[a]) * bt, zs[a] + (zs[b] - zs[a]) * bt);
        link(n, a); link(n, b); link(i, n);
      }
    }
  }

  // Remaining small gaps: join disconnected components to nearby nodes when roads visibly meet.
  for (let pass = 0; pass < 4; pass++) {
    const comp = new Int32Array(xs.length).fill(-1);
    let nc = 0;
    for (let i = 0; i < xs.length; i++) {
      if (comp[i] >= 0) continue;
      const stack = [i]; comp[i] = nc;
      while (stack.length) { const a = stack.pop()!; for (const b of adj[a]) if (comp[b] < 0) { comp[b] = nc; stack.push(b); } }
      nc++;
    }
    const cells = new Map<string, number[]>();
    for (let i = 0; i < xs.length; i++) {
      if (!adj[i].length) continue;
      const k = Math.floor(xs[i] / 30) + ',' + Math.floor(zs[i] / 30);
      let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(i);
    }
    let changed = false;
    for (const i of added) {
      if (adj[i].length > 2) continue;
      const ci = Math.floor(xs[i] / 30), cj = Math.floor(zs[i] / 30);
      let best = -1, bd = 25;
      for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) for (const j of cells.get(a + ',' + b) ?? []) {
        if (comp[i] === comp[j]) continue;
        const d = Math.hypot(xs[i] - xs[j], zs[i] - zs[j]);
        if (d < bd) { bd = d; best = j; }
      }
      if (best >= 0) { link(i, best); changed = true; }
    }
    if (!changed) break;
  }
}

export function nearestNode(x: number, z: number) {
  let b = 0, bd = 1e18;
  for (let i = 0; i < xs.length; i++) { const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2; if (d < bd && adj[i].length) { bd = d; b = i; } }
  return b;
}
export const nodePos = (i: number) => ({ x: xs[i], z: zs[i] });
/** A* rotası: başlangıç ve hedef arasındaki yol noktaları */
export function route(ax: number, az: number, bx: number, bz: number): { x: number; z: number }[] {
  if (Math.hypot(ax - bx, az - bz) < 30) return [{ x: ax, z: az }, { x: bx, z: bz }];
  const s = nearestNode(ax, az), t = nearestNode(bx, bz);
  const g = new Map<number, number>([[s, 0]]), from = new Map<number, number>(), closed = new Set<number>();
  const heap: [number, number][] = [];
  const push = (i: number, f: number) => {
    heap.push([f, i]); let c = heap.length - 1;
    while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) {
      heap[0] = last; let c = 0;
      for (;;) {
        const l = c * 2 + 1, r = l + 1; let m = c;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === c) break;
        [heap[m], heap[c]] = [heap[c], heap[m]]; c = m;
      }
    }
    return top[1];
  };
  const h = (i: number) => Math.hypot(xs[i] - xs[t], zs[i] - zs[t]);
  push(s, h(s));
  let it = 0;
  while (heap.length && it++ < 60000) {
    const c = pop(); if (closed.has(c)) continue; closed.add(c);
    if (c === t) break;
    for (const n of adj[c]) {
      const ng = (g.get(c) ?? 0) + Math.hypot(xs[n] - xs[c], zs[n] - zs[c]);
      if (ng < (g.get(n) ?? 1e18)) { g.set(n, ng); from.set(n, c); push(n, ng + h(n)); }
    }
  }
  const path: { x: number; z: number }[] = [{ x: bx, z: bz }];
  let c: number | undefined = t; if (!from.has(t) && s !== t) return [{ x: ax, z: az }, { x: bx, z: bz }];
  while (c !== undefined) { path.push({ x: xs[c], z: zs[c] }); if (c === s) break; c = from.get(c); }
  path.push({ x: ax, z: az });
  return path.reverse();
}
let extraStreet: ((x: number, z: number) => { name: string; d: number } | null) | null = null;
export function setStreetProvider(f: (x: number, z: number) => { name: string; d: number } | null) { extraStreet = f; }
/** en yakın sokak adı (tutanak için) */
export function streetName(x: number, z: number) {
  let best = '', bd = 1e9;
  for (const r of GEO.roads) { if (!r.n) continue; for (let i = 1; i < r.p.length; i++) { const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i]; const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); const d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; best = r.n; } } }
  const extra = extraStreet?.(x, z);
  if (extra && extra.d < bd && extra.d < 40) return extra.name;
  return bd < 40 ? best : 'Kükürtlü Mah.';
}
/** trafik araçları için uzun ana yollar */
export function trafficRoads(n: number) {
  return GEO.roads.filter(r => r.w >= 11 && r.p.length >= 2 && r.p.every(([x, z]) => Math.hypot(x, z) < 430)).map(r => ({ r, L: r.p.reduce((s, p, i) => i ? s + Math.hypot(p[0] - r.p[i - 1][0], p[1] - r.p[i - 1][1]) : 0, 0) })).filter(o => o.L > 120).sort((a, b) => b.L - a.L).slice(0, n).map(o => o.r);
}
