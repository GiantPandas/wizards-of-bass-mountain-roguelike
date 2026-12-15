import { Area3D } from 'draum';
import * as THREE from 'three';
import { sfx } from './audio.js';
import { fx } from './particles.js';

// A lost baby's ghost, waiting at the gate it was carried out of: touch it and the baby
// circle comes home to the pedestal. The comeback mechanic — gates become worth visiting.
// It fades after `life` seconds, blinking a warning first: miss the window and the baby
// is gone for good.
export class Ghost extends Area3D {
  index = 0;
  life = 8;

  ready() {
    const mat = new THREE.MeshBasicMaterial({ color: '#ff9ad5', toneMapped: false, transparent: true });
    this.body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), mat);
    this.add(this.body);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ff5a8a', toneMapped: false, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 32), ringMat);
    this.ring.rotation.x = Math.PI / 2;
    this.add(this.ring);
    this.t = 0;
    this.on('bodyEntered', (body) => {
      if (!body.inGroup('player')) return;
      const d = this.tree.find('Director');
      if (d && (d.state === 'over' || d.state === 'won')) return; // run already lost: no ghosts
      this.home()?.restore(this.index);
      sfx(this.tree, 'chime', { at: this.globalPosition });
      const fxn = fx(this.tree);
      if (fxn) fxn.burst(this.globalPosition.x, 0.7, this.globalPosition.z, { color: '#ff9ad5', count: 18, speed: 4.5, life: 0.6 });
      this.queueFree();
    });
  }

  process(dt) {
    this.t += dt;
    if (this.t > this.life) {
      // faded without being touched: tell home so the run knows this baby is lost for good
      this.home()?.ghostExpired();
      const fxn = fx(this.tree);
      if (fxn) {
        fxn.burst(this.globalPosition.x, 0.6, this.globalPosition.z, { color: '#ff9ad5', count: 10, speed: 2, life: 0.5, grav: 1.5 });
      }
      return this.queueFree();
    }
    this.body.position.y = 0.35 + Math.sin(this.t * 3) * 0.12;
    this.ring.position.y = this.body.position.y - 0.12;
    this.ring.scale.setScalar(1 + Math.sin(this.t * 3) * 0.1);
    // blink hard in the last two seconds: go now or lose it
    const left = this.life - this.t;
    const blink = left < 2 ? (Math.sin(this.t * 18) > 0 ? 1 : 0.25) : 1;
    this.body.material.opacity = blink;
    this.ring.material.opacity = 0.6 * blink;
  }

  home() {
    if (!this._home || this._home.tree !== this.tree) this._home = this.tree.find('Home');
    return this._home;
  }
}
