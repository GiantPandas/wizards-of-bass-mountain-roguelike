// Shared audio knobs: the title and pause volume sliders write here, and every effect
// goes through sfx() so one setting scales the whole game.
export const audioSettings = { sfx: 0.85, music: 0.7 };

/** Plays a named sound at the SFX volume the person set, keeping any per-call volume. */
export function sfx(tree, name, opts = {}) {
  tree.playSound(name, { ...opts, volume: (opts.volume ?? 1) * audioSettings.sfx });
}