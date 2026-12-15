import { Node3D } from 'draum';
import * as THREE from 'three';

// One additive Points cloud for every sparkle in the game: hit sparks, death bursts,
// muzzle flashes, chest fountains, upgrade confetti. Particles fade to black (which is
// invisible under additive blending), so one draw call covers all of them. Directions
// come from tree.random, so runs stay repeatable.
const CAP = 1500;

export class Particles extends Node3D {
  ready() {
    this.pos = new Float32Array(CAP * 3);
    this.col = new Float32Array(CAP * 3);
    this.base = new Float32Array(CAP * 3);
    this.vel = new Float32Array(CAP * 3);
    this.life = new Float32Array(CAP);
    this.maxLife = new Float32Array(CAP);
    this.drag = new Float32Array(CAP);
    this.grav = new Float32Array(CAP);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.2, vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false; // positions move every tick; no bounding sphere to keep
    this.add(this.points);
    this.cursor = 0;
    this._c = new THREE.Color();
  }

  /** A burst of sparkles at (x, y, z): colour, how many, how fast, how long it lives. */
  burst(x, y, z, { color = '#ffffff', count = 10, speed = 4, life = 0.5, spread = 1, drag = 3, grav = 9 } = {}) {
    const r = this.tree.random;
    this._c.set(color);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % CAP;
      const i3 = i * 3;
      const a = r.randf() * Math.PI * 2;
      const s = speed * (0.4 + r.randf() * 0.6);
      this.pos[i3] = x;
      this.pos[i3 + 1] = y;
      this.pos[i3 + 2] = z;
      this.vel[i3] = Math.cos(a) * s * spread;
      this.vel[i3 + 1] = r.randfRange(0.5, 1.6) * speed * 0.6;
      this.vel[i3 + 2] = Math.sin(a) * s * spread;
      this.base[i3] = this._c.r;
      this.base[i3 + 1] = this._c.g;
      this.base[i3 + 2] = this._c.b;
      this.col[i3] = this._c.r;
      this.col[i3 + 1] = this._c.g;
      this.col[i3 + 2] = this._c.b;
      const l = life * (0.6 + r.randf() * 0.4);
      this.life[i] = l;
      this.maxLife[i] = l;
      this.drag[i] = drag;
      this.grav[i] = grav;
    }
  }

  process(dt) {
    let dirty = false;
    for (let i = 0; i < CAP; i++) {
      if (this.life[i] <= 0) continue;
      dirty = true;
      this.life[i] -= dt;
      const i3 = i * 3;
      const k = Math.exp(-this.drag[i] * dt);
      this.vel[i3] *= k;
      this.vel[i3 + 2] *= k;
      this.vel[i3 + 1] -= this.grav[i] * dt;
      this.pos[i3] += this.vel[i3] * dt;
      this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
      this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      if (this.pos[i3 + 1] < 0.04) { // sparkle on the floor, then settle
        this.pos[i3 + 1] = 0.04;
        this.vel[i3 + 1] *= -0.35;
      }
      if (this.life[i] <= 0) {
        this.col[i3] = 0;
        this.col[i3 + 1] = 0;
        this.col[i3 + 2] = 0;
      } else {
        const f = this.life[i] / this.maxLife[i];
        this.col[i3] = this.base[i3] * f;
        this.col[i3 + 1] = this.base[i3 + 1] * f;
        this.col[i3 + 2] = this.base[i3 + 2] * f;
      }
    }
    if (dirty) {
      this.points.geometry.attributes.position.needsUpdate = true;
      this.points.geometry.attributes.color.needsUpdate = true;
    }
  }
}

/** The FX cloud every script sparkles through, cached per tree. */
export function fx(tree) {
  if (!fx._node || fx._node.tree !== tree) fx._node = tree.find('FX');
  return fx._node;
}
