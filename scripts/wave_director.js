import { Node3D, Input } from 'draum';
import enemyScene from '../scenes/enemy.scene.js';
import chestScene from '../scenes/chest.scene.js';
import { KINDS } from './enemy.js';
import { rollUpgrades } from './upgrades.js';
import { ROOM, DOORS } from './arena_layout.js';
import { sfx } from './audio.js';
import { fx } from './particles.js';

const WAVES = 20;

/** Runs the whole match: waves, spawn queues, chests, upgrade menus, bosses and the end screens. */
export class WaveDirector extends Node3D {
  state = 'title'; // title · wave · between · menu · over · won
  wave = 0;
  kills = 0;
  queue = [];
  spawnT = 0;
  counts = {}; // upgrade ids taken, so maxed ones stop being offered
  bossNode = null;
  lastKill = null;
  chestNode = null;

  ready() {
    this.ui = this.tree.ui;
    const home = this.tree.find('Home');
    if (home) {
      home.on('escaped', () => {
        this.toast('A baby circle was taken — its ghost waits in the tunnel!');
      });
    }
  }

  process(dt) {
    if (this.state === 'title') {
      if (Input.isActionJustPressed('start') || Input.isActionJustPressed('confirm')) this.beginRun();
      return;
    }
    // lost for good only when every baby is out the gate AND no ghosts are left to fetch:
    // a ghost waiting in its tunnel is still a way to bring that circle home
    const home = this.tree.find('Home');
    if (home && this.state === 'wave' && home.lostCount >= home.babyCount && home.pendingGhosts === 0) {
      this.gameOver('The shapes took every baby circle!');
      return;
    }
    if (this.state === 'wave') {
      this.spawnT -= dt;
      if (this.queue.length && this.spawnT <= 0) {
        const s = this.queue.shift();
        this.spawnEnemy(s);
        this.spawnT = s.gap;
      }
      if (this.bossNode) {
        const frac = Math.max(0, this.bossNode.hp / this.bossNode.maxHp);
        this.ui.style('#bossFill', 'width', `${frac * 100}%`);
      }
      if (!this.queue.length && this.tree.getNodesInGroup('enemy').length === 0) this.waveCleared();
      return;
    }
    if (this.state === 'menu') {
      this.menuInput();
      return;
    }
    if (this.state === 'over' || this.state === 'won') {
      if (Input.isActionJustPressed('retry')) this.tree.reloadCurrentScene();
    }
  }

  beginRun() {
    this.ui.show('#title', false);
    this.state = 'between';
    this.after(0.6, () => this.beginWave(1));
  }

  beginWave(n) {
    this.wave = n;
    this.ui.set('#waveBadge', `WAVE ${n}/${WAVES}`);
    this.queue = [];
    this.spawnT = 0.5;
    if (n >= WAVES) {
      this.banner('Round 20 — The Grand Deca!');
      sfx(this.tree, 'boss');
      this.spawnBoss('deca');
    } else if (n % 5 === 0) {
      const kind = n === 5 ? 'subwoofer' : n === 10 ? 'equalizer' : 'amplifier';
      this.banner(`Wave ${n} — Mini Boss!`);
      sfx(this.tree, 'boss');
      this.spawnBoss(kind);
      for (let i = 0; i < 2 + Math.floor(n / 5); i++) this.queue.push({ kind: 'spark', door: i % DOORS.length, gap: 1.4 });
    } else {
      this.banner(`Wave ${n}`);
      sfx(this.tree, 'wave');
      // a dense room: shapes keep coming faster and in bigger waves than the body budget allows
      const count = Math.min(40, 5 + n * 2);
      const pool = ['spark'];
      if (n >= 2) pool.push('block');
      if (n >= 3) pool.push('shard');
      if (n >= 4) pool.push('glister');
      if (n >= 6) pool.push('cinder');
      if (n >= 7) pool.push('zoomer');
      if (n >= 9) pool.push('slime');
      const gap = Math.max(0.3, 0.95 - n * 0.035);
      for (let i = 0; i < count; i++) {
        this.queue.push({
          kind: this.tree.random.pick(pool),
          door: this.tree.random.randiRange(0, DOORS.length - 1),
          gap,
          hpScale: 1 + (n - 1) * 0.05,
        });
      }
    }
    this.state = 'wave';
  }

  spawnEnemy(s) {
    const k = KINDS[s.kind];
    const d = DOORS[s.door];
    const e = enemyScene.instantiate({
      position: [d.x + this.tree.random.randfRange(-0.5, 0.5), 0.6, d.z + this.tree.random.randfRange(-1, 1)],
      ...k,
      kind: s.kind,
      hp: Math.ceil(k.hp * (s.hpScale ?? 1)),
    });
    e.on('died', (info) => this.onEnemyDied(info));
    this.getParent().addChild(e);
  }

  /** for boss summons: a shape anywhere in the room */
  spawnAt(kind, pos) {
    const k = KINDS[kind];
    const e = enemyScene.instantiate({ position: [pos.x, 0.6, pos.z], ...k, kind });
    e.on('died', (info) => this.onEnemyDied(info));
    this.getParent().addChild(e);
  }

  spawnBoss(kind) {
    const k = KINDS[kind];
    // the boss comes through a gate and materialises just inside the room on that gate's axis,
    // big enough shapes and all: never wedged in a hallway wall
    const d = DOORS[this.wave % DOORS.length];
    const pos =
      Math.abs(d.x) > Math.abs(d.z)
        ? { x: Math.sign(d.x) * (ROOM.maxX - 3), z: 0 }
        : { x: 0, z: Math.sign(d.z) * (ROOM.maxZ - 3) };
    const e = enemyScene.instantiate({ position: [pos.x, 0.6, pos.z], ...k, kind });
    e.on('died', (info) => this.onEnemyDied(info));
    this.bossNode = e;
    this.getParent().addChild(e);
    this.ui.show('#bossbar', true);
    this.ui.set('#bossName', `💀 ${k.title}`);
    this.ui.style('#bossFill', 'width', '100%');
  }

  onEnemyDied(info) {
    this.kills++;
    this.lastKill = info.pos;
    if (info.boss) {
      this.bossNode = null;
      this.ui.show('#bossbar', false);
      if (this.wave >= WAVES) this.victory();
    }
  }

  waveCleared() {
    if (this.wave >= WAVES) return;
    this.state = 'between';
    this.banner('Wave cleared — claim your reward!');
    // the chest lands where the last shape fell, clamped into the room
    const p = this.lastKill ?? { x: 0, z: 0 };
    const x = Math.min(Math.max(p.x, ROOM.minX + 1.5), ROOM.maxX - 1.5);
    const z = Math.min(Math.max(p.z, ROOM.minZ + 1.5), ROOM.maxZ - 1.5);
    const c = chestScene.instantiate({ position: [x, 0, z] });
    c.on('opened', () => this.openMenu(this.wave % 5 === 0 && this.wave < WAVES));
    this.chestNode = c;
    this.getParent().addChild(c);
  }

  openMenu(great) {
    this.state = 'menu';
    this.menu = { great, picks: rollUpgrades(this.tree, this.counts, great), sel: 0 };
    this.ui.set(
      '#upgradeTitle',
      great ? `Wave ${this.wave} boss down — choose a greater reward:` : `Wave ${this.wave} cleared — choose an upgrade:`,
    );
    for (let i = 0; i < 3; i++) {
      const u = this.menu.picks[i];
      this.ui.set(`#card${i} .icon`, u.icon);
      this.ui.set(`#card${i} .name`, u.name);
      this.ui.set(`#card${i} .desc`, u.desc);
    }
    this.highlight();
    this.ui.show('#upgrade', true);
  }

  highlight() {
    for (let i = 0; i < 3; i++) {
      const sel = i === this.menu.sel;
      this.ui.style(`#card${i}`, 'border-color', sel ? '#ffd23e' : '#6a4fb8');
      this.ui.style(`#card${i}`, 'box-shadow', sel ? '0 0 18px #ffd23e88' : 'none');
    }
  }

  menuInput() {
    if (Input.isActionJustPressed('menuLeft')) {
      this.menu.sel = (this.menu.sel + 2) % 3;
      this.highlight();
    }
    if (Input.isActionJustPressed('menuRight')) {
      this.menu.sel = (this.menu.sel + 1) % 3;
      this.highlight();
    }
    let pick = -1;
    if (Input.isActionJustPressed('pick1')) pick = 0;
    if (Input.isActionJustPressed('pick2')) pick = 1;
    if (Input.isActionJustPressed('pick3')) pick = 2;
    if (pick < 0 && Input.isActionJustPressed('confirm')) pick = this.menu.sel;
    if (pick >= 0) this.applyPick(pick);
  }

  applyPick(i) {
    const u = this.menu.picks[i];
    u.apply(this.tree.getFirstNodeInGroup('player'));
    this.counts[u.id] = (this.counts[u.id] ?? 0) + 1;
    sfx(this.tree, 'pick');
    // the looted chest is done: clear it away so they do not stack up in the room
    if (this.chestNode) {
      this.chestNode.queueFree();
      this.chestNode = null;
    }
    // confetti over the wizard for the new power
    const p = this.tree.getFirstNodeInGroup('player');
    const fxn = fx(this.tree);
    if (p && fxn) {
      for (const [color, dx] of [['#ffd23e', -0.6], ['#ff9ad5', 0], ['#6fd8ff', 0.6]]) {
        fxn.burst(p.globalPosition.x + dx, 1, p.globalPosition.z, { color, count: 12, speed: 5, life: 0.8, grav: 7 });
      }
    }
    this.ui.show('#upgrade', false);
    this.state = 'between';
    this.after(1.4, () => this.beginWave(this.wave + 1));
  }

  gameOver(reason) {
    if (this.state === 'over' || this.state === 'won') return;
    this.state = 'over';
    this.ui.set('#gameoverReason', `${reason} You fell on wave ${this.wave} with ${this.kills} shapes beaten.`);
    this.ui.show('#gameover', true);
    sfx(this.tree, 'lose');
  }

  victory() {
    if (this.state === 'won') return;
    this.state = 'won';
    this.ui.set('#winStats', `All ${WAVES} waves held · ${this.kills} shapes beaten · the baby circles are safe.`);
    this.ui.show('#win', true);
    sfx(this.tree, 'win');
    this.after(4, () => this.tree.quit('won'));
  }

  banner(text) {
    this.ui.set('#banner', text);
    this.ui.show('#banner', true);
    this.after(2.0, () => this.ui.show('#banner', false));
  }

  toast(text) {
    this.ui.set('#toast', text);
    this.ui.show('#toast', true);
    this.after(1.6, () => this.ui.show('#toast', false));
  }
}