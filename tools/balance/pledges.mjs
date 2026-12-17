// Only test the layouts whose final automatic geography admits all three halls.
import {readFileSync,writeFileSync} from 'node:fs';
import * as g from './game.mjs';
import {search,replay} from './search.mjs';

const root=new URL('../../docs/balance/',import.meta.url);
const {routes}=JSON.parse(readFileSync(new URL('ARGUS-assembly.json',root)));
const old=JSON.parse(readFileSync(new URL('ARGUS-automatic.json',root))).rows;
const automatic=m=>!/[A-L]/.test(m);
const widths=[8,32,96,16,48,192];
const wins=[],unresolved=[];
let excluded=0;
for(let seed=0;seed<g.catalogSize;seed++){
  const board=g.assembly(seed);
  let state=g.initial(board);
  for(let turn=1;state.edges.length;turn++)state=g.step(state,'..',turn,board);
  if(!g.hallRows(g.guildHalls(state)).every(Boolean)){
    excluded++;
    continue;
  }
  let plan=[routes[seed].orders,old[seed].automatic].filter(Boolean)
    .map(line=>line.split(' ')).find(line=>line.every(automatic)&&replay(line,board).win);
  for(const width of widths){
    if(plan)break;
    plan=search(board,width,{allow:(_,move)=>automatic(move)}).examples[0]?.plan;
  }
  if(plan){
    if(!plan.every(automatic)||!replay(plan,board).win)throw Error('Invalid witness '+seed);
    wins.push({seed,orders:plan.join(' ')});
  }else unresolved.push(seed);
}
console.log({excluded,wins:wins.length,unresolved:unresolved.length});
writeFileSync(new URL('ARGUS-pledges.json',root),
  JSON.stringify({rules:g.assemblyVersion,widths,excluded,wins,unresolved},null,2)+'\n');
