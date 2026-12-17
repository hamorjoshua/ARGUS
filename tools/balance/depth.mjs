import * as g from './game.mjs';
import {search,replay} from './search.mjs';
import {writeFileSync} from 'node:fs';
const rows=[];
for(const mode of ['automatic','mixed','booked','bookedDouble','bookedChallenge']){
  const wins=[];
  for(let seed=0;seed<16;seed++){
    const z={...g.winter(seed,mode.startsWith('booked'),mode==='bookedDouble'),contest:mode==='bookedChallenge'};
    const r=search(z,48,{allow:mode==='automatic'?(s,m)=>!(/^[A-L]/.test(m)):undefined});
    const best=r.examples[0]?.plan;
    if(!best)continue;
    if(!replay(best,z).win)throw Error('Replay mismatch');
    wins.push({seed,orders:best.join(' '),points:r.examples[0].score.score[0]});
  }
  rows.push({mode,wins});
  console.log(mode,wins.length);
}
writeFileSync(new URL('../../docs/balance/ARGUS-depth.json',import.meta.url),JSON.stringify({width:48,seeds:16,rows})+'\n');
