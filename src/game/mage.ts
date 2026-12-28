import * as THREE from "three";
import { add, capG, coneG, cylG, glow, grp, halo, mat, rboxG, sphG, torG, damp } from "./kit";

export type Pose = "run" | "jump" | "slide" | "fly" | "idle" | "ride";

function cloth(w: number, h: number, color: number, trim: number) {
  const geo = new THREE.PlaneGeometry(w, h, 6, 8);
  geo.translate(0, -h / 2, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const base = Float32Array.from(pos.array);
  // taper: narrower at top
  for (let i = 0; i < pos.count; i++) {
    const y = base[i * 3 + 1];
    const k = 0.65 + 0.45 * (-y / h);
    base[i * 3] *= k;
  }
  const m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.6, emissive: color, emissiveIntensity: 0.18 });
  const mesh = new THREE.Mesh(geo, m);
  const tgeo = new THREE.PlaneGeometry(w * 1.1, 0.08, 6, 1);
  const trimMesh = new THREE.Mesh(tgeo, glow(trim));
  trimMesh.position.y = -h;
  mesh.add(trimMesh);
  return {
    mesh,
    wave(t: number, flow: number) {
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const d = -y / h;
        const z = d * flow + Math.sin(t * 9 - d * 5 + x * 3) * 0.09 * d + Math.cos(x * 4) * 0.05 * d;
        const yy = y + d * d * flow * 0.35;
        pos.setXYZ(i, x, yy, z);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      trimMesh.position.set(0, -h + flow * 0.35, flow + Math.sin(t * 9 - 5) * 0.09);
    },
  };
}

/** Stylized sky mage. Faces -Z. Origin at feet. */
export class Mage {
  root = new THREE.Group();
  body = grp(this.root);
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group;
  legL: THREE.Group; legR: THREE.Group;
  kneeL: THREE.Group; kneeR: THREE.Group;
  cape: ReturnType<typeof cloth>;
  scarf: ReturnType<typeof cloth>;
  staffTip: THREE.Object3D;
  wings: THREE.Group;
  shield: THREE.Group;
  t = 0;
  flip = 0;
  squash = 0;
  pose: Pose = "run";
  lean = 0;
  size = 1;

  constructor(parent: THREE.Object3D, opts: { robe?: number; cape?: number; hat?: number } = {}) {
    parent.add(this.root);
    const robe = opts.robe ?? 0x3d6fe0;
    const capeC = opts.cape ?? 0xe8506a;
    const hatC = opts.hat ?? 0x4a3fb8;
    const skin = mat(0xffd2b0, { r: 0.6, e: 0xffb090, ei: 0.12 });
    const gold = mat(0xf6c95b, { e: 0xd99a20, ei: 0.35, m: 0.4, r: 0.3 });
    const robeM = mat(robe, { e: robe, ei: 0.15 });
    const dark = mat(0x2a2f5a);
    const boot = mat(0x7a4a32);

    this.body.position.y = 0;
    this.torso = grp(this.body, 0, 0.78, 0);
    // tunic
    add(this.torso, cylG(0.24, 0.36, 0.62, 14), robeM, 0, 0.22, 0);
    add(this.torso, cylG(0.37, 0.38, 0.07, 14), gold, 0, -0.08, 0);
    add(this.torso, sphG(0.27, 14), robeM, 0, 0.5, 0).scale.set(1.15, 0.7, 0.95);
    add(this.torso, cylG(0.3, 0.31, 0.09, 14), mat(0x6a3e2a), 0, 0.2, 0);
    add(this.torso, rboxG(0.12, 0.12, 0.05, 0.02), gold, 0, 0.2, -0.31);
    // backpack
    const pack = grp(this.torso, 0, 0.36, 0.36);
    add(pack, rboxG(0.4, 0.42, 0.2, 0.07), mat(0xb0703c));
    add(pack, rboxG(0.42, 0.14, 0.22, 0.05), mat(0x8a5228), 0, 0.16, 0);
    add(pack, cylG(0.08, 0.08, 0.46, 8), mat(0xfff0c8), 0, 0.3, 0).rotation.z = Math.PI / 2;
    add(pack, sphG(0.05, 8), glow(0x67e8f9), 0, 0.02, 0.11);

    // cape
    this.cape = cloth(0.7, 0.85, capeC, 0xffd36a);
    this.cape.mesh.position.set(0, 0.58, 0.22);
    this.torso.add(this.cape.mesh);
    // scarf
    add(this.torso, torG(0.2, 0.08), mat(0x67e8f9, { e: 0x30c8e8, ei: 0.6 }), 0, 0.64, 0).rotation.x = Math.PI / 2;
    this.scarf = cloth(0.16, 0.8, 0x67e8f9, 0xffffff);
    (this.scarf.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.7;
    this.scarf.mesh.position.set(-0.2, 0.66, 0.3);
    this.scarf.mesh.rotation.z = -0.5;
    this.torso.add(this.scarf.mesh);

    // head
    this.head = grp(this.torso, 0, 0.98, 0);
    add(this.head, sphG(0.34, 18), skin).scale.set(1, 0.95, 0.95);
    const hair = mat(0x5a3426);
    add(this.head, sphG(0.36, 16), hair, 0, 0.06, 0.06).scale.set(1.02, 0.95, 0.95);
    add(this.head, sphG(0.14, 10), hair, -0.3, -0.08, 0.05);
    add(this.head, sphG(0.14, 10), hair, 0.3, -0.08, 0.05);
    const eye = mat(0x1a1830, { r: 0.2 });
    for (const s of [-1, 1]) {
      add(this.head, sphG(0.05, 10), eye, s * 0.12, -0.02, -0.3).scale.set(0.9, 1.3, 0.6);
      add(this.head, sphG(0.018, 6), glow(0xffffff), s * 0.12 + 0.015, 0.01, -0.335);
      add(this.head, sphG(0.045, 8), mat(0xff9a9a, { e: 0xff7070, ei: 0.3 }), s * 0.2, -0.12, -0.26).scale.set(1.2, 0.7, 0.5);
    }
    add(this.head, torG(0.05, 0.012, Math.PI), mat(0x8a3030), 0, -0.13, -0.31).rotation.z = Math.PI;
    // hat
    const hat = grp(this.head, 0, 0.24, 0.02);
    hat.rotation.x = 0.12;
    const hatM = mat(hatC, { e: hatC, ei: 0.18 });
    add(hat, cylG(0.62, 0.62, 0.05, 20), hatM, 0, 0, 0);
    add(hat, torG(0.62, 0.025), gold, 0, 0, 0).rotation.x = Math.PI / 2;
    add(hat, cylG(0.2, 0.36, 0.5, 16), hatM, 0, 0.27, 0);
    add(hat, cylG(0.33, 0.37, 0.1, 16), gold, 0, 0.08, 0);
    const tip = grp(hat, 0, 0.5, 0);
    tip.rotation.x = 0.45;
    add(tip, coneG(0.21, 0.5, 14), hatM, 0, 0.22, 0);
    add(tip, sphG(0.06, 8), glow(0xffe27a), 0, 0.48, 0);
    add(hat, new THREE.OctahedronGeometry(0.08), glow(0x67e8f9), 0, 0.1, -0.36);

    // arms
    const mkArm = (s: number) => {
      const a = grp(this.torso, s * 0.32, 0.52, 0);
      add(a, capG(0.09, 0.3), robeM, 0, -0.2, 0);
      add(a, cylG(0.1, 0.11, 0.06, 10), gold, 0, -0.38, 0);
      add(a, sphG(0.09, 10), skin, 0, -0.46, 0);
      a.rotation.z = s * 0.18;
      return a;
    };
    this.armL = mkArm(-1);
    this.armR = mkArm(1);
    // staff in right hand
    const staff = grp(this.armR, 0.02, -0.46, -0.05);
    staff.rotation.x = -0.75;
    staff.rotation.z = -0.25;
    add(staff, cylG(0.035, 0.04, 1.7, 8), mat(0x8a5a34), 0, 0.3, 0);
    add(staff, torG(0.13, 0.03), gold, 0, 1.2, 0);
    this.staffTip = add(staff, new THREE.OctahedronGeometry(0.12), glow(0x8ff8ff), 0, 1.22, 0);
    this.staffTip.scale.y = 1.4;
    halo(staff, 0x67e8f9, 1.1, 0, 1.22, 0, 0.9);

    const mkLeg = (s: number) => {
      const l = grp(this.body, s * 0.14, 0.74, 0);
      add(l, capG(0.1, 0.2), dark, 0, -0.18, 0);
      const k = grp(l, 0, -0.36, 0);
      add(k, capG(0.09, 0.18), dark, 0, -0.14, 0);
      add(k, rboxG(0.2, 0.16, 0.3, 0.06), boot, 0, -0.3, -0.05);
      return [l, k] as const;
    };
    [this.legL, this.kneeL] = mkLeg(-1);
    [this.legR, this.kneeR] = mkLeg(1);

    // phoenix wings
    this.wings = grp(this.torso, 0, 0.5, 0.45);
    for (const s of [-1, 1]) {
      const w = grp(this.wings, s * 0.15, 0, 0);
      for (let i = 0; i < 5; i++) {
        const f = add(w, sphG(0.5, 10), mat(i % 2 ? 0xffb030 : 0xff6a30, { e: i % 2 ? 0xffa020 : 0xff5020, ei: 0.8 }), s * (0.5 + i * 0.12), 0.2 - i * 0.12, 0);
        f.scale.set(1.3 - i * 0.12, 0.22, 0.08);
        f.rotation.z = s * (0.6 - i * 0.25);
      }
      halo(w, 0xffa040, 2.2, s * 0.8, 0, 0, 0.6);
    }
    this.wings.visible = false;

    this.shield = grp(this.root, 0, 1.15, 0);
    const sm = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x30c0f0, emissiveIntensity: 0.6, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false });
    add(this.shield, new THREE.IcosahedronGeometry(1.45, 2), sm);
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(1.47, 1), new THREE.MeshBasicMaterial({ color: 0xbff8ff, wireframe: true, transparent: true, opacity: 0.35 }));
    this.shield.add(wire);
    this.shield.visible = false;
  }

  update(dt: number, speed = 1) {
    this.t += dt * speed;
    const t = this.t;
    const s = Math.sin(t * 11);
    this.squash = damp(this.squash, 0, 10, dt);
    const sq = this.squash;
    const z = this.size;
    this.root.scale.set(z * (1 + sq * 0.5), z * (1 - sq), z * (1 + sq * 0.5));
    this.staffTip.rotation.y += dt * 3;
    this.shield.rotation.y += dt;
    if (this.wings.visible) {
      const f = Math.sin(t * 10) * 0.45;
      this.wings.children[0].rotation.y = -f;
      this.wings.children[1].rotation.y = f;
    }
    const b = this.body;
    let flow = 0.6;
    b.position.y = 0;
    b.rotation.set(0, 0, this.lean);
    this.torso.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    switch (this.pose) {
      case "run":
        b.position.y = Math.abs(s) * 0.1;
        this.torso.rotation.x = -0.18;
        this.legL.rotation.x = s * 0.9; this.legR.rotation.x = -s * 0.9;
        this.kneeL.rotation.x = -Math.max(0, -s) * 1.1 - 0.15; this.kneeR.rotation.x = -Math.max(0, s) * 1.1 - 0.15;
        this.armL.rotation.x = -s * 0.9; this.armR.rotation.x = 0.7 + s * 0.25;
        this.armL.rotation.z = -0.45; this.armR.rotation.z = 0.5;
        flow = 0.55;
        break;
      case "jump":
        this.legL.rotation.x = 0.9; this.legR.rotation.x = -0.3;
        this.kneeL.rotation.x = -1.2; this.kneeR.rotation.x = -0.8;
        this.armL.rotation.x = 0.4; this.armL.rotation.z = -1.2;
        this.armR.rotation.x = 1.4; this.armR.rotation.z = 0.4;
        // flip around body center
        b.rotation.x = -this.flip * Math.PI * 2;
        if (this.flip > 0) {
          const a = b.rotation.x;
          b.position.y = 1 - Math.cos(a) * 1;
          b.position.z = -Math.sin(a) * 1;
        } else b.position.z = 0;
        flow = 0.9;
        break;
      case "slide":
        b.rotation.x = -this.flip * Math.PI * 2;
        b.position.y = 0.55 - Math.cos(b.rotation.x) * 0.55;
        b.position.z = -Math.sin(b.rotation.x) * 0.55;
        this.torso.rotation.x = -0.9;
        this.legL.rotation.x = 1.4; this.legR.rotation.x = 1.4;
        this.kneeL.rotation.x = -1.8; this.kneeR.rotation.x = -1.8;
        this.armL.rotation.x = 1.2; this.armR.rotation.x = 1.2;
        flow = 0.3;
        break;
      case "fly":
        this.torso.rotation.x = -0.5;
        this.legL.rotation.x = -0.3 + s * 0.1; this.legR.rotation.x = -0.4 - s * 0.1;
        this.kneeL.rotation.x = -0.4; this.kneeR.rotation.x = -0.5;
        this.armL.rotation.x = 0; this.armL.rotation.z = -1.1;
        this.armR.rotation.x = 1.6; this.armR.rotation.z = 0.3;
        flow = 1.0;
        break;
      case "idle":
        b.position.y = Math.sin(t * 2.5) * 0.03;
        this.legL.rotation.x = 0; this.legR.rotation.x = 0;
        this.kneeL.rotation.x = 0; this.kneeR.rotation.x = 0;
        this.armL.rotation.x = 0; this.armL.rotation.z = -0.25 - Math.sin(t * 2.5) * 0.08;
        this.armR.rotation.x = 0.6; this.armR.rotation.z = 0.3;
        this.head.rotation.y = Math.sin(t * 0.8) * 0.3;
        flow = 0.25;
        break;
      case "ride":
        this.torso.rotation.x = -0.35;
        this.legL.rotation.x = 1.2; this.legR.rotation.x = 1.2;
        this.legL.rotation.z = -0.35; this.legR.rotation.z = 0.35;
        this.kneeL.rotation.x = -1.3; this.kneeR.rotation.x = -1.3;
        this.armL.rotation.x = 1.2; this.armR.rotation.x = 1.1;
        this.armL.rotation.z = 0.2; this.armR.rotation.z = -0.1;
        this.head.rotation.x = 0.25;
        flow = 1.2;
        break;
    }
    if (this.pose !== "jump" && this.pose !== "slide") b.position.z = 0;
    this.cape.wave(t, flow);
    this.scarf.wave(t * 1.3, flow * 0.9 + 0.2);
  }
}
