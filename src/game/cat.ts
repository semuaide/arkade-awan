import * as THREE from "three";
import { Game, type Action, type Hooks } from "./base";
import { add, bake, blobShadow, boxG, capG, clamp, coneG, cylG, damp, glow, grp, halo, mat, pick, rand, rboxG, sphG, torG } from "./kit";
import { PALETTES, Scenery, crystal, grimoire, islandBase, tree } from "./world";

/** Cute cat. Faces -Z. */
export class Cat {
  root = new THREE.Group();
  body = grp(this.root);
  head: THREE.Group;
  paws: THREE.Group[] = [];
  tail: THREE.Group[] = [];
  eyes: THREE.Group[] = [];
  t = 0;
  squash = 0;
  constructor(parent: THREE.Object3D) {
    parent.add(this.root);
    const fur = mat(0xffb36b, { e: 0xff8a40, ei: 0.12, r: 0.7 });
    const cream = mat(0xfff3e2, { e: 0xffe0c0, ei: 0.12, r: 0.7 });
    const stripe = mat(0xe8893a, { r: 0.7 });
    const pink = mat(0xff9ab8, { e: 0xff7090, ei: 0.25 });
    add(this.body, sphG(0.55, 18), fur, 0, 0.62, 0.1).scale.set(1, 0.9, 1.25);
    add(this.body, sphG(0.42, 14), cream, 0, 0.52, -0.25).scale.set(0.95, 0.9, 0.8);
    for (let i = 0; i < 3; i++) add(this.body, torG(0.5, 0.05, Math.PI), stripe, 0, 0.66, 0.05 + i * 0.22).scale.set(1.02, 0.95, 1);
    // paws
    for (const [x, z] of [[-0.28, -0.3], [0.28, -0.3], [-0.3, 0.5], [0.3, 0.5]]) {
      const pw = grp(this.body, x, 0.42, z);
      add(pw, capG(0.13, 0.16), fur, 0, -0.14, 0);
      add(pw, sphG(0.15, 10), cream, 0, -0.3, -0.04).scale.set(1, 0.75, 1.2);
      this.paws.push(pw);
    }
    // head
    this.head = grp(this.body, 0, 1.25, -0.35);
    add(this.head, sphG(0.55, 20), fur).scale.set(1.15, 0.95, 0.95);
    add(this.head, sphG(0.3, 14), cream, 0, -0.17, -0.36).scale.set(1.35, 0.75, 0.7);
    for (const s of [-1, 1]) {
      const ear = grp(this.head, s * 0.36, 0.38, 0);
      ear.rotation.z = -s * 0.35;
      add(ear, coneG(0.22, 0.42, 4), fur, 0, 0.14, 0).rotation.y = Math.PI / 4;
      const inner = add(ear, coneG(0.13, 0.28, 4), pink, 0, 0.1, -0.09);
      inner.rotation.y = Math.PI / 4; inner.scale.z = 0.4;
      const eye = grp(this.head, s * 0.22, 0.04, -0.47);
      add(eye, sphG(0.12, 14), mat(0x1e2a40, { r: 0.15 })).scale.set(0.95, 1.15, 0.5);
      add(eye, sphG(0.075, 10), mat(0x3ad0b0, { e: 0x20a090, ei: 0.5 }), 0, -0.02, -0.04).scale.set(1, 1.1, 0.4);
      add(eye, sphG(0.04, 8), glow(0xffffff), 0.04, 0.05, -0.07);
      add(eye, sphG(0.02, 6), glow(0xffffff), -0.04, -0.05, -0.07);
      this.eyes.push(eye);
      add(this.head, sphG(0.07, 8), pink, s * 0.38, -0.14, -0.4).scale.set(1.3, 0.7, 0.4);
      for (let i = 0; i < 3; i++) {
        const w = add(this.head, boxG(0.36, 0.015, 0.015), mat(0xffffff, { e: 0xffffff, ei: 0.4 }), s * 0.42, -0.14 - i * 0.05, -0.48);
        w.rotation.z = s * (0.15 - i * 0.15);
      }
      const m = add(this.head, torG(0.05, 0.012, Math.PI), mat(0x6a3040), s * 0.05, -0.2, -0.58);
      m.rotation.z = Math.PI;
    }
    add(this.head, sphG(0.05, 8), pink, 0, -0.1, -0.58).scale.set(1.3, 0.8, 0.7);
    for (let i = -1; i <= 1; i++) add(this.head, rboxG(0.06, 0.16, 0.05, 0.02), stripe, i * 0.12, 0.36, -0.38).rotation.x = -0.6;
    // tiny wizard hat
    const hat = grp(this.head, 0.12, 0.46, 0.05);
    hat.rotation.z = -0.25;
    const hm = mat(0x6a4ad8, { e: 0x4a2ab0, ei: 0.2 });
    add(hat, cylG(0.34, 0.34, 0.04, 16), hm);
    add(hat, coneG(0.2, 0.5, 14), hm, 0, 0.26, 0);
    add(hat, cylG(0.19, 0.21, 0.07, 14), mat(0xf6c95b, { e: 0xd99a20, ei: 0.4 }), 0, 0.05, 0);
    add(hat, sphG(0.05, 8), glow(0xffe27a), 0, 0.52, 0);
    // golden scarf + bow
    const gold = mat(0xf6c95b, { e: 0xe0a020, ei: 0.45, m: 0.3, r: 0.35 });
    add(this.body, torG(0.36, 0.09), gold, 0, 0.88, -0.25).rotation.x = Math.PI / 2 - 0.3;
    for (const s of [-1, 1]) {
      const bw = add(this.body, coneG(0.12, 0.22, 8), mat(0xff6a9a, { e: 0xff4a80, ei: 0.3 }), s * 0.12, 0.8, -0.66);
      bw.rotation.z = s * Math.PI / 2;
    }
    add(this.body, sphG(0.07, 8), glow(0x67e8f9), 0, 0.72, -0.7);
    // tail
    let parentT: THREE.Object3D = grp(this.body, 0, 0.7, 0.72);
    for (let i = 0; i < 6; i++) {
      const seg = grp(parentT, 0, i ? 0.2 : 0, 0);
      add(seg, sphG(0.13 - i * 0.008, 10), i === 5 ? cream : i % 2 ? stripe : fur, 0, 0.1, 0).scale.y = 1.3;
      this.tail.push(seg);
      parentT = seg;
    }
  }
  update(dt: number, moving: number, air: boolean) {
    this.t += dt;
    const t = this.t;
    this.squash = damp(this.squash, 0, 10, dt);
    const s = this.squash;
    this.body.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    const ph = t * 16;
    this.paws.forEach((p, i) => {
      const o = i === 0 || i === 3 ? 0 : Math.PI;
      p.rotation.x = air ? (i < 2 ? 0.9 : -0.9) : Math.sin(ph + o) * 0.8 * moving;
    });
    this.body.position.y = air ? 0 : Math.abs(Math.sin(ph)) * 0.08 * moving;
    this.head.rotation.z = Math.sin(t * 3) * 0.06;
    this.tail.forEach((seg, i) => {
      seg.rotation.x = i === 0 ? 0.9 : -0.28;
      seg.rotation.z = Math.sin(t * 5 - i * 0.7) * 0.22;
    });
    const blink = (t % 3.2) < 0.12 ? 0.15 : 1;
    this.eyes.forEach((e) => (e.scale.y = blink));
  }
}

function fish() {
  const g = new THREE.Group();
  const m = mat(0xffd34a, { e: 0xffb000, ei: 0.7, m: 0.3, r: 0.3 });
  add(g, sphG(0.4, 14), m).scale.set(1.3, 0.75, 0.45);
  const tail = add(g, coneG(0.3, 0.4, 4), m, 0.62, 0, 0);
  tail.rotation.z = Math.PI / 2; tail.scale.z = 0.3;
  add(g, sphG(0.06, 8), mat(0x1a1830), -0.28, 0.06, 0.16);
  add(g, sphG(0.06, 8), mat(0x1a1830), -0.28, 0.06, -0.16);
  halo(g, 0xffd040, 1.6, 0, 0, 0, 0.45);
  return g;
}

const PASTEL = [0xff9ec4, 0x9ad8ff, 0xc8a8ff, 0xa8f0c0, 0xffd59a];
function yarn(r: number, color: number) {
  const g = new THREE.Group();
  add(g, sphG(r, 18), mat(color, { e: color, ei: 0.18, r: 0.8 }));
  const lm = mat(new THREE.Color(color).offsetHSL(0, 0.05, -0.12).getHex(), { r: 0.8 });
  for (let i = 0; i < 5; i++) {
    const t = add(g, torG(r * 0.99, r * 0.05), lm);
    t.rotation.set(i * 0.7, i * 1.1, 0);
  }
  return g;
}
function storm() {
  const g = new THREE.Group();
  const m = mat(0x8a90b8, { e: 0x4a5078, ei: 0.3, r: 0.9 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.8], [0.7, -0.1, 0, 0.6], [-0.7, -0.1, 0.1, 0.6], [0.2, 0.45, 0, 0.55]]) add(g, sphG(r, 12), m, x, y, z);
  for (const s of [-1, 1]) add(g, boxG(0.22, 0.05, 0.05), mat(0x2a2a48), s * 0.25, 0.05, 0.78);
  const bolt = add(g, coneG(0.15, 0.6, 4), glow(0xffe27a), 0.1, -0.9, 0);
  bolt.rotation.z = Math.PI + 0.3;
  return g;
}

interface Thing { o: THREE.Object3D; kind: "fish" | "book" | "roll" | "storm"; v: THREE.Vector3; life: number; dead?: boolean }

export class CatGame extends Game {
  cat = new Cat(this.scene);
  shadow = blobShadow(this.scene, 1.8);
  scenery = new Scenery(this.scene, PALETTES.hopper, { islands: 12, clouds: 30, lanterns: 10, spread: 26, low: -4 });
  pos = new THREE.Vector3(0, 0, 2);
  vel = new THREE.Vector3();
  dir = new THREE.Vector2(0, 0);
  face = Math.PI;
  vy = 0;
  dashT = 0;
  dashCd = 0;
  things: Thing[] = [];
  tramps: { o: THREE.Object3D; x: number; z: number; s: number }[] = [];
  R = 9;
  spawnT = 0;
  hazardT = 2;
  bookT = 3;
  tiles: THREE.Mesh[] = [];
  moveTarget: THREE.Vector3 | null = null;

  constructor(h: Hooks) {
    super(h, PALETTES.hopper);
    const base = islandBase(this.R + 1, 9, 0xbfe8ff, 3);
    this.scene.add(bake(base));
    const tileG = cylG(1.05, 1.05, 0.2, 6);
    const cols = [0xf4f8ff, 0xffd6ea, 0xcdeeff, 0xffecc0, 0xddd2ff];
    const tg = new THREE.Group();
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const x = i * 1.85 + (j % 2 ? 0.92 : 0), z = j * 1.6;
      if (Math.hypot(x, z) > this.R + 0.3) continue;
      const c = cols[Math.abs(i * 7 + j * 3) % cols.length];
      add(tg, tileG, mat(c, { e: c, ei: 0.12, r: 0.6 }), x, 0.0, z);
    }
    this.scene.add(bake(tg));
    add(this.scene, torG(this.R + 1.1, 0.14), glow(0xffd36a), 0, 0.05, 0).rotation.x = Math.PI / 2;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const x = Math.cos(a) * (this.R + 1.3), z = Math.sin(a) * (this.R + 1.3);
      if (z > 4) continue;
      if (i % 2) tree(this.scene, x, 0, z, 0.9, pick([0xff9ec4, 0x7fd8a0]));
      else crystal(this.scene, pick([0x67e8f9, 0xc8a8ff]), 1.4, x, 0, z);
    }
    [[-4.5, -3], [4.5, -2.5], [0, -6], [-3.5, 4], [4, 4]].forEach(([x, z], i) => {
      const o = yarn(1.1, PASTEL[i]);
      o.position.set(x, 0.55, z);
      o.scale.y = 0.55;
      this.scene.add(o);
      add(this.scene, torG(1.25, 0.06), glow(0xffffff), x, 0.15, z).rotation.x = Math.PI / 2;
      this.tramps.push({ o, x, z, s: 0 });
    });
    this.cat.root.scale.setScalar(1.6);
    for (let i = 0; i < 6; i++) this.spawnTreat("fish");
    this.spawnTreat("book", 0, -2);
    this.spawnHazard("roll");
    this.camera.position.set(0, 9, 13);
    this.baseFov = 52;
    this.camera.lookAt(0, 0, 0);
  }

  randSpot(minD = 3) {
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2, d = rand(1, this.R - 1.2);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x - this.pos.x, z - this.pos.z) > minD && !this.tramps.some((t) => Math.hypot(t.x - x, t.z - z) < 1.6)) return [x, z];
    }
    return [0, 0];
  }
  spawnTreat(kind: "fish" | "book", x?: number, z?: number) {
    const [rx, rz] = this.randSpot();
    const o = kind === "fish" ? fish() : grimoire(1.0);
    o.position.set(x ?? rx, 1.1, z ?? rz);
    this.scene.add(o);
    this.things.push({ o, kind, v: new THREE.Vector3(), life: 0 });
  }
  spawnHazard(kind: "roll" | "storm") {
    const a = Math.random() * Math.PI * 2;
    const o = kind === "roll" ? yarn(0.7, pick([0xff5a7a, 0xff8a3a, 0xe04ad0])) : storm();
    const d = this.R - 0.8;
    o.position.set(Math.cos(a) * d, kind === "roll" ? 0.8 : 1.6, Math.sin(a) * d);
    if (Math.hypot(o.position.x - this.pos.x, o.position.z - this.pos.z) < 6) o.position.multiplyScalar(-1).setY(kind === "roll" ? 0.8 : 1.6);
    const v = new THREE.Vector3(-o.position.x, 0, -o.position.z).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), rand(-0.6, 0.6));
    v.multiplyScalar(kind === "roll" ? rand(2.0, 2.8) : 1.1);
    this.scene.add(o);
    this.things.push({ o, kind, v, life: 0 });
  }

  action(a: Action) {
    if (a === "dash") this.leap();
  }
  leap() {
    if (this.dashCd > 0) return;
    this.dashCd = 0.6;
    this.dashT = 0.28;
    if (this.pos.y <= 0.01) this.vy = 8;
    this.cat.squash = -0.15;
    this.sfx("jump");
    this.fx.emit(this.pos.x, this.pos.y + 0.3, this.pos.z, 0xffc0e0, 14, 4, 0.4, 1);
  }
  /** swipe/drag steering */
  steer(x: number, y: number) { this.dir.set(x, y); }

  protected autoplay() {
    const targets = this.things.filter((t) => !t.dead && (t.kind === "book" || t.kind === "fish"));
    targets.sort((a, b) => (a.kind === "book" ? -6 : 0) + a.o.position.distanceTo(this.pos) - ((b.kind === "book" ? -6 : 0) + b.o.position.distanceTo(this.pos)));
    const t = targets[0];
    if (!t) return;
    const d = new THREE.Vector2(t.o.position.x - this.pos.x, t.o.position.z - this.pos.z);
    for (const h of this.things) {
      if (h.kind !== "roll" && h.kind !== "storm") continue;
      const hd = Math.hypot(h.o.position.x - this.pos.x, h.o.position.z - this.pos.z);
      if (hd < 3) { d.x -= (h.o.position.x - this.pos.x) * 3; d.y -= (h.o.position.z - this.pos.z) * 3; if (hd < 1.8) this.leap(); }
    }
    if (d.length() > 0.1) this.dir.copy(d.normalize());
  }

  protected step(dt: number) {
    let mx = 0, mz = 0;
    if (this.held.has("left")) mx -= 1;
    if (this.held.has("right")) mx += 1;
    if (this.held.has("up")) mz -= 1;
    if (this.held.has("down")) mz += 1;
    if (!mx && !mz) { mx = this.dir.x; mz = this.dir.y; }
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    this.dashT -= dt; this.dashCd -= dt;
    const sp = this.dashT > 0 ? 15 : 7.5;
    if (this.dashT > 0 && len < 0.1) { mx = -Math.sin(this.face); mz = -Math.cos(this.face); }
    this.vel.x = damp(this.vel.x, mx * sp, 12, dt);
    this.vel.z = damp(this.vel.z, mz * sp, 12, dt);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const rr = Math.hypot(this.pos.x, this.pos.z);
    if (rr > this.R - 0.6) { this.pos.x *= (this.R - 0.6) / rr; this.pos.z *= (this.R - 0.6) / rr; }
    const moving = clamp(Math.hypot(this.vel.x, this.vel.z) / 6, 0, 1);
    if (moving > 0.1) {
      const target = Math.atan2(-this.vel.x, -this.vel.z);
      let diff = target - this.face;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.face += diff * (1 - Math.exp(-14 * dt));
    }
    this.vy -= 26 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= 0) {
      if (this.vy < -6) { this.cat.squash = 0.22; this.fx.emit(this.pos.x, 0.2, this.pos.z, 0xffffff, 10, 3, 0.4, 1); }
      this.pos.y = 0; this.vy = 0;
    }
    for (const t of this.tramps) {
      t.s = damp(t.s, 0, 8, dt);
      t.o.scale.y = 0.55 - t.s * 0.3;
      if (this.pos.y < 0.8 && this.vy <= 0 && Math.hypot(this.pos.x - t.x, this.pos.z - t.z) < 1.3) {
        this.vy = 13; t.s = 1; this.sfx("spring");
        this.fx.emit(t.x, 1, t.z, 0xffb0d8, 24, 6, 0.6, 3);
        this.score += 30;
        // bonus fish in the air
        const f = fish(); f.position.set(t.x, 3.6, t.z); this.scene.add(f);
        this.things.push({ o: f, kind: "fish", v: new THREE.Vector3(0, 1, 0), life: 0 });
      }
    }
    this.cat.root.position.set(this.pos.x, this.pos.y + 0.1, this.pos.z);
    this.cat.root.rotation.y = this.face;
    this.cat.update(dt, moving, this.pos.y > 0.05);
    this.cat.root.visible = this.invuln <= 0 || Math.floor(this.invuln * 12) % 2 === 0;
    this.shadow.position.set(this.pos.x, 0.13, this.pos.z);
    if (this.dashT > 0) this.fx.emit(this.pos.x, this.pos.y + 0.8, this.pos.z, 0xffe27a, 2, 1, 0.4, 0);

    this.spawnT -= dt; this.bookT -= dt; this.hazardT -= dt;
    const fishN = this.things.filter((t) => t.kind === "fish").length;
    if (this.spawnT <= 0 && fishN < 7) { this.spawnTreat("fish"); this.spawnT = 0.6; }
    if (this.bookT <= 0) { if (this.things.filter((t) => t.kind === "book").length < 2) this.spawnTreat("book"); this.bookT = 3.4; }
    if (this.hazardT <= 0) {
      const hz = this.things.filter((t) => t.kind === "roll" || t.kind === "storm").length;
      if (hz < 1 + Math.floor(this.time / 18)) this.spawnHazard(Math.random() < 0.6 ? "roll" : "storm");
      this.hazardT = 5.2;
    }
    for (const t of this.things) {
      t.life += dt;
      const o = t.o;
      if (t.kind === "fish" || t.kind === "book") {
        o.rotation.y += dt * 3;
        const baseY = t.v.y ? 3.6 : 1.1;
        o.position.y = baseY + Math.sin(this.time * 4 + o.position.x) * 0.15;
        if (t.v.y && t.life > 3) t.dead = true;
        const d = Math.hypot(o.position.x - this.pos.x, o.position.z - this.pos.z);
        if (d < 1.4 && Math.abs(o.position.y - (this.pos.y + 1)) < 1.6) {
          t.dead = true;
          if (t.kind === "book") this.collectBook(o.position.clone());
          else { this.collectCoin(o.position, "meow"); this.score += 20; this.float("Ikan Cahaya!", o.position.clone().setY(o.position.y + 1), "#ffe9a0"); }
        }
        continue;
      }
      if (t.kind === "storm") {
        const to = new THREE.Vector3(this.pos.x - o.position.x, 0, this.pos.z - o.position.z).normalize().multiplyScalar(1.5);
        t.v.lerp(to, dt * 0.8);
        o.position.y = 1.6 + Math.sin(this.time * 2 + t.life) * 0.2;
        if (t.life > 12) t.dead = true;
      } else {
        o.rotation.x += t.v.z * dt * 1.4;
        o.rotation.z -= t.v.x * dt * 1.4;
        if (t.life > 14) t.dead = true;
      }
      o.position.addScaledVector(t.v, dt);
      const r = Math.hypot(o.position.x, o.position.z);
      if (r > this.R - 0.7) {
        const n = new THREE.Vector3(o.position.x, 0, o.position.z).normalize();
        t.v.reflect(n);
        o.position.x = n.x * (this.R - 0.7); o.position.z = n.z * (this.R - 0.7);
      }
      const d = Math.hypot(o.position.x - this.pos.x, o.position.z - this.pos.z);
      if (d < 1.0 && this.pos.y < 1.0 && this.dashT <= 0) {
        if (this.hurt(this.pos)) t.dead = true;
      }
    }
    this.things = this.things.filter((t) => { if (t.dead) { this.scene.remove(t.o); return false; } return true; });
    this.scenery.update(this.time, 1.5 * dt, dt);
    this.fx.update(dt);
    const c = this.camera;
    const portrait = this.aspect < 1;
    c.position.x = damp(c.position.x, this.pos.x * 0.7, 3, dt);
    c.position.y = damp(c.position.y, portrait ? 9.5 : 8, 3, dt);
    c.position.z = damp(c.position.z, this.pos.z * 0.7 + (portrait ? 11.5 : 10), 3, dt);
    c.lookAt(this.pos.x * 0.7, 0.8, this.pos.z * 0.7 - 1.5);
  }
}
