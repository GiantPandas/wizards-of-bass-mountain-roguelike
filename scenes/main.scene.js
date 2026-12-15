import { node, Node3D, WorldEnvironment, DirectionalLight3D, Camera3D, CollisionShape3D } from 'draum';
import arena from './arena.scene.js';
import { Wizard } from '../scripts/wizard.js';
import { Home } from '../scripts/home.js';
import { WaveDirector } from '../scripts/wave_director.js';
import { PauseMenu } from '../scripts/pause_menu.js';
import { Particles } from '../scripts/particles.js';
import { Music } from '../scripts/music.js';
import { AudioSettings } from '../scripts/audio_settings.js';

// The whole match in one room: the arena, the wizard, the home with the baby circles,
// the wave director, sparkle FX, background music and a camera looking straight down on it all.
export default node(Node3D, { name: 'Main' }, [
  node(WorldEnvironment, {
    background: ['#160b26', '#0a0512'],
    ambientColor: '#9a7fe8',
    ambientEnergy: 1.35,
    exposure: 1.25,
    fog: { color: '#160b26', near: 34, far: 70 },
  }),
  node(DirectionalLight3D, { color: '#d8c8ff', energy: 1.9, direction: [-0.35, -1, -0.25], shadowRange: 34 }),

  arena,

  node(Wizard, { name: 'Player', position: [0, 0.6, 5], groups: ['player'], layer: 4 }, [
    node(CollisionShape3D, { shape: 'capsule', radius: 0.42, height: 1.1 }),
  ]),
  node(Home, { name: 'Home' }),
  node(WaveDirector, { name: 'Director' }),
  node(PauseMenu, { name: 'PauseMenu' }),
  node(Particles, { name: 'FX' }),
  node(Music, { name: 'Music' }),
  node(AudioSettings, { name: 'AudioSettings' }),

  // straight down on the room: screen up is -Z, which is how the wizard's movement reads.
  // high and wide enough that all four gates and their portals stay in frame
  node(Camera3D, { name: 'Camera', position: [0, 28, 0], rotation: [-Math.PI / 2, 0, 0], fov: 54 }),
]);