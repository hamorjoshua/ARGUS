// Make a small playtest shelf. Never publish a candidate on search rank alone.
import {writeFileSync} from 'node:fs';
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
import {certify} from './deal.mjs';
const size=12;
const quiet=g.game==='ARGUS'?await import('./quiet.mjs'):null;
const checks=[];
const boards=[], proofs=[],skipped=[];
const family=m=>m.split(':')[0];
function proof(plan,z) {
  const score=replay(plan,z);
  if(!score.win) throw Error('Unverified candidate');
  let s=g.initial(z);
  for(let i=0;i<g.checkpoint;i++)s=g.step(s,plan[i],i+1,z);
  const checkpoint=g.key(s,g.checkpoint);
  // Keep cases that actually reward intervention after the last strait closes.
  if(g.game==='ARGUS' && replay(plan.map((m,i)=>i<17?m:'..'),z).win)return null;
  return {plan,score,checkpoint,distinction:replay(plan,z,undefined,g.initial(z),0,'distinction').win};
}
for(let seed=0;seed<48 && boards.length<size;seed++){
  const z=g.scenario(seed),choices=[];
  if(quiet){
    const firstVerified=quiet.shortcut(seed,z);
    checks.push({seed,firstVerified});
    if(firstVerified){skipped.push(seed);continue;}
  }
  function add(r) {
    for(const {plan} of r.examples) {
      const x=proof(plan,z);
      if(x && !choices.some(c=>family(c.plan[0])===family(plan[0])||c.checkpoint===x.checkpoint))
        choices.push(x);
      if(choices.length===2) break;
    }
  }
  add(search(z,24));
  if(choices.length<2){
    const moves=[...new Set(g.orders(g.initial(z),1,z).map(family))];
    for(const m of moves){
      if(choices.some(c=>family(c.plan[0])===m)) continue;
      add(search(z,12,{opening:m}));
      if(choices.length===2)break;
    }
  }
  if(choices.length<2){skipped.push(seed);continue;}
  for(const x of choices)certify(seed,x.plan);
  boards.push({seed,scenario:z,distinctionVerified:choices.some(x=>x.distinction)});
  proofs.push({seed,routes:choices.map(({plan,score})=>({plan:plan.join(' '),score}))});
}
if(boards.length!==size) throw Error('Too few verified scenarios');
const version={game:g.game,rules:g.rulesVersion,targets:g.targets};
const write=(file,body)=>writeFileSync(file,JSON.stringify(body,null,2)+'\n');
write('scenarios.json',{...version,boards});
write('docs/balance/'+g.game+'-routes.json',{...version,skipped,proofs});
if(quiet)write('docs/balance/ARGUS-quiet.json',{
  solved:checks.filter(x=>x.firstVerified).length,rows:checks
});
console.log(g.game+' verified seeds '+boards.map(x=>x.seed).join(', '));
