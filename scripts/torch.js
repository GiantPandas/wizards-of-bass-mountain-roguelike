import { Node3D, OmniLight3D } from 'draum';
import * as THREE from 'three';

/** A wall torch: bracket, flame and a light that flickers on its own phase. */
export class Torch extends Node3D {
  ready() {
    const bracketMat = new THREE.MeshStandardMaterial({ color: '#2a1a3a', roughness: 0.8 });
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.22), bracketMat);
    bracket.position.y = 1.3;
    this.flameMat = new THREE.MeshStandardMaterial({ color: '#ffb45e', emissive: '#ff8a2a', emissiveIntensity: 2.4 });
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 10), this.flameMat);
    this.flame.position.y = 1.72;
    this.add(bracket, this.flame);
    this.light = new OmniLight3D();
    this.light.color = '#ff9a4f';
    this.light.energy = 3.4;
    this.light.range = 9;
    this.light.position.set(0, 1.8, 0);
    this.addChild(this.light);
    this.phase = this.tree.random.randfRange(0, 6.28);
  }

  process() {
    const t = this.tree.time;
    const flicker = Math.sin(t * 13 + this.phase) * 0.45 + this.tree.random.randf() * 0.3;
    this.light.energy = 3.2 + flicker;
    this.flame.scale.y = 1 + flicker * 0.25;
    this.flameMat.emissiveIntensity = 2.2 + flicker * 1.5;
  }
}