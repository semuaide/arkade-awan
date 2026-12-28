import * as THREE from "three";
import { Game, type Action, type Hooks } from "./base";
import { add, bake, clamp, coneG, cylG, damp, glow, grp, halo, mat, pick, rand, rboxG, sphG, torG } from "./kit";
import { Mage } from "./mage";
import { PALETTES, Scenery, crystal, grimoire, orb } from "./world";

type K = "arch" | "pillar" | "ring" | "orb" | "book" | "rock";
interface E { k: K; o: THREE.Object3D; x: number; y: number; z: number; r: number; done?: boolean }

function arch() {
  const g = new THREE.Group();
  const st = mat(0xf3e6d0, { e: 0x7a6a58, ei: 0.2 });
  for (const s of [-1, 1]) {
    add(g, cylG(0.6, 0.75, 8, 10), st, s * 3.6, -1, 0);
    add(g, rboxG(1.8, 0.5, 1.8, 0.1), mat(0xe0ccb0), s * 3.6, 3, 0);
    add(g, coneG(0.75, 2, 10), mat(0xb08a78), s * 3.6, -6, 0).rotation.x = Math.PI;
  }
  add(g, torG(3.6, 0.6, Math.PI), st, 0, 3, 0);
  const b = bake(g);
  add(b, torG(3.0, 0.08, Math.PI), glow(0xffd36a), 0, 3, 0.5);
  crystal(b, 0xffc94a, 1.4, 0, 7, 0);
  return b;
}
function pillar() {
  const g = new THREE.Group();
  const c = pick([0x67e8f9, 0xc08aff, 0xff7ab0]);
  const m = mat(c, { e: c, ei: 0.5, r: 0.2 });
  add(g, cylG(1.0, 1.1, 9, 6), m, 0, 0, 0);
  add(g, coneG(1.0, 2.2, 6), m, 0, 5.6, 0);
  add(g, coneG(1.1, 2.2, 6), m, 0, -5.6, 0).rotation.x = Math.PI;
  add(g, torG(1.6, 0.08), glow(0xffffff), 0, 0, 0).rotation.x = Math.PI / 2;
  halo(g, c, 6, 0, 0, 0, 0.35);
  return g;
}
function rock() {
  const g = new THREE.Group();
  add(g, new THREE.DodecahedronGeometry(1.4), mat(0xb08a78, { e: 0x5a3a40, ei: 0.2 }));
  add(g, sphG(1.1, 10), mat(0x48c97c), 0, 0.8, 0).scale.y = 0.4;
  crystal(g, 0xff7ab0, 1.2, 0.3, 1, 0);
  return g;
}
function ring() {
  const g = new THREE.Group();
  add(g, torG(2.0, 0.16), glow(0xffd36a));
  add(g, torG(2.35, 0.06), glow(0xfff3c0));
  const inner = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(inner);
  halo(g, 0xffc040, 6, 0, 0, 0, 0.4);
  return g;
}

export class BroomGame extends Game {
  rider = grp(this.scene);
  mage: Mage;
  scenery = new Scenery(this.scene, PALETTES.broom, { islands: 16, clouds: 34, lanterns: 14, spread: 20, low: -10 });
  ents: E[] = [];
  x = 0; y = 0; tx = 0; ty = 0;
  vx = 0;
  speed = 20;
  boost = 0;
  nextZ = -40;
  bookClock = 40;
  bristle: THREE.Object3D;
  archP = arch();

  constructor(h: Hooks) {
    super(h, PALETTES.broom);
    this.baseFov = 60;
    const broom = grp(this.rider);
    const stick = add(broom, cylG(0.08, 0.1, 3.4, 8), mat(0xa06a3a, { e: 0x5a3010, ei: 0.2 }), 0, 0, -0.3);
    stick.rotation.x = Math.PI / 2;
    add(broom, sphG(0.12, 8), glow(0x67e8f9), 0, 0, -1.85);
    halo(broom, 0x67e8f9, 0.9, 0, 0, -1.85, 0.8);
    this.bristle = grp(broom, 0, 0, 1.4);
    const bm = mat(0xf0c060, { e: 0xc08020, ei: 0.45 });
    const b = add(this.bristle, coneG(0.24, 0.9, 12), bm, 0, 0, 0.3);
    b.rotation.x = -Math.PI / 2;
    add(this.bristle, torG(0.14, 0.05), glow(0xff6a8a), 0, 0, -0.1);
    halo(this.bristle, 0xffc040, 1.2, 0, 0, 0.7, 0.5);
    this.mage = new Mage(this.rider, { robe: 0x7a4ad8, cape: 0x2ab0c8, hat: 0x3a2a90 });
    this.mage.root.position.set(0, -0.7, 0.1);
    this.mage.pose = "ride";
    for (let i = 0; i < 6; i++) this.spawn("orb", 0, 0, -12 - i * 3);
    this.spawn("ring", 0, 0.5, -34);
    this.spawn("arch", 0, -1, -52);
    this.spawn("book", 0, 0.5, -52);
    this.spawn("pillar", -5, 0, -64);
    this.spawn("pillar", 5, 1, -70);
    this.nextZ = -84;
  }

  spawn(k: K, x: number, y: number, z: number) {
    let o: THREE.Object3D; let r = 1;
    switch (k) {
      case "arch": o = this.archP.clone(); r = 3; break;
      case "pillar": o = pillar(); r = 1.3; break;
      case "rock": o = rock(); r = 1.5; break;
      case "ring": o = ring(); r = 2.1; break;
      case "orb": o = orb(0xfff0a0); break;
      case "book": o = grimoire(1.1); break;
    }
    o.position.set(x, y, z);
    this.scene.add(o);
    this.ents.push({ k, o, x, y, z, r });
  }

  pattern(z: number) {
    const r = Math.random();
    const cx = rand(-4, 4), cy = rand(-2, 2.5);
    if (r < 0.3) {
      this.spawn("arch", cx, cy - 1, z);
      this.spawn("orb", cx, cy + 0.5, z + 6);
      this.spawn("orb", cx, cy + 0.5, z);
      this.spawn("orb", cx, cy + 0.5, z - 6);
    } else if (r < 0.55) {
      const gapX = rand(-4, 4);
      for (const s of [-1, 1]) this.spawn("pillar", gapX + s * 3.6, rand(-1, 1), z);
      for (let i = 0; i < 4; i++) this.spawn("orb", gapX, cy, z + 6 - i * 3);
    } else if (r < 0.75) {
      this.spawn("ring", cx, cy, z);
      for (let i = 1; i < 5; i++) this.spawn("orb", cx, cy, z - i * 3);
    } else {
      for (let i = 0; i < 2; i++) this.spawn("rock", rand(-6, 6), rand(-3, 3.5), z - i * 6);
    }
    this.bookClock -= 22;
    if (this.bookClock <= 0) { this.spawn("book", rand(-4, 4), rand(-1.5, 2.5), z - 14); this.bookClock = rand(70, 95); }
    return 28 + rand(3, 9);
  }

  action(a: Action) {
    const s = 2.2;
    if (a === "left") this.tx = clamp(this.tx - s, -6, 6);
    if (a === "right") this.tx = clamp(this.tx + s, -6, 6);
    if (a === "up") this.ty = clamp(this.ty + 1.6, -3, 4);
    if (a === "down") this.ty = clamp(this.ty - 1.6, -3, 4);
    this.sfx("move");
  }

  protected autoplay() {
    const t = this.ents.filter((e) => !e.done && e.z < -2 && e.z > -30 && (e.k === "book" || e.k === "ring" || e.k === "orb")).sort((a, b) => b.z - a.z)[0];
    if (t) { this.tx = t.x; this.ty = clamp(t.y, -3, 4); }
    for (const e of this.ents) {
      if ((e.k === "pillar" || e.k === "rock") && e.z < 0 && e.z > -18 && Math.abs(e.x - this.tx) < 2.6 && (e.k === "pillar" || Math.abs(e.y - this.ty) < 2.6)) {
        this.tx = clamp(e.x + (e.x > 3 ? -3.2 : e.x < -3 ? 3.2 : this.tx >= e.x ? 3.2 : -3.2), -6, 6);
      }
    }
  }

  protected step(dt: number) {
    const hs = 9;
    if (this.held.has("left")) this.tx = clamp(this.tx - hs * dt, -6, 6);
    if (this.held.has("right")) this.tx = clamp(this.tx + hs * dt, -6, 6);
    if (this.held.has("up")) this.ty = clamp(this.ty + hs * 0.8 * dt, -3, 4);
    if (this.held.has("down")) this.ty = clamp(this.ty - hs * 0.8 * dt, -3, 4);
    this.boost = Math.max(0, this.boost - dt);
    const base = Math.min(28, 20 + this.time * 0.18);
    this.speed = damp(this.speed, (base + (this.boost > 0 ? 18 : 0)) * (0.88 + 0.12 * this.ch), 4, dt);
    if (this.boost > 0) this.fovKick = Math.max(this.fovKick, 12);
    const dz = this.speed * dt;
    this.scenery.update(this.time, dz * 0.7, dt);
    this.nextZ += dz;
    while (this.nextZ > -180) this.nextZ -= this.pattern(this.nextZ);

    const px = this.x, py = this.y;
    this.x = damp(this.x, this.tx, 6, dt);
    this.y = damp(this.y, this.ty, 6, dt);
    const vx = (this.x - px) / Math.max(dt, 0.001), vy = (this.y - py) / Math.max(dt, 0.001);
    this.rider.position.set(this.x, this.y + Math.sin(this.time * 3) * 0.12, 0);
    this.rider.rotation.z = damp(this.rider.rotation.z, clamp(-vx * 0.06, -0.5, 0.5), 8, dt);
    this.rider.rotation.y = damp(this.rider.rotation.y, 0.35 + clamp(-vx * 0.03, -0.3, 0.3), 8, dt);
    this.rider.rotation.x = damp(this.rider.rotation.x, clamp(vy * 0.05, -0.35, 0.35), 8, dt);
    this.mage.update(dt, 1.2);
    this.rider.visible = this.invuln <= 0 || Math.floor(this.invuln * 12) % 2 === 0;
    this.rider.updateMatrixWorld(true);
    const tail = this.bristle.localToWorld(new THREE.Vector3(0, 0, 0.8));
    this.fx.emit(tail.x, tail.y, tail.z, this.boost > 0 ? 0x9ff6ff : 0xffb030, 1, 0.5, 0.28, 0, [0, -0.3, 2]);

    for (const e of this.ents) {
      e.z += dz;
      e.o.position.z = e.z;
      if (e.k === "orb" || e.k === "book") e.o.rotation.y += dt * 3;
      if (e.k === "ring") e.o.rotation.z += dt * 2;
      if (e.k === "rock") e.o.rotation.y += dt;
      if (e.k === "pillar") e.o.rotation.y += dt * 0.8;
      if (e.done || Math.abs(e.z) > 1.2 + dz) continue;
      const dx = this.x - e.x, dy = this.y + 0.4 - e.y;
      const d = Math.hypot(dx, dy);
      switch (e.k) {
        case "orb": if (d < 1.6) { e.done = true; e.o.visible = false; this.collectCoin(e.o.position); } break;
        case "book": if (d < 2.0) { e.done = true; e.o.visible = false; this.collectBook(e.o.position.clone()); } break;
        case "ring": if (d < e.r + 0.4) {
          e.done = true; this.boost = 2; this.score += 100; this.sfx("boost");
          this.fx.emit(e.x, e.y, e.z, 0xffd36a, 40, 10, 0.7, 0);
          this.float("Turbo Angin!", new THREE.Vector3(this.x, this.y + 2.5, 0), "#ffe27a");
        } break;
        case "arch":
          if (Math.abs(Math.abs(dx) - 3.6) < 0.8 && dy > -5 && dy < 3.5) { e.done = true; this.hurt(this.rider.position); }
          else if (Math.abs(dx) < 3 && dy > -5 && dy < 5) { e.done = true; this.score += 50; this.float("Gerbang +50", new THREE.Vector3(this.x, this.y + 2.5, 0), "#9ff6ff"); }
          break;
        case "pillar": if (Math.abs(dx) < e.r && Math.abs(dy) < 6.5) { e.done = true; this.hurt(this.rider.position); } break;
        case "rock": if (d < e.r + 0.2) { e.done = true; this.hurt(this.rider.position); } break;
      }
    }
    this.ents = this.ents.filter((e) => { if (e.z > 14) { this.scene.remove(e.o); return false; } return true; });
    this.fx.update(dt, dz * 0.08);
    const c = this.camera;
    c.position.x = damp(c.position.x, this.x * 0.9 + 1.2, 8, dt);
    c.position.y = damp(c.position.y, this.y + 3.0, 8, dt);
    c.position.z = 7.4;
    c.lookAt(this.x * 0.9, this.y + 0.2, -10);
  }
}
