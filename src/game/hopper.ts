import * as THREE from "three";
import { Game, type Action, type Hooks } from "./base";
import { add, bake, blobShadow, clamp, cylG, damp, glow, grp, halo, mat, pick, rand, sphG, torG } from "./kit";
import { Mage } from "./mage";
import { PALETTES, Scenery, crystal, grimoire, islandBase, orb, runeTex, tree } from "./world";

interface Plat { o: THREE.Group; x: number; y: number; z: number; r: number; move: number; ph: number; bx: number; spring?: THREE.Object3D; sx: number; sz: number; kind: string }
interface Item { o: THREE.Object3D; book: boolean; y: number; dead?: boolean }

const protos = new Map<string, THREE.Group>();
function platProto(kind: string, r: number) {
  const key = kind + r;
  let p = protos.get(key);
  if (p) return p;
  const g = new THREE.Group();
  if (kind === "grass") {
    g.add(islandBase(r, r * 1.1, 0x48c97c, r));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      add(g, sphG(0.12, 6), glow(pick([0xffe27a, 0xff9ac4, 0xffffff])), Math.cos(a) * r * 0.8, 0.08, Math.sin(a) * r * 0.8);
    }
  } else if (kind === "marble") {
    add(g, cylG(r, r * 0.92, 0.6, 24), mat(0xe8d6c0, { e: 0x6a5a48, ei: 0.12 }), 0, -0.3, 0);
    add(g, cylG(r * 0.9, r * 0.2, r * 0.9, 12), mat(0xd8c8b8), 0, -0.6 - r * 0.45, 0);
    add(g, cylG(r * 0.62, r * 0.62, 0.02, 24), mat(0xc9b8e8), 0, 0.01, 0);
    add(g, cylG(r * 0.5, r * 0.5, 0.03, 24), mat(0xe0ccb4), 0, 0.015, 0);
  } else {
    add(g, cylG(r, r * 0.8, 0.5, 8), mat(0xa898e0, { e: 0x5a48a0, ei: 0.25 }), 0, -0.25, 0);
    add(g, cylG(r * 0.8, 0.1, r, 8), mat(0x8a78c8, { e: 0x4a38a0, ei: 0.25 }), 0, -0.5 - r / 2, 0);
  }
  p = bake(g);
  const edge = add(p, torG(r * 1.04, 0.09), glow(kind === "stone" ? 0x67e8f9 : 0xffd36a), 0, -0.05, 0);
  edge.rotation.x = Math.PI / 2;
  if (kind === "grass" && r >= 3.6) {
    tree(p, r * 0.65, 0, -r * 0.4, 0.8, pick([0xff9ec4, 0x2fae6e]));
    crystal(p, 0x67e8f9, 1.0, -r * 0.7, 0, -r * 0.3);
  }
  if (kind === "stone") crystal(p, 0x67e8f9, 1.2, 0, -r - 0.3, 0).rotation.x = Math.PI;
  protos.set(key, p);
  return p;
}

function springObj() {
  const g = new THREE.Group();
  add(g, cylG(0.8, 0.9, 0.2, 16), mat(0xf6c95b, { e: 0xc08010, ei: 0.4 }), 0, 0.1, 0);
  for (let i = 0; i < 3; i++) add(g, torG(0.5, 0.07), glow(0x67e8f9), 0, 0.3 + i * 0.18, 0).rotation.x = Math.PI / 2;
  const top = add(g, cylG(0.75, 0.75, 0.15, 16), mat(0xff7ab0, { e: 0xff4a90, ei: 0.5 }), 0, 0.85, 0);
  const r = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: runeTex(), color: 0xffffff, transparent: true, depthWrite: false }));
  r.rotation.x = -Math.PI / 2; r.position.y = 0.09; top.add(r);
  halo(g, 0xff7ab0, 2.6, 0, 0.8, 0, 0.6);
  return g;
}

export class HopperGame extends Game {
  mage = new Mage(this.scene, { robe: 0x2fa58a, cape: 0xf0a030, hat: 0x2a6a8a });
  shadow = blobShadow(this.scene, 1.5);
  scenery = new Scenery(this.scene, PALETTES.hopper, { islands: 14, clouds: 34, lanterns: 10, spread: 18, low: -8 });
  plats: Plat[] = [];
  items: Item[] = [];
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  tx = 0;
  jumps = 0;
  onGround = true;
  cur: Plat;
  last: Plat;
  count = 0;
  coyote = 0;
  speed = 7.2;
  flipT = 0;
  world = grp(this.scene);

  constructor(h: Hooks) {
    super(h, PALETTES.hopper);
    const start = this.addPlat(0, 0, 0, 4, "grass");
    this.mage.root.rotation.y = 0.25;
    this.cur = this.last = start;
    for (let i = 0; i < 16; i++) this.nextPlat();
    this.camera.position.set(0, 5, 9);
  }

  addPlat(x: number, y: number, z: number, r: number, kind: string) {
    const o = platProto(kind, r).clone();
    o.position.set(x, y, z);
    this.world.add(o);
    const p: Plat = { o, x, y, z, r, move: 0, ph: Math.random() * 6, bx: x, sx: 0, sz: 0, kind };
    this.plats.push(p);
    return p;
  }
  item(x: number, y: number, z: number, book: boolean) {
    const o = book ? grimoire(0.95) : orb(0xffd36a);
    if (!book) o.scale.setScalar(0.7);
    o.position.set(x, y, z);
    this.world.add(o);
    this.items.push({ o, book, y });
  }
  nextPlat() {
    const prev = this.plats[this.plats.length - 1];
    this.count++;
    const kind = this.count % 5 === 3 ? "stone" : this.count % 2 ? "marble" : "grass";
    const r = kind === "stone" ? 2.8 : pick([3.2, 3.6, 4]);
    const springPrev = !!prev.spring;
    const gap = springPrev ? 5 : rand(2.4, 3.2);
    const z = prev.z - prev.r - gap - r;
    const x = clamp(prev.bx + rand(-2.5, 2.5), -3.5, 3.5);
    const y = clamp(prev.y + (springPrev ? 1.5 : rand(-0.8, 0.8)), -2, 5);
    const p = this.addPlat(x, y, z, r, kind);
    if (kind === "stone") p.move = 1.2;
    if (this.count % 4 === 2 && kind !== "stone") {
      p.spring = springObj();
      p.sx = 0; p.sz = -r * 0.3;
      p.spring.position.set(p.sx, 0, p.sz);
      p.o.add(p.spring);
    }
    if (springPrev) {
      this.item((prev.bx + x) / 2, prev.y + 4.5, prev.z - prev.r - gap / 2, this.count % 8 === 3);
      for (let i = 1; i < 4; i++) this.item(prev.bx + (x - prev.bx) * i / 4, prev.y + 2 + i * 1.2, prev.z - i * 2.2, false);
    } else {
      if (this.count % 3 === 1) this.item(x, y + 1.3, z + r * 0.4, true);
      else for (let i = 0; i < 3; i++) this.item(prev.bx + (x - prev.bx) * (i + 1) / 4, Math.max(prev.y, y) + 1.6 + (i === 1 ? 0.6 : 0), prev.z - prev.r - gap * (i / 2), false);
    }
  }

  action(a: Action) {
    if (a === "left") this.tx = clamp(this.tx - 1.6, -6, 6);
    if (a === "right") this.tx = clamp(this.tx + 1.6, -6, 6);
    if (a === "up") this.jump();
    if (a === "down" && !this.onGround) { this.vel.y = -20; this.sfx("slide"); }
  }
  jump() {
    if (this.onGround || this.coyote > 0) {
      this.vel.y = 12; this.onGround = false; this.coyote = 0; this.jumps = 1; this.flipT = 0;
      this.mage.squash = -0.15; this.sfx("jump");
      this.fx.emit(this.pos.x, this.pos.y + 0.1, this.pos.z, 0xfff0b0, 14, 4, 0.5, 1);
    } else if (this.jumps < 2) {
      this.vel.y = 10.5; this.jumps = 2; this.flipT = 0.001; this.sfx("jump");
      this.fx.emit(this.pos.x, this.pos.y + 0.2, this.pos.z, 0x9ff6ff, 18, 5, 0.5, 1);
    }
  }

  platAt(x: number, z: number) {
    for (const p of this.plats) if (Math.hypot(p.x - x, p.z - z) < p.r + 0.35) return p;
    return undefined;
  }
  nextAhead() {
    return this.plats.find((p) => p !== this.cur && p.z - p.r < this.pos.z && p.z < this.cur.z) ?? this.plats.find((p) => p.z < this.pos.z);
  }

  protected autoplay() {
    const n = this.nextAhead();
    if (n) this.tx = n.x;
    if (this.onGround && this.cur.spring) this.tx = this.cur.x + this.cur.sx;
    if (this.onGround && !this.platAt(this.pos.x, this.pos.z - 0.8)) this.jump();
    if (!this.onGround && this.vel.y < 0 && this.jumps < 2 && n && this.pos.y < n.y + 0.3 && !this.platAt(this.pos.x, this.pos.z)) this.jump();
  }

  protected step(dt: number) {
    this.speed = Math.min(9.6, 7.2 + this.time * 0.05) * (0.88 + 0.12 * this.ch);
    if (this.held.has("left")) this.tx = clamp(this.tx - 7 * dt, -6, 6);
    if (this.held.has("right")) this.tx = clamp(this.tx + 7 * dt, -6, 6);
    for (const p of this.plats) {
      if (p.move) { p.x = p.bx + Math.sin(this.time * 1.4 + p.ph) * p.move; p.o.position.x = p.x; }
      if (p.spring) p.spring.scale.y = damp(p.spring.scale.y, 1, 8, dt);
    }
    // gentle landing assist toward the next island
    if (!this.onGround && !this.held.has("left") && !this.held.has("right")) {
      const n = this.nextAhead();
      if (n && Math.abs(n.x - this.tx) < n.r + 1.5) this.tx = damp(this.tx, n.x, 2.5, dt);
    }
    const px = this.pos.x;
    this.pos.x = damp(this.pos.x, this.tx, 7, dt);
    this.mage.lean = clamp((px - this.pos.x) / Math.max(dt, 0.001) * 0.04, -0.35, 0.35);
    // slow forward drift while falling over an island so landings are forgiving
    const over = !this.onGround && this.vel.y < 0 && this.platAt(this.pos.x, this.pos.z);
    this.pos.z -= this.speed * dt * (over && over !== this.cur ? 0.45 : 1);
    const prevY = this.pos.y;
    this.vel.y -= 28 * dt;
    this.pos.y += this.vel.y * dt;
    const under = this.platAt(this.pos.x, this.pos.z);
    if (under && this.vel.y <= 0 && prevY >= under.y - 0.35 && this.pos.y <= under.y) {
      if (!this.onGround) {
        this.mage.squash = 0.25;
        this.fx.emit(this.pos.x, under.y + 0.1, this.pos.z, 0xfff0b0, 16, 4, 0.45, 1);
        this.score += 20;
      }
      this.pos.y = under.y; this.vel.y = 0; this.onGround = true; this.jumps = 0; this.cur = under; this.last = under; this.flipT = 0;
      if (under.move) this.tx = damp(this.tx, under.x, 2, dt);
    } else if (this.onGround && (!under || this.pos.y > under.y + 0.05)) {
      this.onGround = false; this.coyote = 0.2; this.jumps = 1;
    }
    if (this.coyote > 0) this.coyote -= dt;
    if (this.onGround && this.cur.spring) {
      const s = this.cur;
      if (Math.hypot(this.pos.x - (s.x + s.sx), this.pos.z - (s.z + s.sz)) < 1.1) {
        this.vel.y = 16; this.onGround = false; this.jumps = 1; this.flipT = 0.001; this.coyote = 0;
        s.spring!.scale.y = 0.4;
        this.sfx("spring"); this.fovKick = 6;
        this.fx.emit(this.pos.x, this.pos.y + 0.5, this.pos.z, 0xff7ab0, 30, 7, 0.6, 3);
        this.float("Lompatan Super!", this.pos.clone().setY(this.pos.y + 2.5), "#ffb0d0");
      }
    }
    if (this.pos.y < this.last.y - 9) {
      this.invuln = 0;
      this.hurt(this.pos);
      if (this.over) return;
      const p = this.last;
      this.pos.set(p.x, p.y + 1, p.z + p.r * 0.3);
      this.tx = p.x; this.vel.y = 0; this.onGround = false; this.jumps = 1;
    }
    // generate and cull
    while (this.plats[this.plats.length - 1].z > this.pos.z - 150) this.nextPlat();
    this.plats = this.plats.filter((p) => { if (p.z > this.pos.z + 20 && p !== this.last) { this.world.remove(p.o); return false; } return true; });
    for (const it of this.items) {
      it.o.rotation.y += dt * 2.5;
      it.o.position.y = it.y + Math.sin(this.time * 3 + it.o.position.z) * 0.15;
      const d = it.o.position.distanceTo(new THREE.Vector3(this.pos.x, this.pos.y + 1, this.pos.z));
      if (d < (it.book ? 2.3 : 1.7)) {
        it.dead = true;
        if (it.book) this.collectBook(it.o.position.clone(), "Relik"); else this.collectCoin(it.o.position);
      }
    }
    this.items = this.items.filter((i) => { if (i.dead || i.o.position.z > this.pos.z + 10) { this.world.remove(i.o); return false; } return true; });

    const m = this.mage;
    m.root.position.copy(this.pos);
    if (this.onGround) { m.pose = "run"; m.flip = 0; }
    else {
      m.pose = "jump";
      if (this.flipT > 0) { this.flipT += dt; m.flip = Math.min(1, this.flipT / 0.6); if (m.flip >= 1) { m.flip = 0; this.flipT = 0; } } else m.flip = 0;
      if (Math.random() < 0.4) this.fx.emit(this.pos.x, this.pos.y + 0.3, this.pos.z + 0.3, 0xffe27a, 1, 1, 0.5, 0);
    }
    m.update(dt, 1);
    m.root.visible = this.invuln <= 0 || Math.floor(this.invuln * 12) % 2 === 0;
    this.shadow.visible = !!under;
    if (under) this.shadow.position.set(this.pos.x, under.y + 0.04, this.pos.z);

    // scenery follows
    for (const it of this.scenery.items) {
      if (it.o.position.z > this.pos.z + 25) it.o.position.z -= this.scenery.len + 25;
    }
    const a = this.scenery.dustPos;
    for (let i = 2; i < a.length; i += 3) if (a[i] > this.pos.z + 12) a[i] -= 130;
    this.scenery.update(this.time, 0, dt);
    this.fx.update(dt);

    const c = this.camera;
    const baseY = Math.max(this.pos.y, this.last.y);
    c.position.x = damp(c.position.x, this.pos.x * 0.6, 4, dt);
    c.position.y = damp(c.position.y, baseY + 5.6, 4, dt);
    c.position.z = this.pos.z + 8.8;
    c.lookAt(this.pos.x * 0.7, baseY + 0.2, this.pos.z - 7);
  }
}
