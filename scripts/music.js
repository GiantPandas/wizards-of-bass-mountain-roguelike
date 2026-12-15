import { Node3D } from 'draum';
import { audioSettings } from './audio.js';

// Background music: the .ogg files in music/ play as a playlist, forever. Drop more tracks
// into music/ and add their names here (see music/README.md). Music starts when the run
// leaves the title screen — browsers only allow audio after the first click or key anyway.
const TRACKS = ['music/Ass City1.ogg', 'music/Ass City2.ogg'];

export class Music extends Node3D {
  processMode = 'always';
  tracks = [];
  track = 0;
  audio = null;

  async ready() {
    // keep only the tracks that are actually on disk, so the playlist never skips onto a 404
    for (const t of TRACKS) {
      try {
        const res = await fetch(t);
        if (res.ok) this.tracks.push(t);
      } catch {
        // no track yet: stay silent until some are dropped in
      }
    }
    if (!this.tracks.length) return;
    this.audio = new Audio(this.tracks[0]);
    this.audio.loop = false;
    this.audio.addEventListener('ended', () => {
      this.track = (this.track + 1) % this.tracks.length;
      this.audio.src = this.tracks[this.track];
      this.audio.play().catch(() => {});
    });
  }

  process() {
    if (!this.audio) return;
    const playing = this.tree.find('Director')?.state !== 'title' && !this.tree.paused;
    this.audio.volume = audioSettings.music;
    if (playing && this.audio.paused) this.audio.play().catch(() => {});
    else if (!playing && !this.audio.paused) this.audio.pause();
  }
}
