import { Node3D } from 'draum';
import * as THREE from 'three';
import { obstacles, inPlayfield, bounceAxis } from './arena_layout.js';
import { fx } from './particles.js';
import { sfx } from './audio.js';

/**
 * A projectile. The style sets its look and what a hit does to shapes: orb (plain),
 * crystal (chills), ember (burns, flame trail), arrow (hunts), pulse (heavy, throbs),
 * shardlet (cracks open into children). Trails ribbon behind every bullet so nothing
 * reads as a bare dot.
 */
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
  style = 'orb';
  homing = 0;    // radians per second it bends toward the nearest shape
  slow = 0;      // seconds of chill a hit applies
  burn = false;  // sets shapes alight on a hit
  splits = 0;    // children it bursts into when it bites
  chain = 0;     // extra shapes the hit arcs onto
  aoe = 0;       // rocket blast radius
  blast = 0;     // damage the blast itself deals

  ready() {
    const mat = new THREE.MeshBasicMaterial({ color: this.color, toneMapped: false });
    let geo;
    if (this.style === 'crystal') geo = new THREE.IcosahedronGeometry(this.radius + 0.06, 0);
    else if (this.style === 'arrow' || this.style === 'rocket') {
      // a cone reads as the projectile from above: tip along +Z, the way it flies
      geo = new THREE.ConeGeometry(this.style === 'rocket' ? this.radius * 1.15 : this.radius * 0.9, 0.5, this.style === 'rocket' ? 10 : 8);
      geo.rotateX(Math.PI / 2);
    } else if (this.style === 'pulse') geo = new THREE.SphereGeometry(this.radius, 16, 12);
    else if (this.style === 'shardlet') geo = new THREE.TetrahedronGeometry(this.radius + 0.06);
    else geo = new THREE.SphereGeometry(this.radius, 12, 10);
    this.mesh = new THREE.Mesh(geo, mat);
    this.add(this.mesh);
    // rockets drag a smoke wake; everything else ribbons its own colour
    this.trailColor =
      this.style === 'ember' ? '#ff8a4f' : this.style === 'rocket' ? '#9a92a6' : this.color;
    this.covers = obstacles();
    this._hit = new Set();
    this.trailT = 0;
  }

  process(dt) {
    this.life -= dt;
    if (this.life <= 0) {
      if (this.aoe > 0) this.explode(); // airburst at the end of its fuse
      return this.pop();
    }

    // seekers bend toward the nearest shape, so misses curve back into hits
    if (this.homing > 0 && !this.hostile) {
      let best = null;
      let bd = 81;
      for (const e of this.tree.getNodesInGroup('enemy')) {
        const dx = e.globalPosition.x - this.position.x;
        const dz = e.globalPosition.z - this.position.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bd) {
          bd = d2;
          best = e;
        }
      }
      if (best) {
        const want = Math.atan2(best.globalPosition.x - this.position.x, best.globalPosition.z - this.position.z);
        const cur = Math.atan2(this.dirX, this.dirZ);
        let diff = want - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const a = cur + Math.max(-this.homing * dt, Math.min(this.homing * dt, diff));
        this.dirX = Math.sin(a);
        this.dirZ = Math.cos(a);
      }
    }

    let nx = this.position.x + this.dirX * this.speed * dt;
    let nz = this.position.z + this.dirZ * this.speed * dt;
    // tables, barrels, crates and pillars stop shots from both sides: hiding behind them means it
    for (const o of this.covers) {
      if (Math.abs(nx - o.x) < o.hx + this.radius && Math.abs(nz - o.z) < o.hz + this.radius) {
        this.spark('#9a8fb8', 4, 2.5, 0.25); // dust where it buried itself
        if (this.aoe > 0) this.explode();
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
        if (this.aoe > 0) this.explode();
        return this.pop();
      }
    }
    this.position.set(nx, 0.5, nz);

    // the ribbon: rockets drag a rising smoke wake, everything else one sparkle per blink
    this.trailT -= dt;
    if (this.trailT <= 0) {
      this.trailT = this.style === 'rocket' ? 0.05 : 0.045;
      const fxn = fx(this.tree);
      if (fxn) {
        fxn.burst(this.position.x, 0.5, this.position.z, this.style === 'rocket'
          ? { color: this.trailColor, count: 3, speed: 0.9, life: 0.6, drag: 1.6, grav: -2 }
          : { color: this.trailColor, count: 1, speed: 0.4, life: 0.28, drag: 2, grav: 0 });
      }
    }
    // spin and throb so nothing looks like a static dot; cones fly point-first
    if (this.style === 'arrow' || this.style === 'rocket') this.mesh.rotation.y = Math.atan2(this.dirX, this.dirZ);
    else {
      this.mesh.rotation.x += dt * 5;
      this.mesh.rotation.z += dt * 3;
    }
    if (this.style === 'pulse') this.mesh.scale.setScalar(1 + Math.sin(this.tree.time * 18) * 0.15);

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
          e.takeHit(this.damage, { x: this.dirX, z: this.dirZ }, { slow: this.slow, burn: this.burn });
          if (this.style === 'ember') {
            const f = fx(this.tree);
            if (f) {
              f.burst(e.globalPosition.x, 0.6, e.globalPosition.z, { color: '#ff8a4f', count: 5, speed: 2.5, life: 0.35, grav: -3 });
            }
          }
          this.chainHit(e);
          if (this.aoe > 0) {
            // the rocket detonates on contact: no splitting, just a crater of damage
            this.explode();
            return this.pop();
          }
          if (this.splits > 0) this.split();
          if (this.pierce > 0) this.pierce--;
          else return this.pop();
        }
      }
    }
  }

  /** lightning arcs from the shape it hit onto the nearest others, one per chain stack */
  chainHit(first) {
    if (!this.chain) return;
    const hit = new Set([first]);
    let from = first;
    for (let k = 0; k < this.chain; k++) {
      let best = null;
      let bd = 25;
      for (const e of this.tree.getNodesInGroup('enemy')) {
        if (hit.has(e)) continue;
        const dx = e.globalPosition.x - from.globalPosition.x;
        const dz = e.globalPosition.z - from.globalPosition.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bd) {
          bd = d2;
          best = e;
        }
      }
      if (!best) break;
      hit.add(best);
      this.arc(from.globalPosition, best.globalPosition);
      best.takeHit(1, { x: 0, z: 0 });
      from = best;
    }
    sfx(this.tree, 'zap', { at: this.globalPosition, volume: 0.5 });
  }

  /** a jagged line of sparkles between two points */
  arc(a, b) {
    const fxn = fx(this.tree);
    if (!fxn) return;
    const r = this.tree.random;
    for (let t = 0.15; t < 1; t += 0.17) {
      fxn.burst(
        a.x + (b.x - a.x) * t + r.randfRange(-0.25, 0.25),
        0.6,
        a.z + (b.z - a.z) * t + r.randfRange(-0.25, 0.25),
        { color: '#bfe8ff', count: 2, speed: 1.5, life: 0.22, drag: 3 },
      );
    }
  }

  /** the bite cracks open: two children fly on at half-radians either side */
  split() {
    if (!Bullet.spawnFromScene) return;
    const base = Math.atan2(this.dirX, this.dirZ);
    for (const off of [-0.5, 0.5]) {
      const a = base + off;
      Bullet.spawnFromScene({
        position: [this.position.x, 0.5, this.position.z],
        dirX: Math.sin(a),
        dirZ: Math.cos(a),
        speed: this.speed * 0.9,
        damage: this.damage,
        hostile: false,
        bounces: this.bounces,
        pierce: 0,
        life: 0.5,
        color: this.color,
        style: this.style === 'orb' ? 'shardlet' : this.style,
        slow: this.slow,
        burn: this.burn,
        chain: this.chain,
      });
    }
    this.spark(this.color, 5, 3.5, 0.25);
  }

  /** the rocket goes off: fire, a white core, and damage to every shape in the blast */
  explode() {
    const p = this.globalPosition;
    sfx(this.tree, 'explode', { at: p, volume: 0.55 });
    const fxn = fx(this.tree);
    if (fxn) {
      fxn.burst(p.x, 0.6, p.z, { color: '#ff8a4f', count: 26, speed: 7, life: 0.55, grav: 6 });
      fxn.burst(p.x, 0.8, p.z, { color: '#ffe9c9', count: 12, speed: 4, life: 0.35, grav: 4 });
    }
    const r = this.aoe;
    const dmg = this.blast || this.damage * 2;
    for (const e of this.tree.getNodesInGroup('enemy')) {
      const dx = e.globalPosition.x - p.x;
      const dz = e.globalPosition.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < r + e.radius) e.takeHit(dmg, { x: dx / (d || 1), z: dz / (d || 1) });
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
