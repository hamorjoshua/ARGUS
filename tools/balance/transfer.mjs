import * as g from './game.mjs';
import {search,replay} from './search.mjs';

const size={ATLAS:1296,ARGUS:192,THEMIS:72,MIDAS:1792,DAEDALUS:5005}[g.game];
const examples=search(g.scenario(0),48).examples;
const plans=[...g.references,...examples.map(x=>x.plan)];
const catalog=new Set();
const stats=plans.map(plan=>({plan,wins:0,illegal:0,losses:0}));
for (let seed=0;seed<size;seed++) {
  const z=g.scenario(seed);
  catalog.add(JSON.stringify(z));
  for (const row of stats) {
    const result=replay(row.plan,z);
    if (result.win) row.wins++;
    else if (result.illegal) row.illegal++;
    else row.losses++;
  }
}
if (catalog.size!==size) throw Error('Repeated scenario');
console.log(JSON.stringify({game:g.game,size,references:g.references.length,stats},null,2));
