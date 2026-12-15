import { WEAPONS } from './wizard.js';

// What chests offer. Normal rewards come from every wave; great ones from mini bosses.
// Weapon mods stack: every pick adds its trait forever, nothing replaces anything else.
const NORMAL = [
  { id: 'w-spread', name: WEAPONS.spread.name, icon: WEAPONS.spread.icon, desc: 'Two more shots in every volley! Stacks.', max: 3, apply: (w) => { w.spreadStacks += 1; w.tint(WEAPONS.spread.color); } },
  { id: 'w-ricochet', name: WEAPONS.ricochet.name, icon: WEAPONS.ricochet.icon, desc: 'Your shots bounce off walls two more times! Stacks.', max: 4, apply: (w) => { w.bounceStacks += 1; w.tint(WEAPONS.ricochet.color); } },
  { id: 'w-boomstick', name: WEAPONS.boomstick.name, icon: WEAPONS.boomstick.icon, desc: 'A heavy sub-bass pulse joins every volley! Stacks.', max: 3, apply: (w) => { w.boomStacks += 1; w.tint(WEAPONS.boomstick.color); } },
  { id: 'rate', name: 'Fire Rate', icon: '⚡', desc: '+20% fire rate!', max: 5, apply: (w) => { w.fireRate *= 1.2; } },
  { id: 'damage', name: 'Power', icon: '✚', desc: '+1 damage on every shot.', max: 4, apply: (w) => { w.damage += 1; } },
  { id: 'speed', name: 'Swift Boots', icon: '»', desc: '+10% move speed.', max: 4, apply: (w) => { w.speed *= 1.1; } },
  { id: 'health', name: 'Max Health', icon: '♥', desc: '+1 max health, and heal up.', max: 5, apply: (w) => { w.maxHp += 1; w.hp = Math.min(w.maxHp, w.hp + 1); } },
  { id: 'dash', name: 'Dash Charge', icon: '⇢', desc: '+1 dash charge.', max: 3, apply: (w) => { w.dashMax += 1; w.dashCharges += 1; } },
  { id: 'pierce', name: 'Pierce', icon: '➶', desc: 'Shots punch through one more shape.', max: 2, apply: (w) => { w.pierce += 1; } },
  { id: 'shield', name: 'Shield', icon: '◍', desc: 'Block a hit; recharges each wave.', max: 2, apply: (w) => { w.shieldCharges += 1; } },
  // the element and shape mods: every pick stacks onto the volley, never replaces it
  { id: 'w-frost', name: 'Chill Rounds', icon: '❄', desc: 'Your shots chill shapes to half speed! At 3 stacks — EVOLVE into Shatter: chilled shapes burst into ice.', max: 3, apply: (w) => { w.frostStacks += 1; w.tint('#9fe8ff'); } },
  { id: 'w-ember', name: 'Ember Rounds', icon: '♨', desc: 'Your shots set shapes alight! At 3 stacks — EVOLVE into Inferno: burning shapes explode.', max: 3, apply: (w) => { w.emberStacks += 1; w.tint('#ff8a4f'); } },
  { id: 'w-seeker', name: 'Seeker Rounds', icon: '➳', desc: 'Shots bend toward the nearest shape in flight! Stacks turn harder and fly farther.', max: 2, apply: (w) => { w.seekerStacks += 1; w.tint('#c9b8ff'); } },
  { id: 'w-splitter', name: 'Split Shot', icon: '⁂', desc: 'Shots crack open into two children when they bite! Stacks.', max: 2, apply: (w) => { w.splitterStacks += 1; w.tint('#ffd23e'); } },
  { id: 'w-chain', name: 'Chain Lightning', icon: '↯', desc: 'Hits arc lightning onto more shapes nearby! Stacks.', max: 3, apply: (w) => { w.chainStacks += 1; w.tint('#bfe8ff'); } },
  { id: 'w-range', name: 'Longshots', icon: '➤', desc: 'Shots fly 30% farther before they fade — reach down the halls! Stacks.', max: 3, apply: (w) => { w.rangeStacks += 1; w.tint('#e8e2f7'); } },
  { id: 'w-rocket', name: 'Rocket Salvo', icon: '☄', desc: 'A smoke-trailing rocket joins every volley and blasts a crater where it lands! Stacks.', max: 2, apply: (w) => { w.rocketStacks += 1; w.tint('#ffb35c'); } },
  { id: 'w-beam', name: 'Prism Beam', icon: '⌁', desc: 'An instant beam of light cuts every shape on the line! Stacks thicken and sharpen it.', max: 2, apply: (w) => { w.beamStacks += 1; w.tint('#8fd8ff'); } },
  { id: 'w-bass', name: 'Sub Drop', icon: '◎', desc: 'A bass shockwave rolls out from your boots every couple of seconds! Stacks widen and quicken it.', max: 3, apply: (w) => { w.bassStacks += 1; w.tint('#c03cff'); } },
  { id: 'w-orbital', name: 'Guardian Orb', icon: '◑', desc: 'An orb circles you and bites shapes! Stacks.', max: 3, apply: (w) => { w.orbitals += 1; w.tint('#c9b8ff'); } },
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
  const pool = (great ? GREAT : NORMAL).filter((u) => !u.max || (counts[u.id] ?? 0) < u.max);
  const wrapped = pool.map((u) => ({
    ...u,
    apply: (w) => {
      u.apply(w);
      w.syncHud();
    },
  }));
  return tree.random.shuffle(wrapped).slice(0, 3);
}