import * as THREE from "three";
import { Game, type Action, type Hooks } from "./base";
import { add, bake, blobShadow, boxG, canvasTex, clamp, coneG, cylG, damp, glow, grp, halo, mat, pick, rand, rboxG, sphG, torG } from "./kit";
import { Mage } from "./mage";
import { PALETTES, Scenery, crystal, grimoire, runeTex, starCoin } from "./world";

const LANE = 2.4;
type Kind = "barrier" | "gate" | "mono" | "ship" | "coin" | "book" | "power";
interface Ent { kind: Kind; o: THREE.Object3D; lane: number; z: number; y: number; len: number; h: number; dead?: boolean; power?: string; ramp?: number }

function bridgeTex() {
  return canvasTex(256, 256, (c) => {
    c.fillStyle = "#e9dcc6"; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) {
      const off = y % 2 ? 20 : 0;
      c.fillStyle = ["#efe3cf", "#e4d5bc", "#f3e9d8"][(x + y) % 3];
      c.fillRect(x * 86 + off - 10, y * 64 + 3, 80, 58);
    }
    c.strokeStyle = "rgba(150,120,90,0.35)"; c.lineWidth = 3;
    for (let y = 0; y <= 4; y++) { c.beginPath(); c.moveTo(0, y * 64); c.lineTo(256, y * 64); c.stroke(); }
  }, true);
}

function barrier() {
  const g = new THREE.Group();
  add(g, rboxG(2.0, 0.3, 0.5, 0.08), mat(0xf0e2c8), 0, 0.15, 0);
  for (let i = 0; i < 5; i++) {
    const c = crystal(g, 0xff6fa8, 0.9 + (i % 2) * 0.35, -0.8 + i * 0.4, 0.25, 0, false);
    c.rotation.z = (i - 2) * -0.12;
  }
  add(g, boxG(2.0, 0.06, 0.52), glow(0xff9ac4), 0, 0.32, 0);
  halo(g, 0xff6fa8, 2.6, 0, 0.8, 0, 0.4);
  return g;
}
function gate() {
  const g = new THREE.Group();
  const st = mat(0xf3e7d2);
  for (const s of [-1, 1]) {
    add(g, cylG(0.14, 0.18, 3.2, 8), st, s * 1.05, 1.6, 0);
    add(g, sphG(0.2, 8), glow(0x67e8f9), s * 1.05, 3.35, 0);
  }
  add(g, rboxG(2.4, 1.1, 0.4, 0.1), mat(0x7a5ad8, { e: 0x4a2aa0, ei: 0.3 }), 0, 2.25, 0);
  add(g, boxG(2.45, 0.08, 0.44), glow(0xffd36a), 0, 1.7, 0);
  const r = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: runeTex(), color: 0xffe27a, transparent: true, depthWrite: false }));
  r.position.set(0, 2.25, 0.22);
  g.add(r);
  return g;
}
function monolith() {
  const g = new THREE.Group();
  add(g, rboxG(1.9, 3.6, 1.6, 0.2), mat(0x8c7fb8, { e: 0x3a2f70, ei: 0.2 }), 0, 2.1, 0);
  add(g, coneG(1.2, 1.0, 4), mat(0x8c7fb8, { e: 0x3a2f70, ei: 0.2 }), 0, 4.4, 0).rotation.y = Math.PI / 4;
  for (let i = 0; i < 3; i++) add(g, boxG(1.2, 0.1, 0.05), glow(0x67e8f9), 0, 1.2 + i * 0.8, 0.82);
  crystal(g, 0x67e8f9, 1.2, 0, -0.2, 0).rotation.x = Math.PI;
  return g;
}
function ship(len: number) {
  const g = new THREE.Group();
  const hull = mat(0x9a6ad8, { e: 0x4a2a90, ei: 0.2 });
  const deck = mat(0xf6e7c8);
  add(g, rboxG(2.1, 2.0, len, 0.25), hull, 0, 1.3, 0);
  add(g, rboxG(2.2, 0.2, len, 0.08), deck, 0, 2.35, 0);
  for (const s of [-1, 1]) {
    add(g, boxG(0.06, 0.12, len), glow(0xffd36a), s * 1.07, 1.9, 0);
    for (let i = 0; i < len / 2.5; i++) add(g, boxG(0.05, 0.5, 0.8), glow(0x9ff6ff), s * 1.07, 1.2, -len / 2 + 1.5 + i * 2.5);
    add(g, boxG(0.1, 0.3, len), mat(0xf6c95b, { e: 0xc08010, ei: 0.3 }), s * 1.05, 2.6, 0);
  }
  crystal(g, 0x67e8f9, 1.0, 0, 0.3, 0).rotation.x = Math.PI;
  for (const s of [-1, 1]) {
    const fin = add(g, rboxG(0.5, 0.12, 3, 0.05), mat(0x67e8f9, { e: 0x30b0d0, ei: 0.5 }), s * 1.25, 1.0, -1);
    fin.rotation.z = s * 0.4;
  }
  add(g, cylG(0.06, 0.06, 2.4, 6), mat(0x8a5a34), 0, 3.6, -len / 2 + 0.6);
  add(g, coneG(0.7, 1.6, 3), mat(0xfff4e0, { e: 0xffe0c0, ei: 0.3 }), 0, 4.0, -len / 2 + 0.6).scale.z = 0.15;
  // ramp at front (+z)
  const rl = 4;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(rl, 0); shape.lineTo(rl, 2.45); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.0, bevelEnabled: false });
  const ramp = new THREE.Mesh(geo, mat(0xf0c878, { e: 0xa07020, ei: 0.2 }));
  ramp.rotation.y = Math.PI / 2;
  ramp.position.set(-1.0, 0, len / 2 + rl);
  g.add(ramp);
  for (let i = 1; i < 4; i++) {
    const k = i / 4;
    add(g, boxG(1.6, 0.05, 0.12), glow(0x67e8f9), 0, 2.45 * k + 0.03, len / 2 + rl * (1 - k));
  }
  return g;
}
const POWERS = {
  wings: { name: "Sayap Phoenix", color: 0xff9a3a, css: "#ffb35a", t: 6 },
  magnet: { name: "Magnet Rune", color: 0xc08aff, css: "#d2a8ff", t: 9 },
  shield: { name: "Perisai Kristal", color: 0x67e8f9, css: "#8ff3ff", t: 0 },
} as const;
type PId = keyof typeof POWERS;
function powerObj(id: PId) {
  const p = POWERS[id];
  const g = new THREE.Group();
  const core = add(g, new THREE.OctahedronGeometry(0.42), mat(p.color, { e: p.color, ei: 0.8 }));
  core.scale.y = 1.3;
  add(g, torG(0.65, 0.05), glow(0xffffff)).rotation.x = 1.1;
  add(g, torG(0.75, 0.04), glow(p.color)).rotation.y = 1.0;
  halo(g, p.color, 3.2, 0, 0, 0, 0.85);
  return g;
}

export class BridgeGame extends Game {
  mage = new Mage(this.scene);
  shadow = blobShadow(this.scene, 1.6);
  scenery = new Scenery(this.scene, PALETTES.bridge, { islands: 16, clouds: 30, lanterns: 16, spread: 16 });
  ents: Ent[] = [];
  lane = 0;
  x = 0; y = 0; vy = 0;
  ground = 0;
  slideT = 0;
  jumpT = 0;
  speed = 14.5;
  nextZ = -30;
  dist = 0;
  floorTex = bridgeTex();
  pillars: THREE.Object3D[] = [];
  runes: THREE.Object3D[] = [];
  bookClock = 0;
  powerClock = 0;
  skyTrail = 0;
  autoT = 0;

  constructor(h: Hooks) {
    super(h, PALETTES.bridge);
    this.floorTex.repeat.set(1, 40);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 240), new THREE.MeshStandardMaterial({ map: this.floorTex, roughness: 0.8, emissive: 0x6a5a48, emissiveIntensity: 0.25 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.z = -100;
    this.scene.add(floor);
    add(this.scene, boxG(8.2, 0.8, 240), mat(0xc9b49a), 0, -0.42, -100);
    for (const s of [-1, 1]) {
      add(this.scene, boxG(0.4, 0.5, 240), mat(0xf6ecd8), s * 4.0, 0.2, -100);
      add(this.scene, boxG(0.08, 0.06, 240), glow(0xffd36a), s * 3.78, 0.05, -100);
      add(this.scene, boxG(0.08, 0.03, 240), glow(0xffcf5a), s * LANE / 2, 0.02, -100);
    }
    const rm = new THREE.MeshBasicMaterial({ map: runeTex(), color: 0xffc94a, transparent: true, opacity: 0.55, depthWrite: false });
    const rg = new THREE.PlaneGeometry(1.4, 1.4);
    for (let i = 0; i < 30; i++) {
      const r = new THREE.Mesh(rg, rm);
      r.rotation.x = -Math.PI / 2;
      r.position.set(((i % 3) - 1) * LANE, 0.03, 10 - i * 7);
      this.scene.add(r);
      this.runes.push(r);
    }
    const pg = new THREE.Group();
    add(pg, cylG(0.35, 0.45, 3.2, 8), mat(0xf3e7d2), 0, 1.6, 0);
    add(pg, rboxG(1.1, 0.3, 1.1, 0.08), mat(0xe0ccb0), 0, 3.3, 0);
    add(pg, rboxG(1.1, 0.3, 1.1, 0.08), mat(0xe0ccb0), 0, 0.15, 0);
    const proto = bake(pg);
    for (let i = 0; i < 24; i++) {
      const s = i % 2 ? 1 : -1;
      const p = grp(this.scene, s * 5.4, -0.6, 10 - Math.floor(i / 2) * 16);
      p.add(proto.clone());
      crystal(p, i % 4 < 2 ? 0x67e8f9 : 0xffc94a, 1.3, 0, 3.6, 0);
      this.pillars.push(p);
    }
    this.mage.root.scale.setScalar(1);
    // opening layout
    this.coinLine(0, -10, 5);
    this.spawn("book", 0, -24, 1.1);
    this.spawn("barrier", -1, -34);
    this.spawn("ship", 1, -46);
    this.spawn("gate", -1, -50);
    this.spawn("book", 1, -46, 3.6);
    this.spawn("power", 0, -42, 1.2, "magnet");
    this.spawn("mono", 0, -64);
    this.nextZ = -80;
    this.camUpdate(1);
  }

  spawn(kind: Kind, lane: number, z: number, y = 0, power?: PId) {
    let o: THREE.Object3D; let len = 0.8; let h = 1;
    switch (kind) {
      case "barrier": o = barrier(); h = 1.2; break;
      case "gate": o = gate(); h = 3; break;
      case "mono": o = monolith(); len = 1.6; h = 4.5; break;
      case "ship": len = 10; o = ship(len); h = 2.45; break;
      case "coin": o = starCoin(); y = y || 1.0; break;
      case "book": o = grimoire(0.95); y = y || 1.1; break;
      case "power": power ??= pick(["wings", "magnet", "shield"] as PId[]); o = powerObj(power); y = y || 1.2; break;
    }
    o.position.set(lane * LANE, y, z);
    this.scene.add(o);
    const e: Ent = { kind, o, lane, z, y, len, h, power, ramp: kind === "ship" ? 4 : 0 };
    this.ents.push(e);
    return e;
  }
  coinLine(lane: number, z: number, n: number, y = 1.0, arc = 0) {
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? i / (n - 1) : 0;
      this.spawn("coin", lane, z - i * 2, y + Math.sin(k * Math.PI) * arc);
    }
  }

  pattern(z: number) {
    const lanes = [-1, 0, 1].sort(() => Math.random() - 0.5);
    const free = lanes[0];
    const r = Math.random();
    let used = 18;
    if (r < 0.3) {
      this.spawn("ship", lanes[1], z - 8);
      this.coinLine(lanes[1], z - 4, 5, 3.5);
      if (Math.random() < 0.5) this.spawn(pick(["barrier", "gate"] as Kind[]), lanes[2], z - 6);
      this.coinLine(free, z - 2, 5);
      used = 26;
    } else if (r < 0.55) {
      this.spawn("barrier", lanes[1], z);
      this.spawn("gate", lanes[2], z);
      this.coinLine(lanes[1], z + 5, 6, 1.0, 1.8);
      this.coinLine(free, z + 4, 5);
    } else if (r < 0.8) {
      this.spawn("mono", lanes[1], z);
      this.spawn(Math.random() < 0.5 ? "mono" : "gate", lanes[2], z - 2);
      this.coinLine(free, z + 6, 6);
    } else {
      const kk: Kind = Math.random() < 0.6 ? "barrier" : "gate";
      for (const l of [-1, 0, 1]) this.spawn(kk, l, z);
      this.coinLine(free, z + 6, 6, 1.0, 1.6);
    }
    this.bookClock -= used;
    if (this.bookClock <= 0) {
      this.spawn("book", free, z - used + 6, 1.1);
      this.bookClock = rand(45, 65);
    }
    this.powerClock -= used;
    if (this.powerClock <= 0) {
      this.spawn("power", pick([-1, 0, 1]), z - used + 3, 1.2);
      this.powerClock = rand(140, 200);
    }
    return used + rand(8, 13);
  }

  action(a: Action) {
    if (a === "left") { this.lane = Math.max(-1, this.lane - 1); this.sfx("move"); }
    if (a === "right") { this.lane = Math.min(1, this.lane + 1); this.sfx("move"); }
    if (this.has("wings")) return;
    if (a === "up" && this.y <= this.ground + 0.05) {
      this.vy = 11.5; this.slideT = 0; this.jumpT = 0; this.sfx("jump");
      this.fx.emit(this.x, this.y + 0.1, 0, 0xfff0c0, 10, 3, 0.4, 2);
    }
    if (a === "down") {
      if (this.y > this.ground + 0.05) this.vy = -22;
      this.slideT = 0.7; this.sfx("slide");
    }
  }

  protected onPowerEnd(id: string) {
    if (id === "wings") { this.mage.wings.visible = false; this.invuln = 2.0; this.vy = 0; }
    if (id === "shield") this.mage.shield.visible = false;
  }

  protected autoplay(dt: number) {
    this.autoT -= dt;
    if (this.autoT > 0) return;
    this.autoT = 0.08;
    const ahead = (l: number) => this.ents.filter((e) => !e.dead && e.lane === l && e.z < 1 && e.z > -16 && ["barrier", "gate", "mono", "ship"].includes(e.kind)).sort((a, b) => b.z - a.z)[0];
    const target = this.ents.find((e) => !e.dead && (e.kind === "book" || e.kind === "power") && e.z < 0 && e.z > -25);
    const cur = ahead(this.lane);
    if (cur && cur.kind === "mono" && this.y < 2) {
      const opts = [-1, 0, 1].filter((l) => l !== this.lane && ahead(l)?.kind !== "mono");
      if (opts.length) this.action(opts[0] < this.lane ? "left" : "right");
      return;
    }
    if (cur && cur.z > -5.5) {
      if (cur.kind === "barrier") this.action("up");
      if (cur.kind === "gate" && this.slideT <= 0) this.action("down");
      return;
    }
    if (target && target.lane !== this.lane && !ahead(target.lane) && this.y < 0.1) this.action(target.lane < this.lane ? "left" : "right");
  }

  camUpdate(dt: number) {
    const c = this.camera;
    const tx = this.x * 0.55;
    const ty = 4.4 + this.y * 0.6;
    c.position.x = damp(c.position.x, tx, 6, dt);
    c.position.y = damp(c.position.y, ty, 5, dt);
    c.position.z = 7.2;
    c.lookAt(this.x * 0.4, 0.2 + this.y * 0.5, -8);
  }

  protected step(dt: number) {
    this.speed = Math.min(22, 14.5 + this.time * 0.14) * (0.88 + 0.12 * this.ch);
    const dz = this.speed * dt;
    this.dist += dz;
    this.floorTex.offset.y += dz / 6;
    for (const p of this.pillars) { p.position.z += dz; if (p.position.z > 12) p.position.z -= 192; }
    for (const r of this.runes) { r.position.z += dz; if (r.position.z > 10) r.position.z -= 210; }
    this.scenery.update(this.time, dz * 0.6, dt);
    this.nextZ += dz;
    while (this.nextZ > -170) this.nextZ -= this.pattern(this.nextZ);

    const flying = this.has("wings");
    if (flying) {
      this.skyTrail -= dz;
      if (this.skyTrail <= 0) {
        this.skyTrail = 3;
        const l = Math.round(Math.sin(this.time * 0.9));
        this.spawn(Math.random() < 0.12 ? "book" : "coin", l, -60, 7.6);
      }
    }

    const tx = this.lane * LANE;
    const prevX = this.x;
    this.x = damp(this.x, tx, 14, dt);
    this.mage.lean = damp(this.mage.lean, clamp((prevX - this.x) / Math.max(dt, 0.001) * 0.03, -0.4, 0.4), 12, dt);

    // ground height from ships
    let g = 0;
    for (const e of this.ents) {
      if (e.kind !== "ship" || e.dead) continue;
      if (Math.abs(e.o.position.x - this.x) > 1.2) continue;
      const front = e.z + e.len / 2;
      if (e.z - e.len / 2 < 0.3 && front > -0.3) g = Math.max(g, e.h);
      else if (front <= 0 && front + 4 > 0) g = Math.max(g, e.h * (1 - (-front) / 4));
    }
    this.ground = g;
    if (flying) {
      this.y = damp(this.y, 6.6, 3, dt);
      this.vy = 0;
    } else {
      this.vy -= 30 * dt;
      this.y += this.vy * dt;
      if (this.y <= g) {
        if (this.vy < -8) { this.mage.squash = 0.18; this.fx.emit(this.x, g + 0.1, 0, 0xfff0c0, 8, 3, 0.35, 1); }
        this.y = g; this.vy = 0;
      }
    }
    if (this.slideT > 0) this.slideT -= dt;
    const air = this.y > g + 0.05;
    if (air) this.jumpT += dt;
    const m = this.mage;
    m.root.position.set(this.x, this.y, 0);
    m.root.rotation.y = 0.25;
    if (flying) m.pose = "fly";
    else if (air) { m.pose = "jump"; m.flip = this.vy > -14 && this.jumpT < 0.7 ? Math.min(1, this.jumpT / 0.65) : 0; if (m.flip >= 1) m.flip = 0; }
    else if (this.slideT > 0) { m.pose = "slide"; m.flip = 1 - this.slideT / 0.7; }
    else m.pose = "run";
    m.update(dt, this.speed / 17);
    m.root.visible = this.invuln <= 0 || flying || Math.floor(this.invuln * 12) % 2 === 0;
    this.shadow.position.set(this.x, g + 0.04, 0);
    this.shadow.visible = !flying;
    if (flying && Math.random() < 0.6) this.fx.emit(this.x, this.y + 1, 0.5, 0xffa040, 2, 1.5, 0.5, 0);

    const magnet = this.has("magnet");
    const pTop = this.y + (this.slideT > 0 && !air ? 0.9 : 2.0);
    for (const e of this.ents) {
      e.z += dz;
      e.o.position.z = e.z;
      const pickable = e.kind === "coin" || e.kind === "book" || e.kind === "power";
      if (pickable) {
        e.o.rotation.y += dt * 3;
        e.o.position.y = e.y + Math.sin(this.time * 4 + e.z) * 0.12;
        if (magnet && e.kind !== "power" && e.z > -16 && e.z < 1) {
          e.o.position.x = damp(e.o.position.x, this.x, 10, dt);
          e.y = damp(e.y, this.y + 1, 10, dt);
          e.z = damp(e.z, 0, 6, dt);
        }
        if (Math.abs(e.z) < 1.0 && Math.abs(e.o.position.x - this.x) < 1.1 && Math.abs(e.y - (this.y + 1)) < 1.5) {
          e.dead = true;
          const p = e.o.position.clone();
          if (e.kind === "coin") this.collectCoin(p);
          else if (e.kind === "book") this.collectBook(p);
          else {
            const id = e.power as PId; const P = POWERS[id];
            this.addPower({ id, name: P.name, t: P.t, max: P.t, color: P.css });
            if (id === "wings") { m.wings.visible = true; this.slideT = 0; }
            if (id === "shield") m.shield.visible = true;
            this.float(P.name + "!", p.setY(p.y + 1.5), P.css);
            this.fx.emit(p.x, p.y, p.z, P.color, 30, 7, 0.7, 2);
          }
        }
        continue;
      }
      if (e.kind === "mono") e.o.position.y = Math.sin(this.time * 2 + e.lane) * 0.15;
      if (flying || e.dead) continue;
      if (Math.abs(e.o.position.x - this.x) > 1.05) continue;
      if (Math.abs(e.z) > e.len / 2 + 0.3) continue;
      let hit = false;
      if (e.kind === "barrier") hit = this.y < e.h - 0.15;
      if (e.kind === "gate") hit = pTop > 1.75 && this.y < 2.8;
      if (e.kind === "mono") hit = this.y < e.h;
      if (e.kind === "ship") hit = this.y < e.h - 0.6;
      if (hit) {
        if (this.hurt(m.root.position)) {
          if (e.kind === "ship") { this.lane = e.lane === 0 ? pick([-1, 1]) : 0; }
          else e.dead = true;
        }
      }
    }
    this.ents = this.ents.filter((e) => {
      if (e.dead || e.z > 15) { this.scene.remove(e.o); return false; }
      return true;
    });
    this.fx.update(dt, dz * 0.5);
    this.camUpdate(dt);
  }
}
