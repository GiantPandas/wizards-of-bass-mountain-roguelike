// The Wizards of Bass Mountain — a top-down wave defence.
// Shapes pour in from two hallways to steal the baby circles; hold them off for 20 waves.
export const game = {
  format: 1,
  name: 'The Wizards of Bass Mountain',
  main: 'scenes/main.scene.js',
  seed: 7,
  view: [1280, 720],
};

// Actions scripts read with Input. Keyboard + mouse and gamepad are both bound here.
export const input = {
  // move: WASD / arrows / left stick
  left: ['KeyA', 'ArrowLeft', 'pad:lx-'],
  right: ['KeyD', 'ArrowRight', 'pad:lx+'],
  forward: ['KeyW', 'ArrowUp', 'pad:ly-'],
  back: ['KeyS', 'ArrowDown', 'pad:ly+'],
  // aim with the right stick: pushing it aims and auto-fires (the mouse aims by position)
  aimLeft: ['pad:rx-'],
  aimRight: ['pad:rx+'],
  aimUp: ['pad:ry-'],
  aimDown: ['pad:ry+'],
  // hold to shoot; Shift or RB dashes
  fire: ['mouse:left', 'Space', 'pad:a'],
  dash: ['ShiftLeft', 'ShiftRight', 'pad:rb'],
  // upgrade menu: number keys pick a card, arrows/d-pad move the highlight, Enter/A confirms
  pick1: ['Digit1'],
  pick2: ['Digit2'],
  pick3: ['Digit3'],
  menuLeft: ['ArrowLeft', 'pad:left'],
  menuRight: ['ArrowRight', 'pad:right'],
  confirm: ['Enter', 'pad:a'],
  pause: ['Escape', 'pad:start'],
  retry: ['KeyR', 'Enter', 'pad:a'],
  start: ['mouse:left', 'Space', 'Enter', 'pad:a'],
};

// ZzFX parameter lists (https://killedbyapixel.github.io/ZzFX/)
export const sounds = {
  shoot: [1.1, , 780, 0.01, 0.04, 0.07, , 1.7, , , 980, 0.03],
  hit: [1.2, , 240, 0.02, 0.04, 0.07, 3, 1.1, , , , 0.05],
  die: [1.7, , 320, 0.03, 0.1, 0.16, 4, 0.7, , , , 0.07],
  explode: [1.4, , 130, 0.02, 0.18, 0.24, 5, 0.5, , , , 0.14],
  hurt: [0.9, , 150, 0.02, 0.14, 0.18, -1.5, 0.8, , , , 0.09],
  dash: [1.0, , 480, , 0.02, 0.09, , 2.4, , , 1500, 0.04],
  chest: [1.4, , 523, , 0.02, 0.1, 1, 1.5, , , 784, 0.06],
  pick: [1.4, , 1046, , 0.03, 0.16, 1, 1.4, , , 1568, 0.05],
  wave: [2.0, , 392, , 0.02, 0.18, 1, 1.35, , , 587, 0.07],
  boss: [0.55, , 82, 0.06, 0.4, 0.5, -2, 0.6, , , , 0.18],
  steal: [1.3, , 440, 0.02, 0.16, 0.22, -3, 0.9, , , , 0.1],
  win: [2.0, , 523, , 0.02, 0.22, 1, 1.9, , , 1046, 0.09],
  lose: [1.6, , 220, 0.03, 0.28, 0.34, -2, 0.8, , , , 0.12],
};