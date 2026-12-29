// Deneme sürümü: Kükürtlü ve Alemdar mahalleleri. Statik, önceden hazırlanmış OSM verisi.
import * as THREE from 'three';
import type { World } from './world';
import { PolyGrid, NIGHT, type Poly } from './city';
import { addRoad } from './drivable';
import { addRouteRoads } from './route';
import { addLifeRoad } from './life';
import { asphaltPBR, sidewalkPBR, ASPHALT_TILE, SIDEWALK_TILE } from './streetmat';
import { facadeAtlas, applyFacadeAtlas } from './facade';

type P2 = [number, number];
interface Index {
  tile: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  hoods: Record<string, number[]>;
  names: string[];
  roads: [number, number, number[]][];
  tiles: string[];
}
interface TileData {
  b: [number, number, number[], number?][];
  r: [number, number[]][];
  a: [string, number[]][];
  t: number[];
}
interface Tile {
  key: string; x0: number; z0: number;
  data: TileData | null; loading: boolean; failed: boolean;
  group: THREE.Group | null; lod: 0 | 1 | 2;
  map: HTMLCanvasElement | null;
}
const pairs = (a: number[]): P2[] => { const p: P2[] = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return p; };
const BASE = import.meta.env.BASE_URL + 'mahalle/';
const ROOFS = ['#b5533c', '#9c4a36', '#c8664a', '#8d8f93', '#a9a39a', '#7d4a3a', '#b9b3a8'];
const WALLS = ['#e9dfcb', '#d9ad5c', '#a9bfa6', '#d49a86', '#d6d2c8', '#e3d8c6'];

function inPoly(p: P2[], x: number, z: number) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

class Build {
  p: number[] = []; uv: number[] = []; c: number[] = []; f: number[] = []; n: number[] = [];
  tri(a: number[], b: number[], c: number[], col: THREE.Color | null, mode: 'up' | 'wall' | 'auto' = 'auto', uvs?: number[], facade = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    let bb = b, cc = c, uv = uvs;
    if (mode === 'up' && ny < 0) {
      bb = c; cc = b; nx = -nx; ny = -ny; nz = -nz;
      if (uvs) uv = [uvs[0], uvs[1], uvs[4], uvs[5], uvs[2], uvs[3]];
    }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const v of [a, bb, cc]) {
      this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz);
      if (col) this.c.push(col.r, col.g, col.b);
      this.f.push(facade);
    }
    if (uv) this.uv.push(...uv);
  }
  quad(a: number[], b: number[], c: number[], d: number[], col: THREE.Color | null, mode: 'up' | 'wall' | 'auto', uvs?: number[], facade = 0) {
    this.tri(a, b, c, col, mode, uvs ? [uvs[0], uvs[1], uvs[2], uvs[3], uvs[4], uvs[5]] : undefined, facade);
    this.tri(a, c, d, col, mode, uvs ? [uvs[0], uvs[1], uvs[4], uvs[5], uvs[6], uvs[7]] : undefined, facade);
  }
  mesh(m: THREE.Material, opts: { uv?: boolean; tile?: number; facade?: boolean; shadow?: boolean } = {}): THREE.Mesh | null {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    if (this.c.length) {
      // uzak sadeleştirme karolarında bazı yüzeyler renksiz kalmasın
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    }
    if (opts.tile) {
      const uv = new Float32Array(this.p.length / 3 * 2);
      for (let i = 0; i < this.p.length / 3; i++) { uv[i * 2] = this.p[i * 3] / opts.tile; uv[i * 2 + 1] = this.p[i * 3 + 2] / opts.tile; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    } else if (opts.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (opts.facade) g.setAttribute('aFacade', new THREE.Float32BufferAttribute(this.f, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true; mesh.castShadow = !!opts.shadow;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    return mesh;
  }
}

export class Districts {
  readonly root = new THREE.Group();
  index: Index | null = null;
  ready: Promise<void>;
  private tiles = new Map<string, Tile>();
  private hoods: [string, P2[]][] = [];
  private grid: PolyGrid = new PolyGrid();
  private lastCheck = 0;
  private mobile: boolean;
  private mats!: { wall: THREE.Material; color: THREE.Material; groundColor: THREE.Material; asphalt: THREE.Material; walk: THREE.Material };
  private lastAllowed = { x: 0, z: 13 };
  error = '';
  overview = false;

  constructor(private w: World, mobile: boolean) {
    this.mobile = mobile;
    this.root.name = 'districts';
    w.scene.add(this.root);
    this.ready = this.init().catch(e => { this.error = String(e); console.warn('[mahalle] veri yüklenemedi', e); });
  }

  private async json<T>(name: string): Promise<T> {
    const r = await fetch(BASE + name + '.json');
    if (!r.ok) throw new Error('Mahalle verisi yüklenemedi: ' + name + ' (' + r.status + ')');
    return r.json() as Promise<T>;
  }

  private async init() {
    const ix = await this.json<Index>('index');
    this.index = ix;
    this.hoods = Object.entries(ix.hoods).map(([n, p]) => [n, pairs(p)]);
    let wall = NIGHT.mats.find(m => m.customProgramCacheKey() === 'facadeAtlas') as THREE.Material | undefined;
    if (!wall) {
      const fa = facadeAtlas();
      const m = new THREE.MeshStandardMaterial({ map: fa.map, roughness: 1, side: THREE.DoubleSide });
      applyFacadeAtlas(m); wall = m;
    }
    // Mevcut şehrin yol malzemelerini paylaş: ek doku belleği harcanmaz.
    let asphalt: THREE.Material | undefined, walk: THREE.Material | undefined;
    for (const o of this.w.scene.children) {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m || !m.isMeshStandardMaterial || !m.polygonOffset || !m.bumpMap) continue;
      if (m.polygonOffsetFactor === -3 && m.color.getHexString() === 'd0d0d0') asphalt = m;
      if (m.polygonOffsetFactor === -2 && m.color.getHexString() === 'd6d3cc') walk = m;
    }
    if (!asphalt) { const ap = asphaltPBR(); asphalt = new THREE.MeshStandardMaterial({ color: '#d0d0d0', map: ap.map, roughnessMap: ap.roughnessMap, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); }
    if (!walk) { const sw = sidewalkPBR(); walk = new THREE.MeshStandardMaterial({ color: '#d6d3cc', map: sw.map, roughnessMap: sw.roughnessMap, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); }
    this.mats = {
      wall,
      color: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      groundColor: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      asphalt, walk,
    };
    // Düz zemin: mevcut çekirdek zeminin hemen altında genişleyen alan.
    const B = ix.bounds;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(B.maxX - B.minX + 800, B.maxZ - B.minZ + 800), new THREE.MeshLambertMaterial({ color: '#cbc6bc' }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((B.minX + B.maxX) / 2, -.12, (B.minZ + B.maxZ) / 2);
    ground.receiveShadow = true;
    this.root.add(ground);

    for (const [w, ni, p] of ix.roads) {
      const pts = pairs(p);
      addRoad(pts, w);
      addLifeRoad(pts, w, ni >= 0 ? ix.names[ni] : '');
    }
    addRouteRoads(ix.roads.map(r => pairs(r[2])));
    for (const k of ix.tiles) {
      const [i, j] = k.split('_').map(Number);
      this.tiles.set(k, { key: k, x0: i * ix.tile, z0: j * ix.tile, data: null, loading: false, failed: false, group: null, lod: 0, map: null });
    }
    // Eski ±540 m sınır duvarı: yerine mahalle sınırları geçer.
    {
      const isOld = (c: { minX: number; maxX: number; minZ: number; maxZ: number }) =>
        (c.minX === -545 && c.maxX === -540) || (c.minX === 540 && c.maxX === 545) ||
        (c.minZ === -545 && c.maxZ === -540) || (c.minZ === 540 && c.maxZ === 545);
      this.w.colliders = this.w.colliders.filter(c => !isOld(c));
    }
  }

  hoodAt(x: number, z: number): string {
    for (const [n, p] of this.hoods) if (inPoly(p, x, z)) return n;
    return '';
  }

  allowed(x: number, z: number) {
    if (x > -540 && x < 540 && z > -540 && z < 540) return true;
    return !!this.hoodAt(x, z);
  }

  collide(p: { x: number; z: number }, r: number) {
    this.grid.push(p, r);
  }
  solidAt(x: number, y: number, z: number) { return this.grid.solidAt(x, y, z); }

  /** Oyuncuyu iki mahalle ile eski alanın birleşiminde tut. */
  constrain(p: { x: number; z: number }): boolean {
    if (!this.index) return false;
    if (this.allowed(p.x, p.z)) { this.lastAllowed.x = p.x; this.lastAllowed.z = p.z; return false; }
    const prev = this.lastAllowed;
    if (this.allowed(p.x, prev.z)) p.z = prev.z;
    else if (this.allowed(prev.x, p.z)) p.x = prev.x;
    else { p.x = prev.x; p.z = prev.z; }
    this.lastAllowed.x = p.x; this.lastAllowed.z = p.z;
    return true;
  }


  private distance(t: Tile, x: number, z: number) {
    const S = this.index!.tile;
    return Math.hypot(Math.max(t.x0 - x, 0, x - t.x0 - S), Math.max(t.z0 - z, 0, z - t.z0 - S));
  }

  private fetchTile(t: Tile) {
    t.loading = true;
    this.json<TileData>(t.key).then(d => {
      t.data = d; t.loading = false;
    }).catch(e => { t.loading = false; t.failed = true; console.warn('[mahalle]', e); });
  }

  private clearMesh(t: Tile) {
    if (!t.group) return;
    this.root.remove(t.group);
    t.group.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); });
    t.group = null; t.lod = 0;
  }

  update(x: number, z: number, outside: boolean, force = false) {
    this.root.visible = outside;
    if (!this.index) return;
    const now = performance.now();
    if (!force && now - this.lastCheck < 33) return;
    this.lastCheck = now;
    const near = this.overview ? 4000 : this.mobile ? 150 : 220;
    const far = this.overview ? 4000 : this.mobile ? 430 : 650;
    let loading = 0;
    for (const t of this.tiles.values()) if (t.loading) loading++;
    const queue: { t: Tile; d: number }[] = [];
    for (const t of this.tiles.values()) {
      const d = this.distance(t, x, z);
      if (d > far + 100) {
        this.clearMesh(t);
        // Çarpışma verisi, üzerinde durulan alan dışından da kaldırılabilir; görsel veri atılır.
        if (d > far + 300) { t.data = null; }
        continue;
      }
      if (d <= far || t.group) queue.push({ t, d });
    }
    queue.sort((a, b) => a.d - b.d);
    let built = 0;
    for (const { t, d } of queue) {
      if (!t.data) {
        if (!t.loading && !t.failed && (loading < (this.overview ? 12 : 3))) { this.fetchTile(t); loading++; }
        continue;
      }
      this.ensureCollision(t);
      let want: 0 | 1 | 2 = d <= near ? 2 : d <= far ? 1 : 0;
      // sınırda gidip gelmeyi önle
      if (t.lod === 2 && d <= near + 30) want = 2;
      if (t.lod > 0 && want === 0) {
        if (d > far + 30) this.clearMesh(t);
        continue;
      }
      if (want && t.lod !== want) {
        this.build(t, want);
        built++;
        if (!this.overview && built >= (d < 30 ? 2 : 1)) break;
      }
    }
  }

  private collision = new Set<string>();
  private ensureCollision(t: Tile) {
    if (this.collision.has(t.key) || !t.data) return;
    this.collision.add(t.key);
    for (const b of t.data.b) {
      const p = pairs(b[2]), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
      const poly: Poly = { xs, zs, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), h: b[3] ? 9 : b[0] * 3 + .6 };
      this.grid.add(poly);
    }
  }

  private build(t: Tile, lod: 1 | 2) {
    const d = t.data!;
    this.clearMesh(t);
    const near = lod === 2;
    const walls = new Build(), roofs = new Build(), asphalt = new Build(), walk = new Build();
    const floor = new Build();
    const col = new THREE.Color(), roadCol = new THREE.Color('#66686b');
    let seed = 2166136261;
    for (const ch of t.key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

    for (const b of d.b) {
      const pts = pairs(b[2]);
      const h = b[3] ? 9 : b[0] * 3 + .6;
      const fv = (rnd() * 6) | 0, roof = ROOFS[(rnd() * ROOFS.length) | 0];
      let area = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) area += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
      // signed area in x/z; choose outward-facing winding
      const ordered = area > 0 ? pts : [...pts].reverse();
      let u = 0;
      for (let i = 0; i < ordered.length; i++) {
        const [ax, az] = ordered[i], [bx, bz] = ordered[(i + 1) % ordered.length];
        const L = Math.hypot(bx - ax, bz - az);
        const a = [ax, 0, az], bb = [bx, 0, bz], c = [bx, h, bz], dd = [ax, h, az];
        if (near) walls.quad(a, bb, c, dd, null, 'wall', [u, 0, u + L / 3.2, 0, u + L / 3.2, h / 3, u, h / 3], fv);
        else roofs.quad(a, bb, c, dd, col.set(WALLS[fv]), 'wall');
        u += L / 3.2;
      }
      const tri = THREE.ShapeUtils.triangulateShape(ordered.map(([x, z]) => new THREE.Vector2(x, z)), []);
      col.set(b[3] ? '#d9dde0' : roof);
      for (const q of tri) roofs.tri([ordered[q[0]][0], h, ordered[q[0]][1]], [ordered[q[1]][0], h, ordered[q[1]][1]], [ordered[q[2]][0], h, ordered[q[2]][1]], col, 'up');
      if (b[3] && near) {
        const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        const dome = new THREE.SphereGeometry(4, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
        const pos = dome.getAttribute('position'), idx = dome.getIndex()!;
        col.set('#b8c2c4');
        for (let i = 0; i < idx.count; i += 3) {
          const v = (k: number) => { const j = idx.getX(i + k); return [cx + pos.getX(j), h + pos.getY(j), cz + pos.getZ(j)]; };
          roofs.tri(v(0), v(1), v(2), col);
        }
        dome.dispose();
      }
    }

    const ribbon = (target: Build, p: P2[], hw: number, y: number, c: THREE.Color | null, caps: number) => {
      for (let i = 0; i < p.length - 1; i++) {
        const [ax, az] = p[i], [bx, bz] = p[i + 1];
        const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * hw, nz = (bx - ax) / l * hw;
        target.quad([ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], [ax - nx, y, az - nz], c, 'up');
      }
      for (const [x, z] of p) for (let k = 0; k < caps; k++) {
        const a0 = k / caps * Math.PI * 2, a1 = (k + 1) / caps * Math.PI * 2;
        target.tri([x, y, z], [x + Math.cos(a1) * hw, y, z + Math.sin(a1) * hw], [x + Math.cos(a0) * hw, y, z + Math.sin(a0) * hw], c, 'up');
      }
    };
    for (const [w, flat] of d.r) {
      const p = pairs(flat);
      if (near) {
        ribbon(asphalt, p, w / 2, .028, null, 8);
        if (w >= 8) ribbon(walk, p, w / 2 + 2.0, .018, null, 8);
      } else {
        ribbon(floor, p, w / 2, .028, roadCol, 0);
      }
    }
    for (const [c, flat] of d.a) {
      const p = pairs(flat);
      const tri = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []);
      col.set(c === 'g' ? '#6fa64a' : '#9a978f');
      for (const q of tri) floor.tri([p[q[0]][0], c === 'g' ? .008 : .012, p[q[0]][1]], [p[q[1]][0], c === 'g' ? .008 : .012, p[q[1]][1]], [p[q[2]][0], c === 'g' ? .008 : .012, p[q[2]][1]], col, 'up');
      // Parklara az sayıda basit ağaç
      if (near && c === 'g') {
        const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
        const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
        const n = Math.min(10, Math.floor((maxX - minX) * (maxZ - minZ) / 500));
        for (let i = 0; i < n; i++) {
          const x = minX + rnd() * (maxX - minX), z = minZ + rnd() * (maxZ - minZ);
          if (inPoly(p, x, z)) this.tree(roofs, x, z);
        }
      }
    }
    if (near) for (const [x, z] of pairs(d.t)) this.tree(roofs, x, z);

    const g = new THREE.Group(); g.name = 'district-' + t.key + '-' + lod;
    const add = (m: THREE.Mesh | null) => { if (m) g.add(m); };
    add(walls.mesh(this.mats.wall, { uv: true, facade: true, shadow: true }));
    add(roofs.mesh(this.mats.color, { shadow: !this.mobile }));
    add(asphalt.mesh(this.mats.asphalt, { tile: ASPHALT_TILE }));
    add(walk.mesh(this.mats.walk, { tile: SIDEWALK_TILE }));
    add(floor.mesh(this.mats.groundColor));
    t.group = g; t.lod = lod; this.root.add(g);
  }

  private tree(b: Build, x: number, z: number) {
    const trunk = new THREE.Color('#6b4a2e'), leaf = new THREE.Color('#4f8a3c');
    const N = 5;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
      b.quad([x + Math.cos(a0) * .22, 0, z + Math.sin(a0) * .22], [x + Math.cos(a1) * .22, 0, z + Math.sin(a1) * .22],
        [x + Math.cos(a1) * .22, 2.4, z + Math.sin(a1) * .22], [x + Math.cos(a0) * .22, 2.4, z + Math.sin(a0) * .22], trunk, 'auto');
      const p0 = [x + Math.cos(a0) * 1.8, 2, z + Math.sin(a0) * 1.8], p1 = [x + Math.cos(a1) * 1.8, 2, z + Math.sin(a1) * 1.8];
      b.tri(p0, p1, [x, 6.2, z], leaf);
    }
  }

  /** Küçük harita: mevcut 1100×1100 görüntünün dışını karolardan çiz. */
  drawMap(g: CanvasRenderingContext2D, x: number, z: number) {
    if (!this.index) return;
    const S = this.index.tile;
    for (const t of this.tiles.values()) {
      if (this.distance(t, x, z) > 500 || !t.data) continue;
      if (!t.map) {
        const c = document.createElement('canvas'); c.width = c.height = 120;
        const m = c.getContext('2d')!; m.scale(120 / S, 120 / S); m.translate(-t.x0, -t.z0);
        const path = (a: number[], close: boolean) => { m.beginPath(); for (let i = 0; i < a.length; i += 2) { if (i) m.lineTo(a[i], a[i + 1]); else m.moveTo(a[i], a[i + 1]); } if (close) m.closePath(); };
        for (const [c0, p] of t.data.a) { m.fillStyle = c0 === 'g' ? '#86b862' : '#b3afa6'; path(p, true); m.fill(); }
        m.lineCap = m.lineJoin = 'round';
        for (const [w, p] of t.data.r) { m.strokeStyle = w >= 10 ? '#f7d36b' : '#ffffff'; m.lineWidth = w + 1; path(p, false); m.stroke(); }
        m.fillStyle = '#a49d92';
        for (const b of t.data.b) { path(b[2], true); m.fill(); }
        t.map = c;
      }
      g.drawImage(t.map, t.x0, t.z0, S, S);
    }
  }

  street(x: number, z: number): { name: string; d: number } | null {
    if (!this.index) return null;
    let best = '', bd = 40;
    for (const [, ni, p] of this.index.roads) {
      if (ni < 0) continue;
      for (let i = 2; i < p.length; i += 2) {
        const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, L = dx * dx + dz * dz;
        const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0;
        const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < bd) { bd = d; best = this.index.names[ni]; }
      }
    }
    return best ? { name: best, d: bd } : null;
  }

  private cullList: { o: THREE.Object3D; sphere: THREE.Sphere }[] | null = null;
  private culled: THREE.Object3D[] = [];
  /** Eski şehrin sis içinde kalan uzak parçalarını yalnızca çizim sırasında gizle. */
  beginRender(x: number, z: number) {
    if (this.overview) return;
    if (!this.cullList) {
      this.cullList = [];
      const labels = new Set<THREE.Object3D>(this.w.labels);
      for (const o of this.w.scene.children) {
        const m = o as THREE.Mesh;
        const material = m.material as THREE.MeshStandardMaterial | undefined;
        const known = o.name === 'batchedStatic' || o.name === 'treesCrown' || o.name === 'treesTrunk' || labels.has(o);
        const building = m.isMesh && material && !Array.isArray(material) && (
          material === this.mats?.wall ||
          (material.vertexColors && material.roughness === .95 && material.side === THREE.DoubleSide && !material.map)
        );
        if (!known && !building) continue;
        let sphere: THREE.Sphere;
        o.updateMatrixWorld(true);
        if (labels.has(o)) sphere = new THREE.Sphere(o.getWorldPosition(new THREE.Vector3()), 8);
        else {
          if (!m.geometry) continue;
          if ((m as THREE.InstancedMesh).isInstancedMesh) {
            const im = m as THREE.InstancedMesh;
            if (!im.boundingSphere) im.computeBoundingSphere();
            if (!im.boundingSphere) continue;
            sphere = im.boundingSphere.clone().applyMatrix4(o.matrixWorld);
          } else {
            if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
            if (!m.geometry.boundingSphere) continue;
            sphere = m.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);
          }
        }
        this.cullList.push({ o, sphere });
      }
    }
    const limit = this.mobile ? 480 : 700;
    for (const { o, sphere } of this.cullList) {
      if (!o.visible) continue;
      const d = Math.hypot(o instanceof THREE.Sprite ? o.position.x - x : sphere.center.x - x, o instanceof THREE.Sprite ? o.position.z - z : sphere.center.z - z) - sphere.radius;
      const max = o instanceof THREE.Sprite ? 160 : limit;
      if (d > max) { o.visible = false; this.culled.push(o); }
    }
  }
  endRender() {
    for (const o of this.culled) o.visible = true;
    this.culled.length = 0;
  }

  stats() {
    let near = 0, far = 0, loading = 0, meshes = 0, buildings = 0, pending = 0;
    for (const t of this.tiles.values()) {
      if (t.lod === 2) near++; else if (t.lod === 1) far++;
      if (t.loading) loading++;
      if (t.data && !t.group) pending++;
      if (t.group) { meshes += t.group.children.length; buildings += t.data?.b.length ?? 0; }
    }
    return { ready: !!this.index, error: this.error, totalTiles: this.tiles.size, near, far, loading, pending, meshes, buildings, collisions: this.grid.polys.length };
  }
}
