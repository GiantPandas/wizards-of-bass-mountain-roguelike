import { CharacterBody3D } from 'draum';
import * as THREE from 'three';
import bulletScene from '../scenes/bullet.scene.js';
import hazardScene from '../scenes/hazard.scene.js';
import pickupScene from '../scenes/pickup.scene.js';
import shockwaveScene from '../scenes/shockwave.scene.js';
import { DOORS } from './arena_layout.js';
import { sfx } from './audio.js';
import { fx } from './particles.js';

// Every shape in the game: what it looks like, how tough it is and how it fights.
// The director spawns these by kind; bosses carry their attack list.
export const KINDS = {
  spark: { shape: 'tri', hp: 2, speed: 3.1, radius: 0.55, color: '#ff5a8a', target: 'baby', squirm: 0.3, squirmFreq: 5 },
  block: { shape: 'square', hp: 6, speed: 1.9, radius: 0.62, color: '#58d858', target: 'baby', drop: 0.25 },
  glister: { shape: 'star', hp: 3, speed: 2.3, radius: 0.55, color: '#ffd23e', target: 'player', shooter: true },
  zoomer: { shape: 'pent', hp: 2, speed: 4.6, radius: 0.5, color: '#4fc3ff', target: 'player', squirm: 0.45, squirmFreq: 9 },
  // diamond: zig-zags hard and bursts into shrapnel when it dies
  shard: { shape: 'diamond', hp: 3, speed: 2.6, radius: 0.5, color: '#ff9ad5', target: 'baby', squirm: 0.7, squirmFreq: 11, shrapnel: 6 },
  // hex ember-lobber: keeps its distance, lobs slow fire, leaves a burning field when killed
  cinder: { shape: 'hex', hp: 4, speed: 2.2, radius: 0.55, color: '#ff8a4f', target: 'player', shooter: true, bulletSpeed: 4.5, squirm: 0.35, squirmFreq: 6, field: 'fire', fieldLife: 4 },
  // slow green blob that oozes sideways and leaves a poison pool behind
  slime: { shape: 'blob', hp: 5, speed: 1.6, radius: 0.65, color: '#6bff9e', target: 'baby', squirm: 0.5, squirmFreq: 3, field: 'poison', fieldLife: 6 },
  // bosses hunt the wizard personally: they never carry a baby out, they stay and fight
  subwoofer: { shape: 'box', hp: 70, speed: 1.5, radius: 1.5, color: '#58d858', boss: true, target: 'player', title: 'The Subwoofer', attacks: ['burst', 'slam'] },
  equalizer: { shape: 'hex', hp: 120, speed: 2.1, radius: 1.7, color: '#4fc3ff', boss: true, target: 'player', title: 'The Equalizer', attacks: ['spiral', 'lance', 'burst'] },
  amplifier: { shape: 'pent', hp: 180, speed: 2.4, radius: 1.9, color: '#ffd23e', boss: true, target: 'player', title: 'The Amplifier', attacks: ['charge', 'summon', 'burst'] },
  deca: { shape: 'deca', hp: 380, speed: 1.2, radius: 2.4, color: '#c03cff', boss: true, target: 'player', title: 'The Grand Deca', attacks: ['spiral', 'burst', 'charge', 'rain', 'slam', 'summon'] },
};

/** One shape: chases the babies or the wizard, shoots when it can see, carries stolen babies home. */
export class Enemy extends CharacterBody3D {
  kind = 'spark';
  shape = 'tri';
  hp = 2;
  speed = 3.4;
  radius = 0.55;
  color = '#ff5a8a';
  target = 'baby';
  shooter = false;
  boss = false;
  title = '';
  attacks = [];

  attackT = 1.6;
  attackIndex = 0;
  spiralT = 0;
  spiralAngle = 0;
  slamT = 0; // nova wind-up timer: swells, then detonates
  chargeTime = 0;
  chargeDir = { x: 0, z: 1 };
  flash = 0;
  carry = null;
  door = 1;
  stuckT = 0;
  wander = { x: 0, z: 0 };
  knock = { x: 0, z: 0 };
  maxHp = 2;
  // squirm: how far the steering swings side to side while chasing, and how fast it swings
  squirm = 0;
  squirmFreq = 5;
  shrapnel = 0;      // hostile pellets burst out when this dies
  field = null;      // 'fire' or 'poison': a field is left where it dies
  fieldLife = 4;
  bulletSpeed = 6.5; // its shots' speed, slower for lobs like the cinder's embers
  drop = 0.1;        // chance it leaves a heart behind when slain
  slowT = 0;         // chilled: crawls at half speed until this bleeds off
  burnT = 0;         // alight: ticks for damage until this burns out
  burnTick = 0;

  ready() {
    this.maxHp = this.hp;
    this.phase = this.tree.random.randf() * Math.PI * 2; // each shape squirms on its own beat
    this.buildBody();
  }

  buildBody() {
    const g = new THREE.Group();
    this.bodyMat = new THREE.MeshStandardMaterial({
      color: this.color, emissive: this.color, emissiveIntensity: 0.55, roughness: 0.45, flatShading: true,
    });
    const d = 0.34; // how thick the flat shapes are
    if (this.shape === 'deca') {
      this.bodyMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(this.radius, 0), this.bodyMat);
      this.bodyMesh.position.y = this.radius * 0.95;
      g.add(this.bodyMesh);
    } else if (this.shape === 'box') {
      this.bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(this.radius * 1.7, d + 0.2, this.radius * 1.7), this.bodyMat);
      this.bodyMesh.position.y = (d + 0.2) / 2;
      g.add(this.bodyMesh);
    } else {
      const pts = shapePoints(this.shape, this.radius);
      const s = new THREE.Shape();
      s.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) s.lineTo(pts[i].x, pts[i].y);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2); // lie flat; the shape's +Y (its tip) becomes -Z, the way it faces
      this.bodyMesh = new THREE.Mesh(geo, this.bodyMat);
      this.bodyMesh.position.y = 0.1;
      g.add(this.bodyMesh);
    }
    // two eyes so every shape has a face to glare with
    const eyeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    const pupMat = new THREE.MeshStandardMaterial({ color: '#1b0d2c' });
    const topY = this.shape === 'deca' ? this.radius * 1.15 : d + 0.16;
    const frontZ = -this.radius * (this.shape === 'deca' ? 0.72 : 0.4);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13 + this.radius * 0.07, 12, 10), eyeMat);
      eye.position.set(side * this.radius * 0.3, topY, frontZ);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.06 + this.radius * 0.04, 10, 8), pupMat);
      pup.position.set(side * this.radius * 0.3, topY + 0.02, frontZ - 0.07 - this.radius * 0.04);
      g.add(eye, pup);
    }
    this.add(g);
    this.rig = g;
  }

  physicsProcess(dt) {
    this.velocity.y = 0;
    const st = this.directorState();
    if (st !== 'wave' && st !== 'between') {
      this.velocity.x = 0;
      this.velocity.z = 0;
      this.moveAndSlide();
      return;
    }
    // where to go: home with a stolen baby, otherwise the target
    let tx;
    let tz;
    let sp = this.speed;
    if (this.carry) {
      // the whole tunnel, out to the portal: a baby is only lost at the far end, never at
      // the room's wall threshold
      const d = DOORS[this.door];
      tx = d.ex;
      tz = d.ez;
      sp *= 1.5;
    } else {
      const t = this.pickTarget();
      tx = t.x;
      tz = t.z;
    }
    // chilled shapes crawl at half speed until the chill bleeds off
    if (this.slowT > 0) {
      this.slowT -= dt;
      sp *= 0.5;
    }
    let dx = tx - this.position.x;
    let dz = tz - this.position.z;
    const dist = Math.hypot(dx, dz) || 1;
    dx /= dist;
    dz /= dist;
    // squirm: swing the steering side to side on its own beat, so chasing shapes are
    // hard to lead-shoot and hard to corner — charges and carriers keep it straight
    if (this.squirm > 0 && this.chargeTime <= 0) {
      const a = Math.sin(this.tree.time * this.squirmFreq + this.phase) * this.squirm;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const rx = dx * c - dz * s;
      const rz = dx * s + dz * c;
      dx = rx;
      dz = rz;
    }

    // shooters keep their distance and fire when nothing blocks the shot
    if (this.shooter && !this.carry) {
      const p = this.tree.getFirstNodeInGroup('player');
      if (p) {
        const px = p.globalPosition.x - this.position.x;
        const pz = p.globalPosition.z - this.position.z;
        const pd = Math.hypot(px, pz) || 1;
        if (pd > 9) { dx = px / pd; dz = pz / pd; }
        else if (pd < 5.5) { dx = -px / pd; dz = -pz / pd; }
        else { dx = -pz / pd; dz = px / pd; } // strafe around the wizard
        this.attackT -= dt;
        if (this.attackT <= 0 && pd < 12 && this.lineOfSight(p)) {
          this.attackT = 1.5;
          this.fireAt(p.globalPosition, this.bulletSpeed);
        }
      }
    }
    // bosses wind up and run their attack list
    if (this.boss) this.runAttacks(dt, st);

    // soften crowding so shapes do not stack into one blob
    let sx = 0;
    let sz = 0;
    for (const o of this.tree.getNodesInGroup('enemy')) {
      if (o === this) continue;
      const ox = this.position.x - o.position.x;
      const oz = this.position.z - o.position.z;
      const d2 = ox * ox + oz * oz;
      const min = this.radius + o.radius;
      if (d2 > 0.0001 && d2 < min * min) {
        const d = Math.sqrt(d2);
        sx += (ox / d) * (min - d);
        sz += (oz / d) * (min - d);
      }
    }
    let vx = dx * sp + sx * 2.2 + this.knock.x;
    let vz = dz * sp + sz * 2.2 + this.knock.z;
    const k = Math.exp(-8 * dt);
    this.knock.x *= k;
    this.knock.z *= k;
    if (this.chargeTime > 0) {
      this.chargeTime -= dt;
      vx = this.chargeDir.x * this.speed * 3;
      vz = this.chargeDir.z * this.speed * 3;
    }
    if (this.stuckT > 0) {
      this.stuckT -= dt;
      vx += this.wander.x * sp;
      vz += this.wander.z * sp;
    }
    this.velocity.x = vx;
    this.velocity.z = vz;
    this.moveAndSlide();
    // ground against a table: sidestep along it for a moment instead of grinding
    if (this.getSlideCollisionCount() > 0 && Math.hypot(dx, dz) > 0.1 && this.chargeTime <= 0) {
      const n = this.getSlideCollision(0).normal;
      let wx = -n.z;
      let wz = n.x;
      if (wx * dx + wz * dz < 0) {
        wx = -wx;
        wz = -wz;
      }
      this.wander = { x: wx, z: wz };
      this.stuckT = 0.35;
    }
    // face the way it moves (flat shapes point their tip along -Z locally)
    const speed = Math.hypot(vx, vz);
    if (speed > 0.2 && this.shape !== 'deca') this.rig.rotation.y = Math.atan2(-vx, -vz);

    // stolen babies ride above the shape; reaching a hallway door with one loses it
    if (this.carry) {
      this.carry.mesh.position.set(this.globalPosition.x, 1.15, this.globalPosition.z);
      if (dist < 1.4) {
        this.home().markEscaped(this.carry.index, { x: this.globalPosition.x, z: this.globalPosition.z });
        this.queueFree();
        return;
      }
    } else if (!this.boss) {
      // minions snatch a baby when they touch one; bosses hunt the wizard and never carry
      const home = this.home();
      const b = home && home.nearestFree(this.position);
      if (b && Math.hypot(b.x - this.position.x, b.z - this.position.z) < this.radius + 0.5) {
        this.carry = home.grab(b.index);
        // run for the nearest of the four gates
        let bestDoor = 0;
        let bestD = Infinity;
        for (let i = 0; i < DOORS.length; i++) {
          const dd = (DOORS[i].x - this.position.x) ** 2 + (DOORS[i].z - this.position.z) ** 2;
          if (dd < bestD) {
            bestD = dd;
            bestDoor = i;
          }
        }
        this.door = bestDoor;
        sfx(this.tree, 'steal', { at: this.globalPosition });
        const fxn = fx(this.tree);
        if (fxn) fxn.burst(this.globalPosition.x, 0.7, this.globalPosition.z, { color: '#ff9ad5', count: 10, speed: 3.5, life: 0.45 });
      }
    }
  }

  process(dt) {
    if (this.flash > 0) {
      this.flash -= dt;
      this.bodyMat.emissiveIntensity = 0.55 + Math.max(0, this.flash) * 9;
    }
    // alight: every 0.4 s the fire takes a heart out of it, with a spark to show for it
    if (this.burnT > 0) {
      this.burnT -= dt;
      this.burnTick -= dt;
      if (this.burnTick <= 0) {
        this.burnTick = 0.4;
        this.hp -= 1;
        this.flash = 0.08;
        const fxn = fx(this.tree);
        if (fxn) {
          fxn.burst(this.globalPosition.x, 0.6, this.globalPosition.z, { color: '#ff8a4f', count: 3, speed: 2, life: 0.3, grav: -2 });
        }
        if (this.hp <= 0) this.die();
      }
    }
    if (this.shape === 'deca') this.bodyMesh.rotation.y += dt * 0.6;
    // slam wind-up: the boss swells, then the floor answers with a nova and a hostile ring
    if (this.slamT > 0) {
      this.slamT -= dt;
      if (this.slamT <= 0) {
        sfx(this.tree, 'boom', { at: this.globalPosition, volume: 0.8 });
        const fxn = fx(this.tree);
        if (fxn) {
          const p = this.globalPosition;
          fxn.burst(p.x, 0.7, p.z, { color: this.color, count: 40, speed: 8, life: 0.6, grav: 5 });
          fxn.burst(p.x, 0.9, p.z, { color: '#ffffff', count: 16, speed: 5, life: 0.4, grav: 4 });
        }
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2 + this.phase;
          this.spawnBullet({ x: Math.sin(a), z: Math.cos(a) }, 7);
        }
        const s = shockwaveScene.instantiate({
          position: [this.position.x, 0.15, this.position.z],
          maxR: 3.6,
          damage: 1,
          hostile: true,
        });
        this.getParent().addChild(s);
      }
    }
    if (this.spiralT > 0) {
      this.spiralT -= dt;
      this.spiralFireT = (this.spiralFireT ?? 0) - dt;
      if (this.spiralFireT <= 0) {
        this.spiralFireT = 0.09;
        this.spiralAngle += 0.42;
        const dir = { x: Math.sin(this.spiralAngle), z: Math.cos(this.spiralAngle) };
        this.spawnBullet(dir, 6);
      }
    }
  }

  pickTarget() {
    if (this.target === 'player') {
      const p = this.tree.getFirstNodeInGroup('player');
      if (p) return p.globalPosition;
    }
    const home = this.home();
    const b = home && home.nearestFree(this.position);
    if (b) return { x: b.x, z: b.z };
    const p = this.tree.getFirstNodeInGroup('player');
    return p ? p.globalPosition : { x: 0, z: 0 };
  }

  lineOfSight(target) {
    // tables and walls block: a shot that hits cover before the wizard is not fired
    const from = { x: this.position.x, y: 0.5, z: this.position.z };
    const to = { x: target.globalPosition.x, y: 0.5, z: target.globalPosition.z };
    const hit = this.tree.physics.raycast(from, to, { mask: 1 });
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    return !hit || hit.distance > dist - 0.7;
  }

  runAttacks(dt, st) {
    if (st !== 'wave') return;
    if (this.chargeTime <= 0 && this.spiralT <= 0 && this.slamT <= 0) {
      this.attackT -= dt;
      if (this.attackT <= 0) {
        const attack = this.attacks[this.attackIndex % this.attacks.length];
        this.attackIndex++;
        const p = this.tree.getFirstNodeInGroup('player');
        if (attack === 'burst') {
          const n = this.hp / this.maxHp < 0.5 ? 16 : 10;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + this.attackIndex;
            this.spawnBullet({ x: Math.sin(a), z: Math.cos(a) }, 5.5);
          }
          sfx(this.tree, 'boss', { at: this.globalPosition, volume: 0.4 });
          this.attackT = 3.2;
        } else if (attack === 'spiral') {
          this.spiralT = 2.4;
          this.spiralFireT = 0;
          this.attackT = 4.2;
        } else if (attack === 'charge' && p) {
          const dx = p.globalPosition.x - this.position.x;
          const dz = p.globalPosition.z - this.position.z;
          const n = Math.hypot(dx, dz) || 1;
          this.chargeDir = { x: dx / n, z: dz / n };
          this.chargeTime = 1.1;
          this.flash = 0.5;
          this.attackT = 4.5;
        } else if (attack === 'slam') {
          // swell as a tell, then detonate: process() fires the nova when the wind-up ends
          this.slamT = 0.6;
          this.flash = 0.6;
          this.attackT = 4.2;
        } else if (attack === 'lance' && p) {
          // three fast bolts in a tight fan straight at the wizard: punishment for standing still
          const base = Math.atan2(p.globalPosition.x - this.position.x, p.globalPosition.z - this.position.z);
          for (const off of [-0.16, 0, 0.16]) {
            this.spawnBullet({ x: Math.sin(base + off), z: Math.cos(base + off) }, 9);
          }
          sfx(this.tree, 'zap', { at: this.globalPosition, volume: 0.5 });
          this.attackT = 3.2;
        } else if (attack === 'rain' && p) {
          // encircle: slow shots rise in a ring around the wizard and drift inward together
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + this.attackIndex;
            const px = p.globalPosition.x + Math.sin(a) * 5.5;
            const pz = p.globalPosition.z + Math.cos(a) * 5.5;
            const dx = p.globalPosition.x - px;
            const dz = p.globalPosition.z - pz;
            const n = Math.hypot(dx, dz) || 1;
            this.spawnBulletFrom({ x: px, z: pz }, { x: dx / n, z: dz / n }, 3.4);
          }
          sfx(this.tree, 'boss', { at: this.globalPosition, volume: 0.35 });
          this.attackT = 5;
        } else if (attack === 'summon') {
          const dir = this.tree.find('Director');
          // escorts get meaner as the fight wears on: sparks, then cinders, then slimes
          const escorts = ['spark', 'cinder', 'slime'];
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2 + this.attackIndex;
            dir?.spawnAt(escorts[(this.attackIndex + i) % escorts.length], {
              x: this.position.x + Math.sin(a) * (this.radius + 1),
              z: this.position.z + Math.cos(a) * (this.radius + 1),
            });
          }
          this.attackT = 6;
        }
      }
    }
  }

  fireAt(point, speed) {
    const dx = point.x - this.position.x;
    const dz = point.z - this.position.z;
    const n = Math.hypot(dx, dz) || 1;
    this.spawnBullet({ x: dx / n, z: dz / n }, speed);
  }

  spawnBullet(dir, speed) {
    this.spawnBulletFrom({ x: this.position.x + dir.x * (this.radius + 0.2), z: this.position.z + dir.z * (this.radius + 0.2) }, dir, speed);
  }

  /** a shot from an arbitrary point: the rain attack drops them in a ring around the wizard */
  spawnBulletFrom(point, dir, speed) {
    const b = bulletScene.instantiate({
      position: [point.x, 0.5, point.z],
      dirX: dir.x,
      dirZ: dir.z,
      speed,
      damage: 1,
      hostile: true,
      bounces: 0,
      pierce: 0,
      life: 3,
      color: '#ff5a8a',
    });
    this.getParent().addChild(b);
  }

  takeHit(dmg = 1, dir = { x: 0, z: 0 }, opts = {}) {
    if (this.hp <= 0) return;
    this.hp -= dmg;
    this.flash = 0.12;
    const push = this.boss ? 0.4 : 2.2;
    this.knock = { x: dir.x * push, z: dir.z * push };
    sfx(this.tree, 'hit', { at: this.globalPosition, volume: 0.4 });
    if (opts.slow) this.slowT = Math.max(this.slowT, opts.slow);
    if (opts.burn) {
      this.burnT = Math.max(this.burnT, 2.5);
      this.burnTick = 0.4;
    }
    if (this.hp <= 0) this.die();
  }

  die() {
    this.emit('died', { pos: { x: this.position.x, z: this.position.z }, boss: this.boss, kind: this.kind });
    sfx(this.tree, this.boss ? 'explode' : 'die', { at: this.globalPosition });
    // the shape comes apart in its own colour; bosses go out with a bang and a white core
    const fxn = fx(this.tree);
    if (fxn) {
      const p = this.globalPosition;
      fxn.burst(p.x, 0.6, p.z, {
        color: this.color, count: this.boss ? 70 : 16,
        speed: this.boss ? 9 : 5.5, life: this.boss ? 1.1 : 0.5, grav: 8,
      });
      if (this.boss) fxn.burst(p.x, 0.8, p.z, { color: '#ffffff', count: 30, speed: 6, life: 0.7, grav: 6 });
    }
    // death payloads: shrapnel pellets fly out, or a field is left burning / oozing
    for (let i = 0; i < this.shrapnel; i++) {
      const a = (i / this.shrapnel) * Math.PI * 2 + this.phase;
      this.spawnBullet({ x: Math.sin(a), z: Math.cos(a) }, 6);
    }
    if (this.field) {
      const h = hazardScene.instantiate({
        position: [this.position.x, 0, this.position.z],
        kind: this.field,
        life: this.fieldLife,
      });
      this.getParent().addChild(h);
    }
    if (this.carry) this.home()?.release(this.carry.index); // a slain thief drops the baby back
    // evolved elements transform deaths: inferno blows every shape up, shatter bursts
    // chilled ones into friendly ice shards
    const flags = this.tree.flags;
    if (!this.boss && flags?.inferno) {
      sfx(this.tree, 'explode', { at: this.globalPosition, volume: 0.4 });
      const f2 = fx(this.tree);
      if (f2) {
        const p = this.globalPosition;
        f2.burst(p.x, 0.6, p.z, { color: '#ff8a4f', count: 18, speed: 6, life: 0.5, grav: 6 });
      }
      for (const o of this.tree.getNodesInGroup('enemy')) {
        if (o === this) continue;
        const dx = o.globalPosition.x - this.position.x;
        const dz = o.globalPosition.z - this.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.7 + o.radius) o.takeHit(2, { x: dx / (d || 1), z: dz / (d || 1) });
      }
    }
    if (!this.boss && flags?.shatter && this.slowT > 0) {
      sfx(this.tree, 'shatter', { at: this.globalPosition, volume: 0.6 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + this.phase;
        // spawn past the body's edge: bullets pop on contact, and the corpse is still
        // in the tree for one frame — shards born inside it would die instantly
        const dirX = Math.sin(a);
        const dirZ = Math.cos(a);
        const shard = bulletScene.instantiate({
          position: [this.position.x + dirX * (this.radius + 0.3), 0.5, this.position.z + dirZ * (this.radius + 0.3)],
          dirX,
          dirZ,
          speed: 9,
          damage: 1,
          hostile: false,
          life: 0.45,
          color: '#9fe8ff',
          radius: 0.14,
          style: 'crystal',
        });
        this.getParent().addChild(shard);
      }
    }
    // hearts: shapes sometimes leave one behind when slain; bosses always do
    if (this.boss || this.tree.random.chance(this.drop)) {
      const h = pickupScene.instantiate({ position: [this.position.x, 0, this.position.z] });
      this.getParent().addChild(h);
    }
    this.queueFree();
  }

  home() {
    if (!this._home || this._home.tree !== this.tree) this._home = this.tree.find('Home');
    return this._home;
  }

  directorState() {
    if (!this._dir || this._dir.tree !== this.tree) this._dir = this.tree.find('Director');
    return this._dir ? this._dir.state : 'wave';
  }
}

// outline points for the flat shapes, tip at +Y (which becomes the way it faces)
function shapePoints(shape, r) {
  const pts = [];
  if (shape === 'tri') {
    pts.push({ x: 0, y: r }, { x: -r * 0.9, y: -r * 0.7 }, { x: r * 0.9, y: -r * 0.7 });
  } else if (shape === 'square') {
    const q = r * 0.85;
    pts.push({ x: -q, y: -q }, { x: q, y: -q }, { x: q, y: q }, { x: -q, y: q });
  } else if (shape === 'pent' || shape === 'hex') {
    const n = shape === 'pent' ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i / n) * Math.PI * 2;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
  } else if (shape === 'diamond') {
    pts.push({ x: 0, y: r }, { x: -r * 0.7, y: 0 }, { x: 0, y: -r }, { x: r * 0.7, y: 0 });
  } else if (shape === 'blob') {
    // a lumpy circle: ten points with a fixed wobble, so it reads as ooze not geometry
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rad = r * (1 + 0.18 * Math.sin(i * 2.7));
      pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
    }
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
      pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
    }
  }
  return pts;
}