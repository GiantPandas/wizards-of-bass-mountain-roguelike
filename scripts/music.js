import { Node3D } from 'draum';
import { audioSettings } from './audio.js';

// Background music: the .ogg files in music/ play as a playlist, forever. Drop more tracks
// into music/ and add their names here (see music/README.md). Music starts when the run
// leaves the title screen — browsers only allow audio after the first click or key anyway.
const TRACKS = ['music/Ass City1.ogg', 'music/Ass City2.ogg'];

// One element for the whole page, shared across scene reloads: a reload (the studio does it
// on every file change) must reuse the playing track, never start a second one over it.
let el = null;
let track = 0;

export class Music extends Node3D {
  processMode = 'always';

  async ready() {
    // keep only the tracks that are actually on disk, so the playlist never skips onto a 404
    const tracks = [];
    for (const t of TRACKS) {
      try {
        const res = await fetch(t);
        if (res.ok) tracks.push(t);
      } catch {
        // no track yet: stay silent until some are dropped in
      }
    }
    if (!tracks.length) return;
    if (!el) {
      el = new Audio(tracks[0]);
      el.loop = false;
      el.addEventListener('ended', () => {
        track = (track + 1) % tracks.length;
        el.src = tracks[track];
        el.play().catch(() => {});
      });
    }
    this.audio = el;
  }

  process() {
    if (!this.audio) return;
    const playing = this.tree.find('Director')?.state !== 'title' && !this.tree.paused;
    // read the slider every tick, so pausing and dragging adjusts what is audible right now
    this.audio.volume = audioSettings.music;
    if (playing && this.audio.paused) this.audio.play().catch(() => {});
    else if (!playing && !this.audio.paused) this.audio.pause();
  }
}
