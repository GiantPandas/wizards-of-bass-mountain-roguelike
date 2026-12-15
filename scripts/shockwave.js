import { Node3D } from 'draum';
import * as THREE from 'three';
import { fx } from './particles.js';

// The sub drop: a purple ring of bass rolling out from the wizard's boots. It grows to
// maxR, deals its damage once to every shape the band sweeps over, and fades as it goes.
export class Shockwave extends Node3D {
  maxR = 3;
  damage = 1;
  hostile = false; // a boss's slam hurts the wizard; the player's sub drop hurts shapes

  ready() {
    const geo = new THREE.RingGeometry(0.82, 1, 48);
    geo.rotateX(-Math.PI / 2); // lie flat on the floor
    this.mat = new THREE.MeshBasicMaterial({
      color: '#c03cff', transparent: true, opacity: 0.95, toneMapped: false,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.add(this.mesh);
    this.r = 0.3;
    this.grow = this.maxR / 0.42; // the sweep takes well under half a second
    this.hit = new Set();
  }

  process(dt) {
    this.r += this.grow * dt;
    this.mesh.scale.setScalar(this.r);
    this.mat.opacity = Math.max(0, 0.95 * (1 - this.r / this.maxR));
    if (this.hostile) {
      // a boss slam: the band sweeps over the wizard and hurts once as it passes
      const p = this.tree.getFirstNodeInGroup('player');
      if (p) {
        const d = Math.hypot(p.globalPosition.x - this.position.x, p.globalPosition.z - this.position.z);
        if (!this.hit.has(p) && d <= this.r + 0.42 && d >= this.r - 0.75) {
          this.hit.add(p);
          p.hurt(this.damage, { x: this.position.x, z: this.position.z });
        }
      }
    } else {
      // the band: shapes just at the leading edge get hit once each
      for (const e of this.tree.getNodesInGroup('enemy')) {
        if (this.hit.has(e)) continue;
        const dx = e.globalPosition.x - this.position.x;
        const dz = e.globalPosition.z - this.position.z;
        const d = Math.hypot(dx, dz);
        if (d <= this.r + e.radius * 0.5 && d >= this.r - 0.75) {
          this.hit.add(e);
          e.takeHit(this.damage, { x: dx / (d || 1), z: dz / (d || 1) });
          const fxn = fx(this.tree);
          if (fxn) fxn.burst(e.globalPosition.x, 0.6, e.globalPosition.z, { color: '#c03cff', count: 6, speed: 3.5, life: 0.3 });
        }
      }
    }
    if (this.r >= this.maxR) this.queueFree();
  }
}
