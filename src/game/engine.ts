import * as THREE from "three";
import type { Game, GameId, Hooks } from "./base";
import { MenuScene } from "./menu";
import { BridgeGame } from "./bridge";
import { HopperGame } from "./hopper";
import { BroomGame } from "./broom";
import { CatGame } from "./cat";

export class Engine {
  renderer: THREE.WebGLRenderer;
  menu = new MenuScene();
  game: Game | null = null;
  paused = false;
  private raf = 0;
  private last = performance.now();
  onFrame?: (g: Game) => void;

  constructor(public canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.resize();
    window.addEventListener("resize", this.resize);
    this.loop();
  }
  resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.menu.resize(w / h);
    this.game?.resize(w / h);
  };
  start(id: GameId, hooks: Hooks) {
    this.stop();
    const C = { bridge: BridgeGame, hopper: HopperGame, broom: BroomGame, cat: CatGame }[id];
    this.game = new C(hooks);
    this.game.resize(window.innerWidth / window.innerHeight);
    this.paused = false;
    return this.game;
  }
  stop() {
    this.game = null;
    this.paused = false;
  }
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (this.game) {
      if (!this.paused) this.game.update(dt);
      this.onFrame?.(this.game);
      this.renderer.render(this.game.scene, this.game.camera);
    } else {
      this.menu.update(dt);
      this.renderer.render(this.menu.scene, this.menu.camera);
    }
  };
  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    this.renderer.dispose();
  }
}
