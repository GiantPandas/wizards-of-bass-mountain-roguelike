import { Node3D } from 'draum';
import * as THREE from 'three';

// The prism beam's light: a white core inside a wider coloured glow, laid along the cut
// and fading out in a couple of ticks. Damage happens where it is spawned; this is the look.
export class Beam extends Node3D {
  dirX = 1;
  dirZ = 0;
  length = 20;
  wide = false; // second stack: a thicker, brighter cut
  life = 0.16;

  ready() {
    this.rotation.y = Math.atan2(this.dirX, this.dirZ); // geometry runs along +Z
    const mk = (w, h, color, opacity) => {
      const geo = new THREE.BoxGeometry(w, h, this.length);
      geo.translate(0, 0, this.length / 2); // start at the wizard, reach down the line
      const mat = new THREE.MeshBasicMaterial({
        color, transparent: true, opacity, toneMapped: false,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      return new THREE.Mesh(geo, mat);
    };
    this.core = mk(0.1, 0.1, '#ffffff', 1);
    this.glow = mk(this.wide ? 0.55 : 0.32, 0.05, '#8fd8ff', this.wide ? 0.8 : 0.55);
    this.coreBase = 1;
    this.glowBase = this.glow.material.opacity;
    this.add(this.core, this.glow);
    this.t = this.life;
  }

  process(dt) {
    this.t -= dt;
    const f = Math.max(0, this.t / this.life);
    // ease out fast at the start so it reads as a flash of light, not a laser held down
    const e = f * f;
    this.core.material.opacity = this.coreBase * e;
    this.glow.material.opacity = this.glowBase * e;
    if (this.t <= 0) this.queueFree();
  }
}
