import * as THREE from "three";
import { add, bake, boxG, coneG, cylG, glow, grp, halo, mat, radialTex, rand, rboxG, sphG, torG, canvasTex, pick } from "./kit";

export interface Palette { top: string; mid: string; horizon: string; bottom: string; sun: number; fog: number; cloud: number }

export const PALETTES: Record<string, Palette> = {
  menu: { top: "#2f7fe0", mid: "#79c3f5", horizon: "#ffd59a", bottom: "#f7b9a0", sun: 0xffe2a0, fog: 0xf6d2b4, cloud: 0xfff4ec },
  bridge: { top: "#3a6fd8", mid: "#8ab8f2", horizon: "#ffc98a", bottom: "#f0b0b8", sun: 0xffd890, fog: 0xf3cdb6, cloud: 0xfff1ea },
  hopper: { top: "#2a8ae8", mid: "#7fd0fa", horizon: "#fff0c4", bottom: "#d8ecff", sun: 0xfff2c0, fog: 0xdcecff, cloud: 0xffffff },
  broom: { top: "#4a5fd0", mid: "#a08ee8", horizon: "#ffb98a", bottom: "#e9a0c0", sun: 0xffd0a0, fog: 0xe8b8c8, cloud: 0xffeaf2 },
};

export function sky(scene: THREE.Scene, p: Palette) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(p.top) }, mid: { value: new THREE.Color(p.mid) },
      hor: { value: new THREE.Color(p.horizon) }, bot: { value: new THREE.Color(p.bottom) },
      sunDir: { value: new THREE.Vector3(-0.35, 0.16, -1).normalize() },
      sunCol: { value: new THREE.Color(p.sun) },
    },
    vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: `
      uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol;
      varying vec3 vP;
      void main(){
        vec3 d = normalize(vP);
        float h = d.y;
        vec3 c = h > 0.0 ? mix(hor, mid, smoothstep(0.0, 0.22, h)) : mix(hor, bot, smoothstep(0.0, -0.35, h));
        c = mix(c, top, smoothstep(0.18, 0.75, h));
        float s = max(dot(d, sunDir), 0.0);
        c += sunCol * (pow(s, 8.0) * 0.28 + pow(s, 60.0) * 0.45);
        c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.9985, 0.9992, s));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), m);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);
  scene.fog = new THREE.Fog(p.fog, 70, 260);
  const hemi = new THREE.HemisphereLight(0xe8f4ff, 0xc8a0b0, 1.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.1);
  sun.position.set(-8, 14, 10);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffc890, 1.0);
  rim.position.set(6, 6, -12);
  scene.add(rim);
  return dome;
}

const cloudCache = new Map<number, THREE.Group[]>();
export function puff(color = 0xffffff, scale = 1) {
  let list = cloudCache.get(color);
  if (!list) {
    list = [];
    const m = mat(color, { r: 1, e: color, ei: 0.42 });
    for (let v = 0; v < 4; v++) {
      const g = new THREE.Group();
      const n = 6 + v;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1) - 0.5;
        const r = 1.1 + (1 - Math.abs(t) * 2) * 1.1 + Math.random() * 0.5;
        const s = add(g, sphG(1, 12), m, t * 6, r * 0.35 + Math.random() * 0.3, (Math.random() - 0.5) * 1.6);
        s.scale.set(r, r * 0.82, r);
      }
      list.push(bake(g));
    }
    cloudCache.set(color, list);
  }
  const c = pick(list).clone();
  c.scale.setScalar(scale);
  c.rotation.y = Math.random() * Math.PI;
  return c;
}

export function crystal(parent: THREE.Object3D, color: number, h: number, x = 0, y = 0, z = 0, glowOn = true) {
  const g = grp(parent, x, y, z);
  const m = mat(color, { e: color, ei: 0.55, r: 0.2, m: 0.1 });
  const body = add(g, cylG(h * 0.16, h * 0.2, h * 0.7, 6), m, 0, h * 0.35, 0);
  body.rotation.y = 0.3;
  add(g, coneG(h * 0.16, h * 0.35, 6), m, 0, h * 0.875, 0).rotation.y = 0.3;
  if (glowOn) halo(g, color, h * 1.8, 0, h * 0.55, 0, 0.45);
  return g;
}

export function tree(parent: THREE.Object3D, x: number, y: number, z: number, s = 1, leaf = 0x3fbf7a) {
  const g = grp(parent, x, y, z);
  add(g, cylG(0.12, 0.2, 1.4, 6), mat(0x8a5a3c), 0, 0.7, 0);
  const lm = mat(leaf, { r: 0.8, e: leaf, ei: 0.08 });
  add(g, sphG(0.85, 10), lm, 0, 1.8, 0);
  add(g, sphG(0.6, 10), lm, 0.5, 1.5, 0.2);
  add(g, sphG(0.55, 10), lm, -0.45, 1.6, -0.2);
  g.scale.setScalar(s);
  return g;
}

export function lantern(parent: THREE.Object3D, x: number, y: number, z: number, s = 1) {
  const g = grp(parent, x, y, z);
  add(g, cylG(0.28, 0.22, 0.6, 8), glow(0xffc860), 0, 0, 0);
  add(g, cylG(0.3, 0.3, 0.08, 8), mat(0x8a4a2a), 0, 0.32, 0);
  add(g, cylG(0.24, 0.24, 0.08, 8), mat(0x8a4a2a), 0, -0.32, 0);
  halo(g, 0xffb040, 2.6, 0, 0, 0, 0.7);
  g.scale.setScalar(s);
  return g;
}

function rockGeo(r: number, h: number, seed: number) {
  const g = new THREE.CylinderGeometry(r, r * 0.08, h, 10, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const n = 1 + 0.12 * Math.sin(a * 3 + seed + y * 1.3) + 0.06 * Math.sin(a * 7 + seed * 2);
    if (y < h / 2 - 0.01) p.setXYZ(i, x * n, y, z * n);
  }
  g.computeVertexNormals();
  return g;
}

export function islandBase(r: number, depth = r * 1.3, grass = 0x46c47a, seed = 1) {
  const g = new THREE.Group();
  const rock = new THREE.Mesh(rockGeo(r, depth, seed), mat(0xb08a78, { r: 0.9, e: 0x6a4a50, ei: 0.15 }));
  rock.position.y = -depth / 2 - 0.2;
  g.add(rock);
  add(g, cylG(r * 1.02, r * 0.98, 0.5, 16), mat(0x8f6a5a, { r: 0.9 }), 0, -0.45, 0);
  add(g, cylG(r * 1.06, r * 1.04, 0.4, 20), mat(grass, { r: 0.85, e: grass, ei: 0.1 }), 0, -0.2, 0);
  return g;
}

const islandCache: THREE.Group[] = [];
function islandProto(v: number) {
  if (islandCache[v]) return islandCache[v];
  const r = 5;
  const g = islandBase(r, 7 + v, v % 2 ? 0x4cc985 : 0x3fbf86, v + 1);
  const leafs = [0x2fae6e, 0xff9ec4, 0x5fd08a, 0xf6c35b];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + v;
    tree(g, Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2, 0.9 + (i % 2) * 0.3, leafs[(i + v) % 4]);
  }
  const stone = mat(0xf3e6d0, { r: 0.7 });
  if (v % 2 === 0) {
    add(g, cylG(1.0, 1.2, 4, 10), stone, 0, 2, 0);
    add(g, coneG(1.5, 2.4, 10), mat(0x6a5ad8, { e: 0x3a2aa0, ei: 0.2 }), 0, 5.2, 0);
    add(g, sphG(0.25), glow(0xffd36a), 0, 6.5, 0);
    add(g, boxG(0.4, 0.7, 0.1), glow(0xffd36a), 0, 2.6, 1.1);
  } else {
    for (const sx of [-1.4, 1.4]) add(g, cylG(0.3, 0.35, 3, 8), stone, sx, 1.5, 0);
    add(g, torG(1.4, 0.3, Math.PI), stone, 0, 3, 0);
    add(g, rboxG(3.6, 0.3, 1, 0.1), stone, 0, 0.15, 0);
  }
  const baked = bake(g);
  const cc = v % 2 ? 0x67e8f9 : 0xffc94a;
  crystal(baked, cc, 1.8, 2.2, 0, 2.4).rotation.z = -0.2;
  crystal(baked, cc, 1.1, 2.8, 0, 2.0).rotation.z = -0.5;
  crystal(baked, 0xc4a0ff, 1.4, -2.6, 0, 1.8).rotation.z = 0.3;
  const under = crystal(baked, 0x67e8f9, 2.2, 0, -6.5 - v, 0);
  under.rotation.x = Math.PI;
  islandCache[v] = baked;
  return baked;
}
export function island(scale = 1, v = Math.floor(Math.random() * 4)) {
  const c = islandProto(v).clone();
  c.scale.setScalar(scale);
  c.rotation.y = Math.random() * Math.PI * 2;
  return c;
}

export class Scenery {
  items: { o: THREE.Object3D; base: number; ph: number; amp: number }[] = [];
  dust: THREE.Points;
  dustPos: Float32Array;
  constructor(public scene: THREE.Scene, public p: Palette, opts: { islands?: number; clouds?: number; lanterns?: number; spread?: number; low?: number; len?: number; dust?: number } = {}) {
    const len = (this.len = opts.len ?? 220);
    const spread = opts.spread ?? 18;
    const low = opts.low ?? -6;
    for (let i = 0; i < (opts.islands ?? 14); i++) {
      const side = i % 2 ? 1 : -1;
      const o = island(rand(0.7, 1.8));
      o.position.set(side * rand(spread, spread + 45), low + rand(-8, 14), -rand(-10, len));
      this.push(o, 0.6);
    }
    for (let i = 0; i < (opts.clouds ?? 26); i++) {
      const o = puff(p.cloud, rand(1.4, 3.2));
      const below = i % 3 !== 0;
      o.position.set(below ? rand(-60, 60) : (i % 2 ? 1 : -1) * rand(25, 80), below ? low - rand(14, 24) : rand(4, 30), -rand(-10, len));
      this.push(o, 0.4);
    }
    for (let i = 0; i < (opts.lanterns ?? 14); i++) {
      const side = i % 2 ? 1 : -1;
      const o = lantern(scene, side * rand(7, 26), rand(2, 14), -rand(0, len), rand(0.8, 1.4));
      this.items.push({ o, base: o.position.y, ph: Math.random() * 6, amp: 0.5 });
    }
    const n = opts.dust ?? 260;
    this.dustPos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      this.dustPos[i * 3] = rand(-30, 30);
      this.dustPos[i * 3 + 1] = rand(-8, 22);
      this.dustPos[i * 3 + 2] = -rand(-10, 120);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.dustPos, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, map: radialTex(), color: 0xffe08a, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.dust.frustumCulled = false;
    scene.add(this.dust);
  }
  len: number;
  private push(o: THREE.Object3D, amp: number) {
    this.scene.add(o);
    this.items.push({ o, base: o.position.y, ph: Math.random() * 6, amp });
  }
  update(t: number, dz: number, dt: number) {
    for (const it of this.items) {
      it.o.position.z += dz;
      if (it.o.position.z > 25) it.o.position.z -= this.len + 25;
      it.o.position.y = it.base + Math.sin(t * 0.8 + it.ph) * it.amp;
    }
    const a = this.dustPos;
    for (let i = 0; i < a.length; i += 3) {
      a[i + 2] += dz * 0.8 + dt * 0.5;
      a[i + 1] += Math.sin(t + i) * dt * 0.3;
      if (a[i + 2] > 12) a[i + 2] -= 130;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;
  }
}

let runeT: THREE.Texture | null = null;
export function runeTex() {
  runeT ??= canvasTex(128, 128, (c) => {
    c.strokeStyle = "#fff"; c.lineWidth = 6; c.lineCap = "round";
    c.beginPath(); c.arc(64, 64, 52, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 4 / 5;
      const x = 64 + Math.cos(a) * 40, y = 64 + Math.sin(a) * 40;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.stroke();
  });
  return runeT;
}

export function grimoire(scale = 1) {
  const g = new THREE.Group();
  const inner = grp(g);
  const cover = mat(0xffc531, { e: 0xffa000, ei: 0.6, m: 0.35, r: 0.3 });
  add(inner, rboxG(0.8, 1.05, 0.09, 0.03), cover, 0, 0, 0.15);
  add(inner, rboxG(0.8, 1.05, 0.09, 0.03), cover, 0, 0, -0.15);
  add(inner, rboxG(0.12, 1.05, 0.4, 0.04), mat(0xd98a10, { e: 0xc07000, ei: 0.4 }), -0.38, 0, 0);
  add(inner, boxG(0.7, 0.94, 0.22), mat(0xfff6dc, { e: 0xffe8b0, ei: 0.45 }), 0.03, 0, 0);
  for (const z of [0.21, -0.21]) {
    const gem = add(inner, new THREE.OctahedronGeometry(0.16), glow(0x7ff6ff), 0.03, 0.05, z);
    gem.scale.z = 0.4;
    add(inner, torG(0.24, 0.025), glow(0xfff3b0), 0.03, 0.05, z);
  }
  inner.rotation.z = 0.18;
  halo(g, 0xffc040, 3.0, 0, 0, 0, 0.8);
  g.scale.setScalar(scale);
  return g;
}

export function starCoin() {
  const g = new THREE.Group();
  const c = add(g, cylG(0.34, 0.34, 0.09, 16), mat(0xffd34a, { e: 0xffb000, ei: 0.65, m: 0.4, r: 0.25 }));
  c.rotation.x = Math.PI / 2;
  const s = add(g, new THREE.OctahedronGeometry(0.2), glow(0xffffff));
  s.scale.set(1, 1, 0.5);
  return g;
}

export function orb(color = 0xffe27a) {
  const g = new THREE.Group();
  add(g, new THREE.OctahedronGeometry(0.36), mat(color, { e: color, ei: 0.8, r: 0.2 })).scale.y = 1.3;
  add(g, torG(0.48, 0.025), glow(0xffffff)).rotation.x = 1.2;
  halo(g, color, 1.5, 0, 0, 0, 0.5);
  return g;
}
