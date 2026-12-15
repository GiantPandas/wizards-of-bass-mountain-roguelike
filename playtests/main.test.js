import { test } from 'draum/test';

test('the start screen hands over to wave 1', async (t) => {
  t.expect(t.find('Director').state).toBe('title');
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  t.expect(t.find('Director').wave).toBe(1);
});

test('the wizard walks and the room reads the right way up', async (t) => {
  t.press('start'); // leave the title screen
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const p = t.find('Player');
  const z0 = p.position.z;
  t.hold('forward');
  await t.wait(1);
  t.release('forward');
  t.expect(p.position.z).toBeLessThan(z0 - 2); // forward is screen up, which is -Z
  t.hold('right');
  await t.wait(1);
  t.expect(p.position.x).toBeGreaterThan(2);
});

test('a cleared wave drops a chest, and the chest opens the upgrade menu', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  // shoot everything that spawns until the wave is clear and the chest lands
  await t.until(() => {
    for (const e of t.tree.getNodesInGroup('enemy')) e.takeHit(999, { x: 0, z: 1 });
    return t.tree.find('Chest') !== null;
  }, { within: 30 });
  const chest = t.find('Chest');
  // walk onto the chest: touching it opens the menu
  t.find('Player').position.set(chest.position.x, 0.6, chest.position.z);
  await t.until(() => t.find('Director').state === 'menu', { within: 3 });
  t.press('pick1');
  await t.until(() => t.find('Director').state !== 'menu', { within: 3 });
  await t.until(() => t.find('Director').wave === 2, { within: 4 });
});

test('the mouse aims the wizard', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  t.pointer(1100, 360); // right of centre on screen, which is +X in the room
  await t.wait(0.2);
  const a = t.find('Player').aim;
  t.expect(a.x).toBeGreaterThan(0.5);
  t.expect(a.z).toBeLessThan(-0.2);
});

test('the upgrade menu can be driven with arrows and Enter', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.openMenu(false);
  t.expect(d.state).toBe('menu');
  t.press('menuRight');
  await t.wait(0.2); // let the press release before tapping again, like a real key tap
  t.press('menuRight');
  await t.wait(0.2);
  t.expect(d.menu.sel).toBe(2);
  t.press('confirm');
  await t.until(() => d.state !== 'menu', { within: 3 });
});

test('the mini boss wave shows its health bar and fights back', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.beginWave(5); // jump straight to the mini boss wave
  await t.wait(2);
  const b = d.bossNode;
  t.expect(b).toBeTruthy();
  t.expect(b.title).toBe('The Subwoofer');
  b.takeHit(10, { x: 0, z: 1 });
  t.expect(b.hp).toBe(b.maxHp - 10);
  await t.wait(4); // let it run its attack cycle without errors
  t.expect(t.tree.ended).toBeNull();
});

test('beating the Grand Deca wins the match', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.beginWave(20);
  await t.wait(1);
  d.bossNode.takeHit(9999, { x: 0, z: 1 });
  await t.until(() => d.state === 'won', { within: 3 });
  t.expect(t.tree.ui.$('#win').style.display).not.toBe('none');
});

test('a shape that reaches a baby carries it out of the room', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  await t.until(() => t.tree.getNodesInGroup('enemy').length > 0, { within: 6 });
  const e = t.tree.getNodesInGroup('enemy')[0];
  // put it right next to the pedestal so it grabs a baby at once
  e.position.set(1.1, 0.6, -1.1);
  await t.until(() => t.find('Home').lostCount === 1, { within: 15 });
  t.log('a baby was stolen and carried out');
});

test('shards burst into shrapnel when they die', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.spawnAt('shard', { x: 4, z: 4 });
  await t.wait(0.3);
  const e = t.tree.getNodesInGroup('enemy').find((n) => n.kind === 'shard');
  t.expect(e).toBeTruthy();
  e.takeHit(999, { x: 0, z: 1 });
  const pellets = t.tree.getNodesInGroup('bullet').filter((b) => b.hostile);
  t.expect(pellets.length).toBeGreaterThanOrEqual(6);
});

test('a cinder leaves a fire field that burns the wizard standing in it', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.spawnAt('cinder', { x: 6, z: -4 });
  await t.wait(0.3);
  const e = t.tree.getNodesInGroup('enemy').find((n) => n.kind === 'cinder');
  e.takeHit(999, { x: 0, z: 1 });
  await t.until(() => t.tree.getNodesInGroup('field').length > 0, { within: 3 });
  const p = t.find('Player');
  const f = t.tree.getNodesInGroup('field')[0];
  p.position.set(f.position.x, 0.6, f.position.z); // stand in the fire
  const hp = p.hp;
  await t.until(() => p.hp < hp, { within: 3 });
  t.log(`the field burned the wizard for ${hp - p.hp}`);
});

test('poison from a slime slows the wizard', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.spawnAt('slime', { x: -6, z: 4 });
  await t.wait(0.3);
  const e = t.tree.getNodesInGroup('enemy').find((n) => n.kind === 'slime');
  e.takeHit(999, { x: 0, z: 1 });
  await t.until(() => t.tree.getNodesInGroup('field').length > 0, { within: 3 });
  const p = t.find('Player');
  const f = t.tree.getNodesInGroup('field')[0];
  p.position.set(f.position.x, 0.6, f.position.z);
  await t.until(() => p.slowT > 0, { within: 3 });
});
test('a carried baby is not counted lost until it escapes', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const h = t.find('Home');
  h.grab(1); // in an enemy's hands, still on screen: not lost
  t.expect(h.lostCount).toBe(0);
  t.expect(h.carriedCount).toBe(1);
  h.release(1); // or a slain thief drops it back
  t.expect(h.babies[1].state).toBe('free');
});

test('slain shapes drop a heart that heals the wizard', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.spawnAt('spark', { x: 4, z: 4 });
  await t.wait(0.2);
  const e = t.tree.getNodesInGroup('enemy').find((n) => n.kind === 'spark');
  e.drop = 1; // make this one drop for sure
  e.takeHit(999, { x: 0, z: 1 });
  await t.until(() => t.tree.find('Heart'), { within: 3 });
  const p = t.find('Player');
  p.hp = Math.max(1, p.maxHp - 2); // wounded, so the heart is not wasted
  p.invuln = 5;                    // and no shape body-checks the heal away mid-test
  d.queue.length = 0;              // no fresh spawns wandering into the picture
  const heart = t.tree.find('Heart');
  p.position.set(heart.position.x, 0.6, heart.position.z);
  await t.until(() => p.hp > p.maxHp - 2, { within: 3 });
  t.log(`the heart healed the wizard back up`);
});

test('a ghost in the tunnel brings a lost baby home', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const h = t.find('Home');
  h.grab(0);
  h.markEscaped(0, { x: 5, z: 0 }); // out the gate: its ghost waits there now
  t.expect(h.lostCount).toBe(1);
  await t.until(() => t.tree.find('Ghost'), { within: 3 });
  const p = t.find('Player');
  p.position.set(5, 0.6, 0); // go fetch it before it fades
  await t.until(() => h.lostCount === 0, { within: 3 });
  t.expect(h.babies[0].state).toBe('free');
  t.log('the ghost carried the baby back to the pedestal');
});

test('all babies escaped and their ghosts faded ends the run', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const h = t.find('Home');
  for (let i = 0; i < h.babyCount; i++) {
    h.grab(i);
    h.markEscaped(i, { x: 6 + i, z: 0 });
  }
  t.expect(h.lostCount).toBe(3);
  // the run does NOT end while ghosts still wait: they are a window to fetch them back…
  await t.wait(1);
  t.expect(t.find('Director').state).toBe('wave');
  // …but once all three fade untouched, the shapes have every circle for good
  await t.until(() => t.find('Director').state === 'over', { within: 12 });
});

test('the boss walks in through a gate like everyone else', async (t) => {
  t.press('start');
  await t.until(() => t.find('Director').state === 'wave', { within: 3 });
  const d = t.find('Director');
  d.spawnBoss('deca'); // the widest shape there is, radius 2.4, through a 4 m wide tunnel
  const b = d.bossNode;
  t.expect(b).toBeTruthy();
  const startDist = Math.hypot(b.position.x, b.position.z);
  // it must make real progress from the door mouth into the room, not wedge in the hall
  await t.until(() => Math.hypot(b.position.x, b.position.z) < 8, { within: 15 });
  t.expect(Math.hypot(b.position.x, b.position.z)).toBeLessThan(startDist);
  t.log(`the Grand Deca walked ${startDist.toFixed(1)} m in from the gate and is closing`);
});
