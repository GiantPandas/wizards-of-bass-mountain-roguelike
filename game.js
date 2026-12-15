// The Wizards of Bass Mountain — a top-down wave defence.
// Shapes pour in from four gates to steal the baby circles; hold them off for 20 waves.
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
  // start is keys and the pad only: a raw mouse click must not start the game while the
  // person is dragging the volume sliders (the Start button presses this action itself)
  start: ['Space', 'Enter', 'pad:a'],
};

// ZzFX parameter lists (https://killedbyapixel.github.io/ZzFX/), tuned groovy for this game:
// warm sine and triangle bases, soft curves, gentle slides, dubby echo delays, no harsh
// noise or bit-crunch. Order: vol, rand, freq, attack, sustain, release, shape, curve,
// slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush,
// delay, sustainVolume, decay, tremolo, filter.
export const sounds = {
  // soft pluck falling down, with a little air and one echo slap
  shoot: [0.7, 0.03, 620, 0.004, 0.05, 0.11, 0, 1, -0.5, , , , , 0.08, , , 0.09],
  // warm thock
  hit: [0.65, 0.05, 300, 0.004, 0.035, 0.07, 1, 1, -0.25],
  // bubbly pop stepping up an octave, echoed
  die: [0.85, 0.06, 392, 0.006, 0.07, 0.14, 0, 1, 0.3, , 392, 0.035, , , , , 0.08],
  // sub-bass drop with a breath of noise: a boom, not static
  explode: [0.95, 0.05, 180, 0.006, 0.14, 0.28, 0, 1, -0.4, , , , , 0.18, , 0.1, 0.11],
  // gentle descending oof
  hurt: [0.65, 0.05, 240, 0.005, 0.09, 0.16, 1, 1, -0.55],
  // airy rising swoosh
  dash: [0.55, 0.08, 330, 0.012, 0.06, 0.13, 0, 1, 0.8, , , , , 0.3],
  // dreamy chime climbing a fifth, echoed
  chest: [0.85, 0.02, 523, 0.006, 0.1, 0.2, 1, 1, , , 262, 0.07, , , , , 0.09],
  // satisfying two-note confirmation
  pick: [0.85, 0.02, 659, 0.005, 0.11, 0.22, 0, 1, , , 330, 0.06],
  // rising fanfare swell
  wave: [0.9, 0.02, 392, 0.03, 0.14, 0.28, 1, 1, 0.2, , 262, 0.09],
  // wub-wub sub bass: the mountain clearing its throat (repeatTime + tremolo)
  boss: [0.85, 0.02, 82, 0.04, 0.3, 0.45, 1, 1, , , , , 0.13, , , , , , , 0.45],
  // mischievous slide whistle going "aww"
  steal: [0.75, 0.04, 660, 0.012, 0.12, 0.22, 0, 1, -0.7],
  // big rising octave with an echo tail
  win: [0.95, 0.02, 523, 0.01, 0.18, 0.32, 1, 1, , , 523, 0.14, , , , , 0.16],
  // gentle falling pair
  lose: [0.8, 0.03, 392, 0.012, 0.2, 0.36, 1, 1, , , -196, 0.16],
  // warm heart-lift: two soft notes rising, echoed
  heart: [0.85, 0.02, 523, 0.006, 0.09, 0.2, 1, 1, , , 784, 0.07],
  // airy ghost chime, high and floaty with a long echo tail
  chime: [0.9, 0.015, 1046, 0.004, 0.12, 0.3, 1, 1.5, , , 1568, 0.1, , , , , 0.12],
  // bright electric snap for chain lightning
  zap: [0.7, 0.001, 1500, 0.002, 0.04, 0.07, 0, 2.5, -0.6, , , , , , 0.05],
  // rocket launch: a soft muffled thump with a breath of noise
  launch: [0.7, 0.01, 200, 0.008, 0.07, 0.14, 1, 1.1, 0.35, , , , , , 0.12],
  // sub drop: a short deep bass dive you feel more than hear
  boom: [0.9, 0.008, 96, 0.02, 0.16, 0.3, 0, 1, -0.5, , , , , , 0.14],
  // glassy crackle for shatter evolutions
  shatter: [0.55, 0.002, 1800, 0.004, 0.06, 0.12, 0, 3, -0.8, , , , , , 0.06],
};