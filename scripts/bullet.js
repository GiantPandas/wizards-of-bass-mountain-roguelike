import { Node3D } from 'draum';
import * as THREE from 'three';
import { obstacles, inPlayfield, bounceAxis } from './arena_layout.js';
import { fx } from './particles.js';

/** A projectile: flies straight, dies on cover or outside the playfield, ricochets when it can. */
export class Bullet extends Node3D {
  dirX = 1;
  dirZ = 0;
  speed = 14;
  damage = 1;
  hostile = false;
  bounces = 0;
  pierce = 0;
  life = 1.6;
  radius = 0.16;
  color = '#6fd8ff';

  ready() {
    const mat = new THREE.MeshStandardMaterial({ color: this.color, emissive: this.color, emissiveIntensity: 2.2 });
    this.add(new THREE.Mesh(new THREE.SphereGeometry(this.radius, 12, 10), mat));
    this.covers = obstacles();
    this._hit = new Set();
  }

  process(dt) {
    this.life -= dt;
    if (this.life <= 0) return this.pop();
    let nx = this.position.x + this.dirX * this.speed * dt;
    let nz = this.position.z + this.dirZ * this.speed * dt;
    // tables, barrels and crates stop shots from both sides: that is what hiding behind them means
    for (const o of this.covers) {
      if (Math.abs(nx - o.x) < o.hx + this.radius && Math.abs(nz - o.z) < o.hz + this.radius) {
        this.spark('#9a8fb8', 4, 2.5, 0.25); // dust where it buried itself
        return this.pop();
      }
    }
    if (!inPlayfield(nx, nz, this.radius * 0.5)) {
      const axis = bounceAxis(this.position.x, this.position.z, nx, nz);
      if (this.bounces > 0 && axis) {
        if (axis.includes('x')) this.dirX = -this.dirX;
        if (axis.includes('z')) this.dirZ = -this.dirZ;
        this.bounces--;
        this.spark(this.color, 3, 3, 0.2); // a flash where it rebounded
        nx = this.position.x + this.dirX * this.speed * dt;
        nz = this.position.z + this.dirZ * this.speed * dt;
      } else {
        return this.pop();
      }
    }
    this.position.set(nx, 0.5, nz);
    if (this.hostile) {
      const p = this.tree.getFirstNodeInGroup('player');
      if (p) {
        const dx = p.globalPosition.x - nx;
        const dz = p.globalPosition.z - nz;
        const r = 0.42 + this.radius;
        if (dx * dx + dz * dz < r * r) {
          p.hurt(this.damage, this.position);
          this.pop();
        }
      }
    } else {
      for (const e of this.tree.getNodesInGroup('enemy')) {
        if (this._hit.has(e)) continue;
        const dx = e.globalPosition.x - nx;
        const dz = e.globalPosition.z - nz;
        const r = e.radius + this.radius;
        if (dx * dx + dz * dz < r * r) {
          this._hit.add(e);
          this.spark(this.color, 6, 5, 0.3); // sparks where it bit the shape
          e.takeHit(this.damage, { x: this.dirX, z: this.dirZ });
          if (this.pierce > 0) this.pierce--;
          else return this.pop();
        }
      }
    }
  }

  /** a little sparkle at the bullet's spot */
  spark(color, count, speed, life) {
    const fxn = fx(this.tree);
    if (fxn) fxn.burst(this.position.x, 0.5, this.position.z, { color, count, speed, life, drag: 4 });
  }

  pop() {
    this.queueFree();
  }
}