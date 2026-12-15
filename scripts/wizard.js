import { CharacterBody3D, Input } from 'draum';
import * as THREE from 'three';
import bulletScene from '../scenes/bullet.scene.js';
import beamScene from '../scenes/beam.scene.js';
import shockwaveScene from '../scenes/shockwave.scene.js';
import { sfx } from './audio.js';
import { fx } from './particles.js';
import { obstacles, inPlayfield } from './arena_layout.js';

// The weapons chests can hand out. Each one changes how the circle looks and how it shoots.
export const WEAPONS = {
  blaster: { name: 'Star Blaster', icon: '✦', color: '#4fc3ff', interval: 0.26, shots: [{ angle: 0 }], bounces: 0 },
  spread: { name: 'Spread Shot', icon: '✳', color: '#ffd23e', interval: 0.34, bounces: 0, shots: [{ angle: -0.26 }, { angle: 0 }, { angle: 0.26 }] },
  ricochet: { name: 'Ricochet', icon: '↩', color: '#6bff9e', interval: 0.3, bounces: 2, shots: [{ angle: 0 }] },
  boomstick: { name: 'Bass Cannon', icon: '✹', color: '#ff8a4f', interval: 0.62, bounces: 0, shots: [{ angle: -0.42 }, { angle: -0.21 }, { angle: 0 }, { angle: 0.21 }, { angle: 0.42 }], speed: 11, life: 0.55 },
};

/** The player: a hatted circle that moves, aims, shoots and dashes, and shows its wounds. */
export class Wizard extends CharacterBody3D {
  speed = 5.4;
  maxHp = 3;
  hp = 3;
  weapon = 'blaster';
  fireRate = 1;          // multiplier from upgrades
  damage = 2;
  pierce = 0;
  shieldCharges = 0;
  dashMax = 1;
  dashCharges = 1;
  dashRegen = 2.4;
  // stacking weapon traits: every pick adds, nothing is ever replaced
  spreadStacks = 0;      // +2 shots per volley each
  bounceStacks = 0;      // +2 wall bounces each
  boomStacks = 0;        // +1 heavy sub-bass pulse per volley each
  frostStacks = 0;       // rounds chill shapes: half speed for longer
  emberStacks = 0;       // rounds set shapes alight: damage ticks after the hit
  seekerStacks = 0;      // rounds bend toward the nearest shape in flight
  splitterStacks = 0;    // rounds crack open into two children when they bite
  chainStacks = 0;       // hits arc lightning onto extra shapes nearby
  rangeStacks = 0;       // shots fly longer before they fade: reach for pulses and rockets
  rocketStacks = 0;      // smoke-trailing rockets that blast a crater of damage
  beamStacks = 0;        // a prism beam cuts every shape on the line each volley
  bassStacks = 0;        // a sub-drop shockwave rolls out every couple of seconds
  orbitals = 0;          // guardian orbs circling and biting on contact
  orbMeshes = [];
  orbCd = [];
  beamCd = 0;
  bassCd = 0;
  evolvedShatter = false; // frost maxed: chilled shapes burst into ice
  evolvedInferno = false; // ember maxed: burning shapes explode

  fireCd = 0;
  invuln = 0;
  dashTime = 0;
  dashDir = { x: 0, z: -1 };
  regenT = 0;
  knock = { x: 0, z: 0 };
  aim = { x: 0, z: -1 };
  slowT = 0; // poison ooze in the boots: set by fields, eases off on its own

  ready() {
    this.buildRig();
    // the mouse aims by position: keep it in view space and unproject when we need a world point.
    // on window so pointer moves bubbling from any element still reach us
    const canvas = this.tree.canvas;
    window.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.ndc = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1) };
      this.mouseSeen = true;
    });
    this.syncHud();
  }

  buildRig() {
    // raw three so this wizard owns every material it changes
    const g = new THREE.Group();
    this.bodyMat = new THREE.MeshStandardMaterial({ color: '#7a4dff', emissive: '#3a1f9f', emissiveIntensity: 0.6, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.36, 32), this.bodyMat);
    body.position.y = -0.32;
    const hatMat = new THREE.MeshStandardMaterial({ color: '#43219c', roughness: 0.6 });
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.62, 24), hatMat);
    hat.position.y = 0.16;
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 12, 28), hatMat);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = -0.12;
    const w = WEAPONS[this.weapon];
    this.ringMat = new THREE.MeshStandardMaterial({ color: w.color, emissive: w.color, emissiveIntensity: 1.4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 40), this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.42;
    this.muzzleMat = new THREE.MeshStandardMaterial({ color: w.color, emissive: w.color, emissiveIntensity: 1.2 });
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.5), this.muzzleMat);
    muzzle.position.set(0, -0.24, 0.5);
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 24, 16),
      new THREE.MeshStandardMaterial({ color: '#6fd8ff', emissive: '#6fd8ff', emissiveIntensity: 0.8, transparent: true, opacity: 0.22 }),
    );
    this.shieldMesh.position.y = -0.1;
    this.shieldMesh.visible = false;
    g.add(body, hat, brim, ring, muzzle, this.shieldMesh);
    this.add(g);
    this.rig = g;
    this.muzzleMesh = muzzle;
  }

  physicsProcess(dt) {
    const playable = this.playing();
    let vx = 0;
    let vz = 0;
    if (playable) {
      const dir = Input.getVector('left', 'right', 'forward', 'back');
      if (this.slowT > 0) this.slowT -= dt;
      const mul = this.slowT > 0 ? 0.6 : 1;
      vx = dir.x * this.speed * mul;
      vz = dir.y * this.speed * mul;               // screen up is -Z under the top-down camera
      if (this.dashTime > 0) {
        this.dashTime -= dt;
        vx = this.dashDir.x * this.speed * 3.1;
        vz = this.dashDir.z * this.speed * 3.1;
      }
    }
    this.velocity.x = vx + this.knock.x;
    this.velocity.z = vz + this.knock.z;
    this.velocity.y = 0;
    const k = Math.exp(-8 * dt);
    this.knock.x *= k;
    this.knock.z *= k;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.fireCd > 0) this.fireCd -= dt;
    if (this.dashCharges < this.dashMax) {
      this.regenT -= dt;
      if (this.regenT <= 0) {
        this.dashCharges++;
        this.regenT = this.dashRegen;
      }
    }
    this.moveAndSlide();
  }

  process(dt) {
    const playable = this.playing();
    // aim: the right stick wins while it is pushed, otherwise the mouse position
    const stick = Input.getVector('aimLeft', 'aimRight', 'aimUp', 'aimDown');
    let firing = false;
    if (stick.length() > 0.3) {
      this.aim = norm(stick.x, stick.y);     // stick up maps to -Z, screen up
      firing = stick.length() > 0.35;
    } else if (this.mouseSeen && this.ndc) {
      const p = this.mouseWorld();
      if (p) this.aim = norm(p.x - this.globalPosition.x, p.z - this.globalPosition.z);
      firing = Input.isActionPressed('fire');
    } else {
      // no mouse and no stick yet: aim at the nearest shape, so keyboard-only play works
      const e = this.nearestEnemy(14);
      if (e) this.aim = norm(e.globalPosition.x - this.globalPosition.x, e.globalPosition.z - this.globalPosition.z);
      firing = Input.isActionPressed('fire');
    }
    if (playable) {
      if (firing && this.fireCd <= 0) this.shoot();
      if (Input.isActionJustPressed('dash') && this.dashCharges > 0 && this.dashTime <= 0) this.startDash();
      // a streak of sparkles trails the wizard while dashing
      if (this.dashTime > 0) {
        const fxn = fx(this.tree);
        if (fxn) {
          fxn.burst(this.globalPosition.x - this.aim.x * 0.5, 0.4, this.globalPosition.z - this.aim.z * 0.5, {
            color: WEAPONS[this.weapon].color, count: 2, speed: 1.2, life: 0.3, drag: 5, grav: 2,
          });
        }
      }
      // touching a shape hurts: the shapes do not get to walk through the wizard
      for (const e of this.tree.getNodesInGroup('enemy')) {
        const dx = e.globalPosition.x - this.globalPosition.x;
        const dz = e.globalPosition.z - this.globalPosition.z;
        const r = e.radius + 0.42;
        if (dx * dx + dz * dz < r * r) {
          this.hurt(1, e.globalPosition);
          break;
        }
      }
      this.updateOrbitals(dt);
      // the beam and the sub drop keep their own rhythms, independent of the trigger
      if (this.beamCd > 0) this.beamCd -= dt;
      if (this.bassStacks > 0) {
        this.bassCd -= dt;
        if (this.bassCd <= 0) {
          this.spawnShock();
          this.bassCd = 1.8 - this.bassStacks * 0.3;
        }
      }
    }
    // face the aim, blink while invulnerable, keep the shield bubble in step with charges
    this.rig.rotation.y = Math.atan2(this.aim.x, this.aim.z);
    this.bodyMat.emissiveIntensity = this.invuln > 0 && Math.sin(this.tree.time * 40) > 0 ? 1.4 : 0.5;
    this.shieldMesh.visible = this.shieldCharges > 0;
  }

  nearestEnemy(range) {
    let best = null;
    let bd = range * range;
    for (const e of this.tree.getNodesInGroup('enemy')) {
      const dx = e.globalPosition.x - this.globalPosition.x;
      const dz = e.globalPosition.z - this.globalPosition.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bd) {
        bd = d2;
        best = e;
      }
    }
    return best;
  }

  /** true while the wave is actually being played (not title, menu, over or won) */
  playing() {
    const st = this.directorState();
    return st === 'wave' || st === 'between';
  }

  directorState() {
    if (!this._dir || this._dir.tree !== this.tree) this._dir = this.tree.find('Director');
    return this._dir ? this._dir.state : 'wave';
  }

  /**
   * The pointer's world point on the aiming plane. The camera in main.scene.js looks straight
   * down (screen up is -Z), so view space maps to the floor directly: no matrices, which also
   * keeps this exact in headless runs that draw no frames.
   */
  mouseWorld() {
    if (!this._cam || this._cam.tree !== this.tree) this._cam = this.tree.find('Camera');
    const cam = this._cam;
    if (!cam) return null;
    const r = this.tree.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const dist = cam.position.y - 0.5; // aiming plane at wizard height
    const halfH = Math.tan(((cam.fov * Math.PI) / 180) / 2) * dist;
    const halfW = halfH * (r.width / r.height);
    return { x: cam.position.x + this.ndc.x * halfW, z: cam.position.z - this.ndc.y * halfH };
  }

  shoot() {
    const w = WEAPONS[this.weapon];
    this.fireCd = w.interval / this.fireRate;
    const base = Math.atan2(this.aim.x, this.aim.z);
    // the element in the volley: embers burn, frost chills, plain rounds stay plain
    const el = this.emberStacks
      ? { color: '#ff8a4f', style: 'ember', burn: true }
      : this.frostStacks
        ? { color: '#9fe8ff', style: 'crystal', burn: false }
        : { color: w.color, style: 'orb', burn: false };
    // the volley: the base shot plus two more per Spread stack in a widening fan
    const n = 1 + this.spreadStacks * 2;
    for (let i = 0; i < n; i++) {
      const angle = base + (i - (n - 1) / 2) * 0.24;
      this.spawnShot(angle, el.color, 14, 1.6, this.damage, 0.16, el.style, el.burn);
    }
    // each Bass Cannon stack adds a heavy sub pulse beside the volley
    for (let k = 0; k < this.boomStacks; k++) {
      const side = k % 2 === 0 ? 1 : -1;
      const angle = base + side * 0.45 * Math.floor(k / 2 + 1);
      this.spawnShot(angle, WEAPONS.boomstick.color, 10, 0.8, this.damage, 0.3, 'pulse', el.burn);
    }
    // each Rocket stack adds a smoke-trailing rocket that blasts whatever it lands near
    for (let k = 0; k < this.rocketStacks; k++) {
      const side = k % 2 === 0 ? 1 : -1;
      const angle = base + side * (0.5 + 0.25 * Math.floor(k / 2));
      this.spawnShot(angle, '#ffb35c', 7, 1.4, this.damage + 1, 0.26, 'rocket', el.burn, { aoe: 2, blast: this.damage + 2 });
    }
    if (this.rocketStacks) sfx(this.tree, 'launch', { at: this.globalPosition, volume: 0.35 });
    // the prism beam: an instant cut along the aim, on its own short cooldown
    if (this.beamStacks && this.beamCd <= 0) {
      this.spawnBeam(base);
      this.beamCd = 0.55;
    }
    sfx(this.tree, 'shoot', { at: this.globalPosition, volume: 0.5 });
    const fxn = fx(this.tree);
    if (fxn) {
      fxn.burst(this.globalPosition.x + this.aim.x * 0.6, 0.5, this.globalPosition.z + this.aim.z * 0.6, {
        color: w.color, count: 3, speed: 2.2, life: 0.18, drag: 7, grav: 4,
      });
    }
    this.muzzleMesh.scale.setScalar(1.35);
    this.after(0.06, () => this.muzzleMesh.scale.setScalar(1));
  }

  /** one projectile of the volley, in the direction the angle points */
  spawnShot(angle, color, speed, life, damage, radius, style = 'orb', burn = false, extra = {}) {
    const dir = { x: Math.sin(angle), z: Math.cos(angle) };
    // seekers live a touch longer per stack so the bend has room to work; longshots stretch
    // every shot's flight time, which is what actually sets its reach
    const seekerLife = life + (this.seekerStacks > 0 ? this.seekerStacks * 0.25 : 0);
    const rangeMul = 1 + this.rangeStacks * 0.3;
    const b = bulletScene.instantiate({
      position: [this.globalPosition.x + dir.x * 0.6, 0.5, this.globalPosition.z + dir.z * 0.6],
      dirX: dir.x,
      dirZ: dir.z,
      speed,
      damage,
      hostile: false,
      bounces: this.bounceStacks * 2,
      pierce: this.pierce,
      life: seekerLife * rangeMul,
      color,
      radius,
      style,
      burn,
      slow: this.frostStacks > 0 && !burn ? 1.2 + this.frostStacks * 0.5 : 0,
      // seekers bend hard and keep bending per stack: stack 1 nudges, stack 2+ nearly tracks
      homing: this.seekerStacks > 0 ? 3 + this.seekerStacks * 2 : 0,
      splits: this.splitterStacks,
      chain: this.chainStacks,
      ...extra,
    });
    this.getParent().addChild(b);
  }

  /** the prism beam: an instant line of light that cuts every shape it crosses, stopping at cover */
  spawnBeam(angle) {
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const ox = this.globalPosition.x;
    const oz = this.globalPosition.z;
    const dmg = this.damage + this.beamStacks;
    // stop at the room and hall walls first: march out until the light leaves the playfield
    let len = 26;
    for (let s = 0.25; s <= 26; s += 0.25) {
      if (!inPlayfield(ox + dirX * s, oz + dirZ * s, 0.1)) {
        len = s;
        break;
      }
    }
    // then stop at the first table, barrel, crate or pillar it meets
    for (const o of obstacles()) {
      let t0 = 0;
      let t1 = len;
      if (Math.abs(dirX) > 1e-6) {
        const a = (o.x - o.hx - ox) / dirX;
        const b = (o.x + o.hx - ox) / dirX;
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      } else if (ox < o.x - o.hx || ox > o.x + o.hx) continue;
      if (Math.abs(dirZ) > 1e-6) {
        const a = (o.z - o.hz - oz) / dirZ;
        const b = (o.z + o.hz - oz) / dirZ;
        t0 = Math.max(t0, Math.min(a, b));
        t1 = Math.min(t1, Math.max(a, b));
      } else if (oz < o.z - o.hz || oz > o.z + o.hz) continue;
      if (t0 <= t1 && t1 > 0.05) len = Math.min(len, Math.max(t0, 0.05));
    }
    // cut every shape whose body crosses the line
    for (const e of this.tree.getNodesInGroup('enemy')) {
      const ex = e.globalPosition.x - ox;
      const ez = e.globalPosition.z - oz;
      const t = ex * dirX + ez * dirZ; // along the beam
      if (t < 0 || t > len) continue;
      const px = ex - dirX * t;
      const pz = ez - dirZ * t;
      if (Math.hypot(px, pz) > e.radius + 0.3) continue;
      e.takeHit(dmg, { x: dirX, z: dirZ });
      const fxn = fx(this.tree);
      if (fxn) fxn.burst(e.globalPosition.x, 0.6, e.globalPosition.z, { color: '#bfe8ff', count: 8, speed: 4, life: 0.3 });
    }
    const beam = beamScene.instantiate({ position: [ox, 0.5, oz], dirX, dirZ, length: len, wide: this.beamStacks > 1 });
    this.getParent().addChild(beam);
    sfx(this.tree, 'zap', { at: this.globalPosition, volume: 0.8 });
    // sparks strung along the cut so it reads as light, not a line artifact
    const fxn = fx(this.tree);
    if (fxn) {
      for (let t = 0.4; t < len; t += 0.8) {
        fxn.burst(ox + dirX * t, 0.55, oz + dirZ * t, { color: '#e6f6ff', count: 1, speed: 0.6, life: 0.22, drag: 3 });
      }
    }
  }

  /** the sub drop: a bass shockwave rolling out from the wizard's boots */
  spawnShock() {
    const p = this.globalPosition;
    const s = shockwaveScene.instantiate({
      position: [p.x, 0.15, p.z],
      maxR: 2.4 + this.bassStacks * 0.7,
      damage: this.damage,
    });
    this.getParent().addChild(s);
    sfx(this.tree, 'boom', { at: p, volume: 0.6 });
    const fxn = fx(this.tree);
    if (fxn) fxn.burst(p.x, 0.4, p.z, { color: '#c03cff', count: 16, speed: 5, life: 0.4, drag: 3 });
  }

  /** guardian orbs circle the wizard and bite shapes on contact, one bite per half second each */
  updateOrbitals(dt) {
    while (this.orbMeshes.length < this.orbitals) {
      this.orbMat ??= new THREE.MeshBasicMaterial({ color: '#c9b8ff', toneMapped: false });
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), this.orbMat);
      this.add(m);
      this.orbMeshes.push(m);
    }
    for (let i = 0; i < this.orbMeshes.length; i++) {
      const m = this.orbMeshes[i];
      m.visible = i < this.orbitals;
      if (i >= this.orbitals) continue;
      const a = this.tree.time * 2.4 + (i / this.orbitals) * Math.PI * 2;
      m.position.set(Math.cos(a) * 1.35, -0.15, Math.sin(a) * 1.35);
      if ((this.orbCd[i] ?? 0) > 0) {
        this.orbCd[i] -= dt;
        continue;
      }
      const ox = this.globalPosition.x + m.position.x;
      const oz = this.globalPosition.z + m.position.z;
      for (const e of this.tree.getNodesInGroup('enemy')) {
        const dx = e.globalPosition.x - ox;
        const dz = e.globalPosition.z - oz;
        if (dx * dx + dz * dz < 0.36) {
          e.takeHit(1, { x: dx, z: dz });
          this.orbCd[i] = 0.45;
          const fxn = fx(this.tree);
          if (fxn) fxn.burst(ox, 0.6, oz, { color: '#c9b8ff', count: 6, speed: 3.5, life: 0.3 });
          break;
        }
      }
    }
  }

  startDash() {
    const dir = Input.getVector('left', 'right', 'forward', 'back');
    let dx = dir.x;
    let dz = dir.y;
    if (Math.hypot(dx, dz) < 0.2) {
      dx = this.aim.x;
      dz = this.aim.z;
    }
    const n = Math.hypot(dx, dz) || 1;
    this.dashDir = { x: dx / n, z: dz / n };
    this.dashTime = 0.16;
    this.dashCharges--;
    if (this.dashCharges < this.dashMax) this.regenT = this.dashRegen;
    this.invuln = Math.max(this.invuln, 0.24);
    sfx(this.tree, 'dash', { at: this.globalPosition, volume: 0.6 });
  }

  /** take a hit: the shield eats one first, then invulnerability frames and a knockback */
  hurt(amount = 1, from = null) {
    if (!this.playing() || this.invuln > 0 || this.dashTime > 0) return;
    if (this.shieldCharges > 0) {
      this.shieldCharges--;
      this.invuln = 0.7;
      sfx(this.tree, 'hit', { at: this.globalPosition });
      const fxn = fx(this.tree);
      if (fxn) fxn.burst(this.globalPosition.x, 0.6, this.globalPosition.z, { color: '#6fd8ff', count: 12, speed: 4.5, life: 0.4 });
      this.syncHud();
      return;
    }
    this.hp -= amount;
    this.invuln = 1.0;
    if (from) {
      const dx = this.globalPosition.x - from.x;
      const dz = this.globalPosition.z - from.z;
      const n = Math.hypot(dx, dz) || 1;
      this.knock.x = (dx / n) * 7;
      this.knock.z = (dz / n) * 7;
    }
    sfx(this.tree, 'hurt', { at: this.globalPosition });
    const fxn = fx(this.tree);
    if (fxn) fxn.burst(this.globalPosition.x, 0.6, this.globalPosition.z, { color: '#ff4f8a', count: 16, speed: 6, life: 0.5 });
    this.syncHud();
    if (this.hp <= 0) {
      const dir = this._dir;
      if (dir) dir.gameOver('You were defeated!');
    }
  }

  /** tint the ring and muzzle to a weapon mod's colour as it is picked up */
  tint(color) {
    this.ringMat.color.set(color);
    this.ringMat.emissive.set(color);
    this.muzzleMat.color.set(color);
    this.muzzleMat.emissive.set(color);
  }

  syncHud() {
    const ui = this.tree.ui;
    // evolutions: maxing an element trait transforms it, announced once and flagged for enemies
    const flags = (this.tree.flags ??= {});
    if (this.frostStacks >= 3 && !this.evolvedShatter) {
      this.evolvedShatter = true;
      flags.shatter = true;
      this.tree.find('Director')?.toast('✨ EVOLUTION — Shatter Rounds: chilled shapes burst into ice!');
    }
    if (this.emberStacks >= 3 && !this.evolvedInferno) {
      this.evolvedInferno = true;
      flags.inferno = true;
      this.tree.find('Director')?.toast('✨ EVOLUTION — Inferno Rounds: burning shapes explode!');
    }
    const hp = Math.max(0, this.hp);
    ui.set('#hearts', '♥'.repeat(hp) + '♡'.repeat(Math.max(0, this.maxHp - hp)));
    ui.show('#shieldBadge', this.shieldCharges > 0);
    if (this.shieldCharges > 0) ui.set('#shieldBadge', `◍×${this.shieldCharges}`);
    const w = WEAPONS[this.weapon];
    let badge = `${w.icon} ${w.name}`;
    if (this.spreadStacks) badge += `  ✳×${this.spreadStacks}`;
    if (this.bounceStacks) badge += `  ↩×${this.bounceStacks}`;
    if (this.boomStacks) badge += `  ✹×${this.boomStacks}`;
    if (this.frostStacks) badge += `  ❄×${this.frostStacks}${this.evolvedShatter ? '★' : ''}`;
    if (this.emberStacks) badge += `  ♨×${this.emberStacks}${this.evolvedInferno ? '★' : ''}`;
    if (this.seekerStacks) badge += `  ➳×${this.seekerStacks}`;
    if (this.splitterStacks) badge += `  ⁂×${this.splitterStacks}`;
    if (this.chainStacks) badge += `  ↯×${this.chainStacks}`;
    if (this.rangeStacks) badge += `  ➤×${this.rangeStacks}`;
    if (this.rocketStacks) badge += `  ☄×${this.rocketStacks}`;
    if (this.beamStacks) badge += `  ⌁×${this.beamStacks}`;
    if (this.bassStacks) badge += `  ◎×${this.bassStacks}`;
    if (this.orbitals) badge += `  ◑×${this.orbitals}`;
    ui.set('#weaponBadge', badge);
  }
}

function norm(x, z) {
  const n = Math.hypot(x, z) || 1;
  return { x: x / n, z: z / n };
}