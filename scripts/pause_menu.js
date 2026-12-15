import { Node3D, Input } from 'draum';

/** Esc or Start pauses and resumes; this menu keeps running while everything else is paused. */
export class PauseMenu extends Node3D {
  processMode = 'always';

  process() {
    if (Input.isActionJustPressed('pause')) {
      this.tree.paused = !this.tree.paused;
      this.tree.ui.show('#paused', this.tree.paused);
    }
  }
}