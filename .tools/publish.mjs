// Publishes the built game to the repo's gh-pages branch — what GitHub Pages serves.
// The build lands in exports/ (a folder `draum check` skips, so the bundled engine never
// trips the habits lint); this copies it into a throwaway repo and force-pushes it as
// gh-pages, keeping the game folder source-only. Run after every change that should reach
// friends:  node .tools/publish.mjs   (then `draum build` is run here first)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const game = path.resolve(import.meta.dirname, '..');
const tmp = path.join(os.tmpdir(), 'opencode', 'draum-publish');
const git = (args) => execFileSync('git', args, { cwd: tmp, stdio: 'inherit' });

execFileSync('draum build --out exports', { cwd: game, shell: true, stdio: 'inherit' });

fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(path.dirname(tmp), { recursive: true });
fs.cpSync(path.join(game, 'exports'), tmp, { recursive: true });

git(['init', '-b', 'gh-pages']);
git(['add', '-A']);
git(['commit', '-m', `build ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`]);
const remote = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: game, encoding: 'utf8' }).trim();
git(['remote', 'add', 'origin', remote]);
git(['push', '-f', 'origin', 'gh-pages']);

fs.rmSync(tmp, { recursive: true, force: true });
console.log('published exports/ to the gh-pages branch');
