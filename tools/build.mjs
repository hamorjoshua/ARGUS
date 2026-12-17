// Copy the playable game into dist/ for GitHub Pages.
import {cpSync, mkdirSync, readdirSync, rmSync} from 'node:fs';

const skip = /(^|\/)(\.git|\.github|node_modules|dist|docs)(\/|$)|\.md$|\.test\.mjs$/;
rmSync('dist', {recursive: true, force: true});
mkdirSync('dist');
for (const entry of readdirSync('.')) {
  if (skip.test(entry)) continue;
  cpSync(entry, 'dist/' + entry, {recursive: true, filter: src => !skip.test(src)});
}
