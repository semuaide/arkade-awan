import * as THREE from "three";
import { add, bake, cylG, coneG, glow, grp, halo, mat, rand, rboxG, sphG, torG, radialTex } from "./kit";
import { Mage } from "./mage";
import { Cat } from "./cat";
import { PALETTES, crystal, grimoire, island, islandBase, lantern, puff, sky, tree } from "./world";

export class MenuScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1000);
  dome: THREE.Mesh;
  mage: Mage;
  cat: Cat;
  floaters: { o: THREE.Object3D; y: number; ph: number }[] = [];
  books: THREE.Object3D[] = [];
  dust: THREE.Points;
  t = 0;
  hero: THREE.Group;
  constructor() {
    const p = PALETTES.menu;
    this.dome = sky(this.scene, p);
    this.hero = grp(this.scene, 0, 0, 0);
    const base = islandBase(4.2, 6, 0x46c47a, 2);
    // library tower
    const st = mat(0xf6ecd8, { e: 0x8a7a60, ei: 0.2 });
    add(base, cylG(0.9, 1.1, 3.2, 12), st, -1.4, 1.6, -2.0);
    add(base, coneG(1.4, 2.0, 12), mat(0x6a5ad8, { e: 0x3a2aa0, ei: 0.25 }), -1.4, 4.2, -2.0);
    add(base, rboxG(0.6, 1.0, 0.2, 0.1), mat(0x8a5a34), -1.4, 0.5, -0.95);
    tree(base, 2.3, 0, -1.6, 1.3, 0xff9ec4);
    tree(base, -3.0, 0, 0.6, 0.9, 0x2fae6e);
    tree(base, 3.0, 0, 1.0, 0.7, 0x5fd08a);
    this.hero.add(bake(base));
    add(this.hero, sphG(0.25), glow(0xffd36a), -1.4, 5.3, -2.0);
    halo(this.hero, 0xffd36a, 2.2, -1.4, 5.3, -2.0, 0.8);
    add(this.hero, rboxG(0.35, 0.5, 0.1, 0.05), glow(0xffd36a), -1.4, 2.3, -1.02);
    crystal(this.hero, 0x67e8f9, 1.6, 1.6, 0, 2.6).rotation.z = -0.2;
    crystal(this.hero, 0xc8a8ff, 1.1, 2.2, 0, 2.3).rotation.z = -0.5;
    crystal(this.hero, 0xffc94a, 1.3, -2.4, 0, 2.4).rotation.z = 0.3;
    crystal(this.hero, 0x67e8f9, 2.4, 0, -5.8, 0).rotation.x = Math.PI;
    add(this.hero, torG(4.45, 0.08), glow(0xffd36a), 0, -0.05, 0).rotation.x = Math.PI / 2;

    this.mage = new Mage(this.hero);
    this.mage.root.position.set(0.7, 0, 1.3);
    this.mage.size = 1.25;
    this.mage.root.rotation.y = Math.PI - 0.3;
    this.mage.pose = "idle";
    this.cat = new Cat(this.hero);
    this.cat.root.position.set(-1.1, 0, 2.2);
    this.cat.root.rotation.y = Math.PI + 0.4;
    this.cat.root.scale.setScalar(0.95);

    const spots: [number, number, number, number][] = [[-13, 1, -30, 1.0], [14, 3, -34, 1.1], [-26, -6, -45, 1.5], [20, -6, -24, 0.8], [-9, -11, -16, 0.6], [30, 4, -60, 1.6], [-32, 6, -60, 1.6]];
    spots.forEach(([x, y, z, s], i) => {
      const o = island(s, i % 4);
      o.position.set(x, y, z);
      this.scene.add(o);
      this.floaters.push({ o, y, ph: i });
    });
    for (let i = 0; i < 22; i++) {
      const c = puff(p.cloud, rand(1.5, 3.5));
      const y = i < 16 ? rand(-18, -9) : rand(2, 10);
      c.position.set(rand(-45, 45), y, rand(-70, -5));
      if (i >= 14 && Math.abs(c.position.x) < 10) c.position.x += 20;
      this.scene.add(c);
      this.floaters.push({ o: c, y, ph: i * 0.7 });
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const l = lantern(this.scene, Math.cos(a) * rand(6, 11), rand(0, 5), Math.sin(a) * rand(4, 10) - 3, rand(0.5, 0.8));
      this.floaters.push({ o: l, y: l.position.y, ph: i });
    }
    for (let i = 0; i < 3; i++) {
      const b = grimoire(0.8);
      this.scene.add(b);
      this.books.push(b);
    }
    const n = 300;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = rand(-25, 25); arr[i * 3 + 1] = rand(-10, 20); arr[i * 3 + 2] = rand(-40, 10); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.3, map: radialTex(), color: 0xffe08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.scene.add(this.dust);
  }
  resize(a: number) {
    this.camera.aspect = a;
    this.camera.fov = a < 1 ? 62 : 50;
    this.camera.updateProjectionMatrix();
  }
  update(dt: number) {
    this.t += dt;
    const t = this.t;
    this.hero.position.y = Math.sin(t * 0.8) * 0.25;
    for (const f of this.floaters) f.o.position.y = f.y + Math.sin(t * 0.7 + f.ph) * 0.5;
    this.books.forEach((b, i) => {
      const a = t * 0.6 + i * 2.1;
      b.position.set(Math.cos(a) * 5.2, 2.6 + Math.sin(t + i) * 0.5, Math.sin(a) * 5.2);
      b.rotation.y = t * 1.5 + i;
    });
    this.dust.rotation.y = t * 0.03;
    this.mage.update(dt);
    this.cat.update(dt, 0, false);
    const portrait = this.camera.aspect < 1;
    const ang = Math.sin(t * 0.15) * 0.35;
    const dist = portrait ? 17 : 15;
    this.camera.position.set(Math.sin(ang) * dist, portrait ? 5 : 4, Math.cos(ang) * dist);
    this.camera.lookAt(0, portrait ? -0.2 : 1.2, 0);
    this.dome.position.copy(this.camera.position);
  }
}
