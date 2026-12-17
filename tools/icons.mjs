// Optional artwork export. Run from the repository root with ImageMagick.
import {execFileSync} from 'node:child_process';
import {readFileSync, mkdirSync} from 'node:fs';

const {theme_color} = JSON.parse(readFileSync('manifest.webmanifest','utf8'));
function render(file, size, width=size, height=size, input='docs/icon-master.png') {
  execFileSync('convert', ['-limit','thread','1',input,'-resize',String(size),
    '-gravity','center','-background',theme_color,'-extent',width+'x'+height,
    '-strip','-define','png:compression-level=4','PNG24:'+file+'.png']);
}
render('apple-touch-icon',180);
render('icon-192',192);
render('icon-512',512);
render('maskable-512',392,512,512);

mkdirSync('launch',{recursive:true});
const devices = [
  [320,568,2], [360,780,3], [375,667,2], [375,812,3], [390,844,3],
  [393,852,3], [402,874,2], [402,874,3], [414,736,3], [414,896,2],
  [414,896,3], [420,912,3], [428,926,3], [430,932,3], [440,956,3],
  [768,1024,2], [810,1080,2], [820,1180,2], [834,1194,2], [1024,1366,2]
];
for (const [w,h,dpr] of devices) {
  for (const [x,y] of [[w,h],[h,w]]) {
    render(`launch/${x}x${y}@${dpr}`,96*dpr,x*dpr,y*dpr,'icon-512.png');
  }
}
