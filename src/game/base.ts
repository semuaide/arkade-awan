import * as THREE from "three";
import { Particles, damp } from "./kit";
import { sound, type Sfx } from "./audio";
import { sky, type Palette } from "./world";
import { type AdaptiveState, liveMul } from "./adaptive";

export type GameId = "bridge" | "hopper" | "broom" | "cat";
export type Action = "left" | "right" | "up" | "down" | "dash";
export interface PowerUp { id: string; name: string; t: number; max: number; color: string }
export interface HudState { score: number; books: number; goal: number; lives: number; combo: number; powers: PowerUp[]; timeLeft: number }
export interface Hooks {
  onFloat: (text: string, x: number, y: number, color: string) => void;
  onEnd: (won: boolean) => void;
  onHit: () => void;
  onAdapt?: (title: string, sub: string, dir: "up" | "down") => void;
}

export abstract class Game {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  fx = new Particles(this.scene, 700, 0.5);
  dome: THREE.Mesh;
  score = 0;
  books = 0;
  goal = 8;
  duration = 45;
  lives = 4;
  combo = 0;
  comboT = 0;
  time = 0;
  shake = 0;
  over = false;
  auto = false;
  invuln = 0;
  baseFov = 58;
  fovKick = 0;
  aspect = 1;
  powers: PowerUp[] = [];
  held = new Set<Action>();
  adapt: AdaptiveState | null = null;
  flow = 0;
  hits = 0;
  liveUpShown = false;
  liveDownShown = false;
  get ch() { return this.adapt ? liveMul(this.adapt, this.flow) : 1; }
  applyAdaptive(a: AdaptiveState | null) {
    this.adapt = a;
    if (!a) return;
    if (a.skill < 0.2) this.lives = 5;
    this.goal = Math.max(6, Math.round(this.goal * (0.9 + 0.1 * this.ch)));
  }
  constructor(protected hooks: Hooks, pal: Palette) {
    this.dome = sky(this.scene, pal);
  }

  abstract action(a: Action): void;
  press(a: Action) { this.held.add(a); this.action(a); }
  release(a: Action) { this.held.delete(a); }
  protected abstract step(dt: number): void;
  protected autoplay(_dt: number) {}

  resize(aspect: number) {
    this.aspect = aspect;
    this.camera.aspect = aspect;
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }
  get fov() {
    const portrait = this.aspect < 1 ? (1 - this.aspect) * 26 : 0;
    return this.baseFov + portrait + this.fovKick;
  }

  update(dt: number) {
    if (this.over) { this.fx.update(dt); return; }
    this.time += dt;
    if (this.auto) this.autoplay(dt);
    if (this.invuln > 0) this.invuln -= dt;
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    for (const p of [...this.powers]) {
      if (p.max <= 0) continue;
      p.t -= dt;
      if (p.t <= 0) this.endPower(p.id);
    }
    if (this.adapt && !this.over) {
      const target = Math.max(-1, Math.min(1, (this.lives - 2.5) * 0.4 + Math.min(this.combo, 12) / 12 * 0.5 - Math.min(this.hits, 3) * 0.25));
      this.flow += (target - this.flow) * Math.min(1, dt * 0.35);
      if (this.flow > 0.6 && !this.liveUpShown && this.time > 10) {
        this.liveUpShown = true;
        this.hooks.onAdapt?.("Tingkat Adaptif Naik", "Lajumu mulus — tantangan sedikit lebih seru!", "up");
      } else if (this.lives <= 1 && !this.liveDownShown) {
        this.liveDownShown = true;
        this.hooks.onAdapt?.("Santai saja!", "Kecepatan sedikit melambat — tarik napas!", "down");
      }
    }
    this.step(dt);
    this.score += dt * 10;
    this.shake = damp(this.shake, 0, 8, dt);
    this.fovKick = damp(this.fovKick, 0, 3, dt);
    const f = this.fov;
    if (Math.abs(this.camera.fov - f) > 0.01) { this.camera.fov = f; this.camera.updateProjectionMatrix(); }
    if (this.shake > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
    }
    this.dome.position.copy(this.camera.position);
    if (!this.over && (this.books >= this.goal || this.time >= this.duration)) this.finish(true);
  }

  finish(won: boolean) {
    if (this.over) return;
    this.over = true;
    this.hooks.onEnd(won);
  }

  has(id: string) { return this.powers.some((p) => p.id === id); }
  addPower(p: PowerUp) {
    this.powers = this.powers.filter((q) => q.id !== p.id);
    this.powers.push(p);
    this.sfx("power");
  }
  endPower(id: string) {
    this.powers = this.powers.filter((q) => q.id !== id);
    this.onPowerEnd(id);
  }
  protected onPowerEnd(_id: string) {}

  sfx(s: Sfx, p = 0) { sound.play(s, p); }

  float(text: string, pos: THREE.Vector3, color = "#ffd84a") {
    const v = pos.clone().project(this.camera);
    this.hooks.onFloat(text, (v.x + 1) / 2, (1 - v.y) / 2, color);
  }

  get mult() { return Math.min(5, 1 + Math.floor(this.combo / 6)); }
  addCombo() { this.combo++; this.comboT = 2.5; }

  collectBook(pos: THREE.Vector3, label = "Grimoire") {
    this.books++;
    this.addCombo();
    const pts = 150 * this.mult;
    this.score += pts;
    this.fx.emit(pos.x, pos.y, pos.z, 0xffc531, 24, 7, 0.6, 5);
    this.fx.emit(pos.x, pos.y, pos.z, 0x9ff6ff, 14, 5, 0.6, 0);
    this.sfx("book");
    this.float(`+1 ${label}`, pos.clone().setY(pos.y + 1.2), "#ffe27a");
    this.fovKick = Math.max(this.fovKick, 3);
  }
  collectCoin(pos: THREE.Vector3, s: Sfx = "coin") {
    this.addCombo();
    this.score += 10 * this.mult;
    this.fx.emit(pos.x, pos.y, pos.z, 0xffe27a, 8, 4, 0.4, 2);
    this.sfx(s, this.combo);
  }

  hurt(pos: THREE.Vector3) {
    if (this.invuln > 0 || this.over) return false;
    if (this.has("shield")) {
      this.endPower("shield");
      this.invuln = 1.8;
      this.sfx("shield");
      this.fx.emit(pos.x, pos.y + 1, pos.z, 0x67e8f9, 40, 9, 0.7, 4);
      this.float("Perisai pecah!", pos.clone().setY(pos.y + 2.4), "#9ff6ff");
      return true;
    }
    this.lives--;
    this.hits++;
    this.combo = 0;
    this.shake = 0.7;
    this.invuln = 2.2;
    this.sfx("crash");
    this.fx.emit(pos.x, pos.y + 1, pos.z, 0xff7a8a, 30, 8, 0.6, 8);
    this.float("Aduh!", pos.clone().setY(pos.y + 2.4), "#ffb0b8");
    this.hooks.onHit();
    if (this.lives <= 0) this.finish(false);
    return true;
  }

  hud(): HudState {
    return {
      score: Math.floor(this.score), books: Math.min(this.books, this.goal), goal: this.goal, lives: this.lives,
      combo: this.mult, powers: this.powers.map((p) => ({ ...p })), timeLeft: Math.max(0, Math.ceil(this.duration - this.time)),
    };
  }
}
