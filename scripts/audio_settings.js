import { Node3D } from 'draum';
import { audioSettings } from './audio.js';

// The volume sliders on the title and pause screens: four inputs, two settings.
// Moving either pair updates audioSettings and mirrors the value onto its twin.
const PAIRS = [
  ['#sfxVolTitle', '#sfxVolPause', 'sfx'],
  ['#musicVolTitle', '#musicVolPause', 'music'],
];

export class AudioSettings extends Node3D {
  processMode = 'always';

  ready() {
    for (const [titleSel, pauseSel, key] of PAIRS) {
      const title = this.tree.ui.$(titleSel);
      const pause = this.tree.ui.$(pauseSel);
      if (!title || !pause) continue;
      title.value = String(Math.round(audioSettings[key] * 100));
      pause.value = title.value;
      for (const el of [title, pause]) {
        el.addEventListener('input', () => {
          audioSettings[key] = el.valueAsNumber / 100;
          const mirrored = String(Math.round(audioSettings[key] * 100));
          if (el !== title) title.value = mirrored;
          if (el !== pause) pause.value = mirrored;
        });
      }
    }
  }
}