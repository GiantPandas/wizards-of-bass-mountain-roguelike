import { WEAPONS } from './wizard.js';

// What chests offer. Normal rewards come from every wave; great ones from mini bosses.
const NORMAL = [
  { id: 'w-spread', name: WEAPONS.spread.name, icon: WEAPONS.spread.icon, desc: 'Fire three shots at once!', weapon: 'spread' },
  { id: 'w-ricochet', name: WEAPONS.ricochet.name, icon: WEAPONS.ricochet.icon, desc: 'Your shots bounce off walls!', weapon: 'ricochet' },
  { id: 'w-boomstick', name: WEAPONS.boomstick.name, icon: WEAPONS.boomstick.icon, desc: 'A close-range blast that shreds.', weapon: 'boomstick' },
  { id: 'rate', name: 'Fire Rate', icon: '⚡', desc: '+20% fire rate!', max: 5, apply: (w) => { w.fireRate *= 1.2; } },
  { id: 'damage', name: 'Power', icon: '✚', desc: '+1 damage on every shot.', max: 4, apply: (w) => { w.damage += 1; } },
  { id: 'speed', name: 'Swift Boots', icon: '»', desc: '+10% move speed.', max: 4, apply: (w) => { w.speed *= 1.1; } },
  { id: 'health', name: 'Max Health', icon: '♥', desc: '+1 max health, and heal up.', max: 5, apply: (w) => { w.maxHp += 1; w.hp = Math.min(w.maxHp, w.hp + 1); } },
  { id: 'dash', name: 'Dash Charge', icon: '⇢', desc: '+1 dash charge.', max: 3, apply: (w) => { w.dashMax += 1; w.dashCharges += 1; } },
  { id: 'pierce', name: 'Pierce', icon: '➶', desc: 'Shots punch through one more shape.', max: 2, apply: (w) => { w.pierce += 1; } },
  { id: 'shield', name: 'Shield', icon: '◍', desc: 'Block a hit; recharges each wave.', max: 2, apply: (w) => { w.shieldCharges += 1; } },
];

const GREAT = [
  { id: 'rate2', name: 'Overclocked', icon: '⚡', desc: '+30% fire rate!', max: 5, apply: (w) => { w.fireRate *= 1.3; } },
  { id: 'health2', name: 'Deep Reserves', icon: '♥', desc: '+1 max health and a full heal.', max: 5, apply: (w) => { w.maxHp += 1; w.hp = w.maxHp; } },
  { id: 'dash2', name: 'Flash Step', icon: '⇢', desc: '+1 dash charge and +10% speed.', max: 3, apply: (w) => { w.dashMax += 1; w.dashCharges += 1; w.speed *= 1.1; } },
  { id: 'damage2', name: 'Heavy Bass', icon: '✚', desc: '+2 damage on every shot.', max: 4, apply: (w) => { w.damage += 2; } },
  { id: 'pierce2', name: 'Impaler', icon: '➶', desc: 'Shots punch through two more shapes.', max: 2, apply: (w) => { w.pierce += 2; } },
  { id: 'shield2', name: 'Ward', icon: '◍', desc: '+1 shield charge.', max: 2, apply: (w) => { w.shieldCharges += 1; } },
];

/** Three distinct offers the wizard has not maxed out yet. */
export function rollUpgrades(tree, counts, great) {
  const pool = (great ? GREAT : NORMAL).filter((u) => {
    if (u.weapon && counts[u.id]) return false; // already carries that weapon
    if (u.max && (counts[u.id] ?? 0) >= u.max) return false;
    return true;
  });
  const wrapped = pool.map((u) => ({
    ...u,
    apply: (w) => {
      if (u.apply) u.apply(w);
      if (u.weapon) w.setWeapon(u.weapon);
      w.syncHud();
    },
  }));
  return tree.random.shuffle(wrapped).slice(0, 3);
}