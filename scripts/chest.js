import { Area3D } from 'draum';
import * as THREE from 'three';
import { sfx } from './audio.js';
import { fx } from './particles.js';

/** The reward chest the last shape of a wave drops: touch it and the upgrade menu opens. */
export class Chest extends Area3D {
  ready() {
    const wood = new THREE.MeshStandardMaterial({ color: '#7a4a26', roughness: 0.7 });
    const gold = new THREE.MeshStandardMaterial({ color: '#ffd23e', emissive: '#ffd23e', emissiveIntensity: 0.9 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.65), wood);
    base.position.y = 0.25;
    this.lid = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.65), wood);
    this.lid.position.set(0, 0.6, -0.3);
    this.glow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.5), gold);
    this.glow.position.y = 0.52;
    this.add(base, this.lid, this.glow);
    this.opened = false;
    this.on('bodyEntered', (body) => {
      if (this.opened || !body.inGroup('player')) return;
      this.opened = true;
      this.$('Trigger').disabled = true;
      sfx(this.tree, 'chest', { at: this.globalPosition });
      const fxn = fx(this.tree);
      if (fxn) fxn.burst(this.globalPosition.x, 0.7, this.globalPosition.z, { color: '#ffd23e', count: 26, speed: 5, life: 0.9, grav: 11 });
      this.emit('opened', this.globalPosition);
    });
  }

  process(dt) {
    if (!this.opened) return;
    // the lid flips and the glow rises while the menu is open
    this.lid.rotation.x = Math.min(1.9, this.lid.rotation.x + dt * 6);
    this.glow.position.y = Math.min(1.1, this.glow.position.y + dt * 1.2);
  }
}