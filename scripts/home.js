import { Node3D } from 'draum';
import * as THREE from 'three';
import ghostScene from '../scenes/ghost.scene.js';

/** The home in the middle of the room: a pedestal with the baby circles glowing on it. */
export class Home extends Node3D {
  babyCount = 3;
  pendingGhosts = 0; // ghosts waiting in the tunnels: babies they still represent

  ready() {
    const stone = new THREE.MeshStandardMaterial({ color: '#4a3f66', roughness: 0.8 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.24, 40), stone);
    ped.position.y = 0.12;
    const ringMat = new THREE.MeshStandardMaterial({ color: '#c03cff', emissive: '#c03cff', emissiveIntensity: 1.6 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.06, 10, 60), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.26;
    this.add(ped, ring);
    this.babies = [];
    for (let i = 0; i < this.babyCount; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / this.babyCount;
      const x = Math.cos(a) * 1.1;
      const z = Math.sin(a) * 1.1;
      const mat = new THREE.MeshStandardMaterial({ color: '#ff9ad5', emissive: '#ff5a8a', emissiveIntensity: 0.8 });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), mat);
      mesh.position.set(x, 0.55, z);
      this.add(mesh);
      this.babies.push({ index: i, x, z, mesh, mat, state: 'free' });
    }
  }

  process() {
    const t = this.tree.time;
    for (const b of this.babies) {
      if (b.state === 'free') b.mat.emissiveIntensity = 0.7 + Math.sin(t * 3 + b.index * 2.1) * 0.3;
    }
  }

  nearestFree(pos) {
    let best = null;
    let bd = Infinity;
    for (const b of this.babies) {
      if (b.state !== 'free') continue;
      const d = (b.x - pos.x) ** 2 + (b.z - pos.z) ** 2;
      if (d < bd) {
        bd = d;
        best = b;
      }
    }
    return best ? { index: best.index, x: best.x, z: best.z } : null;
  }

  grab(index) {
    const b = this.babies[index];
    b.state = 'carried';
    return { index, mesh: b.mesh };
  }

  /** a thief that dies drops the baby back on the pedestal */
  release(index) {
    const b = this.babies[index];
    if (b.state === 'carried') {
      b.state = 'free';
      b.mesh.position.set(b.x, 0.55, b.z);
    }
  }

  markEscaped(index, pos) {
    const b = this.babies[index];
    b.state = 'escaped';
    b.mesh.visible = false;
    this.pendingGhosts += 1; // the ghost it leaves behind is a window to bring it home
    this.emit('escaped', index);
    // the gate spits back a ghost of it: touch the ghost and the baby comes home
    if (pos) {
      const g = ghostScene.instantiate({ position: [pos.x, 0.6, pos.z], index });
      this.getParent().addChild(g);
    }
  }

  /** a ghost was touched: the baby circle is back on the pedestal */
  restore(index) {
    const b = this.babies[index];
    if (b.state === 'escaped') {
      b.state = 'free';
      b.mesh.visible = true;
      this.pendingGhosts -= 1;
      this.emit('restored', index);
    }
  }

  /** a ghost faded without being touched: that baby is lost for good */
  ghostExpired() {
    this.pendingGhosts -= 1;
  }

  get freeCount() {
    return this.babies.filter((b) => b.state === 'free').length;
  }

  // gone for good means out the gate: babies still being carried are not lost yet, and a
  // slain thief drops its baby back on the pedestal
  get lostCount() {
    return this.babies.filter((b) => b.state === 'escaped').length;
  }

  get carriedCount() {
    return this.babies.filter((b) => b.state === 'carried').length;
  }
}