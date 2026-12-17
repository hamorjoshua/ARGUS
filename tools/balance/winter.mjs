// A playable line comparison. Re-enter the same prefix to try a different booking.
import * as g from './game.mjs';
import {readFileSync} from 'node:fs';
import {dealAssembly,mandates} from './assembly.mjs';
const [mode,seed,...plan]=process.argv.slice(2);
if(!['single','double','challenge','mixed','assembly'].includes(mode)||!/^\d+$/.test(seed)||+seed>=g.catalogSize||plan.length>24)
  throw Error('Use npm run winter -- single|double|challenge|mixed|assembly SEED [orders...]');
const z=mode==='assembly'
  ? dealAssembly(+seed,JSON.parse(readFileSync(new URL('../../docs/balance/ARGUS-assembly.json',import.meta.url))))
  : {...g.winter(+seed,mode!=='mixed',mode==='double'),contest:mode==='challenge'};
let s=g.initial(z);
for(const [i,m] of plan.entries()){
  s=g.step(s,m,i+1,z,e=>{
    console.log('Period',i+1,'· U',m,'·',e.actor,e.action,
      e.twice?'then':'· possible follow-up',e.followUp,
      '· potential gain',e.threats.find(h=>h.first===e.action).gained||'none');
  });
}
const layout=s.n.map((row,i)=>'ABCDEFGHIJKL'[i]+' '+row.join('/'));
console.log('Membership in P/Q/R/S order');
for(let i=0;i<12;i+=4)console.log(layout.slice(i,i+4).join('    '));
console.log('Pledges U, V, W',s.bids,'· guilds',s.a.map(p=>'UVW–'[p]).join(''),
 '· caps',s.freeze,'· points',s.score);
if(z.assembly){
  const halls=g.guildHalls(s);
  console.log('Halls P/Q/R/S',halls.map(site=>site===null?'–':'ABCDEFGHIJKL'[site]).join('/'));
  for(const row of mandates(s))console.log(row.row,row.count+' U seats',row.status,row.locations.join(', '));
  if(!s.edges.length && !g.hallRows(halls).every(Boolean))console.log('A row has no hall. All straits are closed.');
}
if(plan.length<24)console.log('Orders',g.orders(s).join(' '));
else console.log(g.verdict(s));
