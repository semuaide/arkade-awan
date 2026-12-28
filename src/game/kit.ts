import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const mats = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: number, opts: { e?: number; ei?: number; r?: number; m?: number; o?: number } = {}) {
  const key = color + JSON.stringify(opts);
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.r ?? 0.55,
      metalness: opts.m ?? 0.05,
      emissive: opts.e ?? 0x000000,
      emissiveIntensity: opts.ei ?? 1,
      transparent: opts.o !== undefined,
      opacity: opts.o ?? 1,
    });
    mats.set(key, m);
  }
  return m;
}
const basics = new Map<number, THREE.MeshBasicMaterial>();
export function glow(color: number) {
  let m = basics.get(color);
  if (!m) { m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); basics.set(color, m); }
  return m;
}

const geos = new Map<string, THREE.BufferGeometry>();
function cached(key: string, f: () => THREE.BufferGeometry) {
  let g = geos.get(key);
  if (!g) { g = f(); geos.set(key, g); }
  return g;
}
export const boxG = (w: number, h: number, d: number) => cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
export const rboxG = (w: number, h: number, d: number, r = 0.08) => cached(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)));
export const sphG = (r: number, s = 14) => cached(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.max(6, s - 4)));
export const cylG = (rt: number, rb: number, h: number, s = 14) => cached(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
export const capG = (r: number, l: number) => cached(`k${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10));
export const coneG = (r: number, h: number, s = 10) => cached(`n${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
export const torG = (r: number, t: number, arc = Math.PI * 2) => cached(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 8, 28, arc));

export function add(parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
export function grp(parent: THREE.Object3D | null, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}

/** Bake a group of static meshes into one mesh per material. */
export function bake(src: THREE.Object3D): THREE.Group {
  src.updateMatrixWorld(true);
  const inv = src.matrixWorld.clone().invert();
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  src.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const material = m.material as THREE.Material;
    let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const arr = buckets.get(material) ?? [];
    arr.push(g);
    buckets.set(material, arr);
  });
  const out = new THREE.Group();
  for (const [material, list] of buckets) {
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (merged) out.add(new THREE.Mesh(merged, material));
  }
  return out;
}

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

let glowTex: THREE.Texture | null = null;
export function radialTex() {
  glowTex ??= canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  return glowTex;
}
const spriteMats = new Map<string, THREE.SpriteMaterial>();
export function halo(parent: THREE.Object3D, color: number, size: number, x = 0, y = 0, z = 0, opacity = 0.8) {
  const k = color + ":" + opacity;
  let m = spriteMats.get(k);
  if (!m) {
    m = new THREE.SpriteMaterial({ map: radialTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    spriteMats.set(k, m);
  }
  const s = new THREE.Sprite(m);
  s.scale.set(size, size, 1);
  s.position.set(x, y, z);
  parent.add(s);
  return s;
}

export function skyDome(stops: [number, string][]) {
  const tex = canvasTex(4, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    for (const [o, col] of stops) g.addColorStop(o, col);
    c.fillStyle = g; c.fillRect(0, 0, 4, 256);
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10;
  return m;
}

export function blobShadow(parent: THREE.Object3D, size: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: radialTex(), color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  parent.add(m);
  return m;
}

export function cloud(scale = 1, color = 0xffffff) {
  const g = new THREE.Group();
  const m = mat(color, { r: 1, e: color, ei: 0.35 });
  const puffs: [number, number, number, number][] = [[0, 0, 0, 2], [2, -0.3, 0.2, 1.5], [-2, -0.4, 0, 1.4], [0.9, 0.9, -0.3, 1.3], [-0.9, 0.6, 0.4, 1.2]];
  for (const [x, y, z, r] of puffs) add(g, sphG(r, 10), m, x, y, z);
  const b = bake(g);
  b.scale.setScalar(scale);
  return b;
}

export function goldenBook(scale = 1) {
  const g = new THREE.Group();
  const inner = grp(g);
  const cover = mat(0xffc21a, { e: 0xff9a00, ei: 0.55, m: 0.4, r: 0.3 });
  add(inner, rboxG(0.78, 1.0, 0.08, 0.03), cover, 0, 0, 0.14);
  add(inner, rboxG(0.78, 1.0, 0.08, 0.03), cover, 0, 0, -0.14);
  add(inner, rboxG(0.1, 1.0, 0.36, 0.03), cover, -0.36, 0, 0);
  add(inner, boxG(0.68, 0.9, 0.22), mat(0xfff6dc, { e: 0xffe8b0, ei: 0.4 }), 0.03, 0, 0);
  add(inner, boxG(0.36, 0.12, 0.02), glow(0xffffff), 0.02, 0.22, 0.19);
  add(inner, boxG(0.1, 0.3, 0.04), mat(0xff3d6e, { e: 0xff3d6e, ei: 0.4 }), 0.15, -0.6, 0);
  inner.rotation.z = 0.15;
  halo(g, 0xffc040, 2.6, 0, 0, 0, 0.75);
  g.scale.setScalar(scale);
  return g;
}

export function coin() {
  const g = new THREE.Group();
  const c = add(g, cylG(0.36, 0.36, 0.1, 16), mat(0xffcc22, { e: 0xffa000, ei: 0.6, m: 0.5, r: 0.25 }));
  c.rotation.x = Math.PI / 2;
  const i = add(g, cylG(0.2, 0.2, 0.13, 6), mat(0xfff0a0, { e: 0xffd040, ei: 0.7 }));
  i.rotation.x = Math.PI / 2;
  return g;
}

export class Particles {
  private pts: THREE.Points;
  private pos: Float32Array;
  private col: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private max: Float32Array;
  private base: Float32Array;
  private grav: Float32Array;
  private i = 0;
  constructor(scene: THREE.Scene, private n = 600, size = 0.45) {
    this.pos = new Float32Array(n * 3).fill(-999);
    this.col = new Float32Array(n * 3);
    this.base = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n).fill(1);
    this.grav = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.col, 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: radialTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.pts.frustumCulled = false;
    scene.add(this.pts);
  }
  emit(x: number, y: number, z: number, color: number, count: number, speed = 6, life = 0.6, gravity = 8, dir?: [number, number, number]) {
    const c = new THREE.Color(color);
    for (let k = 0; k < count; k++) {
      const i = (this.i = (this.i + 1) % this.n);
      const j = i * 3;
      this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z;
      this.vel[j] = (Math.random() - 0.5) * speed + (dir?.[0] ?? 0);
      this.vel[j + 1] = (Math.random() - 0.3) * speed + (dir?.[1] ?? 0);
      this.vel[j + 2] = (Math.random() - 0.5) * speed + (dir?.[2] ?? 0);
      this.base[j] = c.r; this.base[j + 1] = c.g; this.base[j + 2] = c.b;
      this.life[i] = this.max[i] = life * (0.6 + Math.random() * 0.6);
      this.grav[i] = gravity;
    }
  }
  update(dt: number, dz = 0) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      const j = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.pos[j + 1] = -999; continue; }
      this.vel[j + 1] -= this.grav[i] * dt;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt + dz;
      const f = this.life[i] / this.max[i];
      this.col[j] = this.base[j] * f; this.col[j + 1] = this.base[j + 1] * f; this.col[j + 2] = this.base[j + 2] * f;
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
    this.pts.geometry.attributes.color.needsUpdate = true;
  }
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
