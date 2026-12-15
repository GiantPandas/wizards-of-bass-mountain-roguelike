import { Node3D } from 'draum';
import * as THREE from 'three';

/** The home in the middle of the room: a pedestal with the baby circles glowing on it. */
export class Home extends Node3D {
  babyCount = 3;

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

  markEscaped(index) {
    const b = this.babies[index];
    b.state = 'escaped';
    b.mesh.visible = false;
    this.emit('escaped', index);
  }

  get freeCount() {
    return this.babies.filter((b) => b.state === 'free').length;
  }

  get lostCount() {
    return this.babies.filter((b) => b.state !== 'free').length;
  }
}