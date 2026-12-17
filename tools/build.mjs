// Copy the playable game into dist/ for GitHub Pages.
import {readFileSync, writeFileSync, cpSync, mkdirSync, readdirSync, rmSync} from 'node:fs';

const skip = /(^|\/)(\.git|\.github|node_modules|dist|docs)(\/|$)|\.md$|\.test\.mjs$/;
rmSync('dist', {recursive: true, force: true});
mkdirSync('dist');
for (const entry of readdirSync('.')) {
  if (skip.test(entry)) continue;
  cpSync(entry, 'dist/' + entry, {recursive: true, filter: src => !skip.test(src)});
}

// Filename dimensions are CSS pixels. iOS uses portrait device dimensions
// even for a landscape startup image.
const links = readdirSync('dist/launch').sort().map(file => {
  const [, w, h, scale] = /^(\d+)x(\d+)@(\d+)\.png$/.exec(file);
  const orientation = +w < +h ? 'portrait' : 'landscape';
  const media = `(device-width: ${Math.min(w,h)}px) and (device-height: ${Math.max(w,h)}px) and (-webkit-device-pixel-ratio: ${scale}) and (orientation: ${orientation})`;
  return `<link rel="apple-touch-startup-image" href="./launch/${file}" media="${media}">`;
});
const html = readFileSync('dist/index.html', 'utf8');
writeFileSync('dist/index.html', html.replace('<title>', links.join('\n') + '\n<title>'));
