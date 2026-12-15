import { Node3D } from 'draum';
import * as THREE from 'three';

// A field a dying shape leaves behind: fire burns anyone standing in it, poison bites and
// slows. Player-only damage; wizard.hurt's invulnerability frames keep the ticks honest.
export class Hazard extends Node3D {
  kind = 'fire'; // 'fire' | 'poison'
  radius = 1.7;
  life = 4;

  ready() {
    const color = this.kind === 'fire' ? '#ff8a4f' : '#6bff9e';
    // unlit + additive so the field reads as glowing heat or ooze laid over the floor;
    // a lit material's hot emissive tone-maps to grey, which killed the first attempt
    this.baseOpacity = this.kind === 'fire' ? 0.5 : 0.55;
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: this.baseOpacity,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(this.radius, 36), mat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.03;
    this.add(disc);
    this.disc = disc;
    this.t = this.life;
    this.tick = 0.4; // first bite lands a moment after it appears
    this.phase = this.tree.random.randf() * Math.PI * 2;
  }

  process(dt) {
    this.t -= dt;
    if (this.t <= 0) return this.queueFree();
    const f = Math.max(0, this.t / this.life);
    // fade out, and breathe so it reads as heat or ooze rather than a decal
    const breathe = 1 + Math.sin(this.tree.time * 5 + this.phase) * 0.06;
    this.disc.scale.setScalar(breathe);
    this.disc.material.opacity = this.baseOpacity * (0.35 + 0.65 * f);

    const p = this.tree.getFirstNodeInGroup('player');
    if (!p) return;
    const dx = p.globalPosition.x - this.position.x;
    const dz = p.globalPosition.z - this.position.z;
    const r = this.radius + 0.4;
    if (dx * dx + dz * dz < r * r) {
      if (this.kind === 'poison') p.slowT = 0.25; // ooze in the boots
      this.tick -= dt;
      if (this.tick <= 0) {
        this.tick = this.kind === 'fire' ? 0.7 : 1.2;
        p.hurt(1, this.position);
      }
    }
  }
}
