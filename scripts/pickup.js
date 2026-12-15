import { Area3D } from 'draum';
import * as THREE from 'three';
import { sfx } from './audio.js';
import { fx } from './particles.js';

// A heart a slain shape drops: touch it and the wizard heals one heart, up to the max.
// Sits waiting at full health instead of being wasted, but fades after a few seconds so
// late-game floors do not pavement over with pickups — blink first, then gone.
export class Pickup extends Area3D {
  life = 6; // seconds it waits before fading

  ready() {
    const s = new THREE.Shape();
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24) * Math.PI * 2;
      const x = Math.sin(t) ** 3;
      const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); // lie flat on the floor, seen from above
    const mat = new THREE.MeshBasicMaterial({ color: '#ff4f8a', toneMapped: false, transparent: true });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.scale.setScalar(0.35);
    this.add(this.mesh);
    this.t = 0;
    this.on('bodyEntered', (body) => {
      if (!body.inGroup('player')) return;
      const p = this.tree.getFirstNodeInGroup('player');
      if (!p || p.hp >= p.maxHp) return; // full hearts: it waits for a wound
      p.hp += 1;
      p.syncHud();
      sfx(this.tree, 'heart', { at: this.globalPosition });
      const fxn = fx(this.tree);
      if (fxn) fxn.burst(this.globalPosition.x, 0.6, this.globalPosition.z, { color: '#ff4f8a', count: 14, speed: 4, life: 0.5 });
      this.queueFree();
    });
  }

  process(dt) {
    this.t += dt;
    if (this.t > this.life) {
      // faded: a soft puff so it reads as slipped away, not deleted
      const fxn = fx(this.tree);
      if (fxn) fxn.burst(this.globalPosition.x, 0.5, this.globalPosition.z, { color: '#ff4f8a', count: 6, speed: 1.5, life: 0.35, grav: 2 });
      return this.queueFree();
    }
    this.mesh.position.y = 0.45 + Math.sin(this.t * 3) * 0.1;
    this.mesh.rotation.y += dt * 2;
    // blink hard in the last two seconds: grab it or lose it
    const left = this.life - this.t;
    if (left < 2) {
      const blink = Math.sin(this.t * 18) > 0 ? 1 : 0.3;
      this.mesh.material.opacity = blink;
      this.mesh.scale.setScalar(0.35 * (0.8 + 0.2 * blink));
    }
  }
}
