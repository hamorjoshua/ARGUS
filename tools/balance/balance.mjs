// Reuse the frozen search with no precomputed answers. Only legal replays
// count as evidence. Never hide misses by replacing a seed.
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
import {value,strategies,benchmarks} from './checks.mjs';

const shelf=JSON.parse(readFileSync(new URL('../../scenarios.json',import.meta.url)));
const unseen=Array.from({length:g.catalogSize-48},(_,i)=>i+48);
let x=0x2013dde1;
for(let i=unseen.length-1;i>0;i--){
  x=(Math.imul(x,1664525)+1013904223)>>>0;
  const j=Math.floor((x/4294967296)*(i+1));
  [unseen[i],unseen[j]]=[unseen[j],unseen[i]];
}

// One legal move and its automatic consequences. No rollouts or repairs.
function bot(z,score=value){
  let s=g.initial(z);
  const plan=[];
  for(let t=1;t<=g.horizon&&!s.lost;t++){
    let best=-Infinity,move,next;
    for(const m of g.orders(s,t,z)){
      const after=g.step(s,m,t,z);
      const v=score(after,t,z,m,s);
      if(v>best){best=v;move=m;next=after;}
    }
    assert(move);
    s=next;
    plan.push(move);
  }
  return {state:s,plan,win:!s.lost&&g.verdict(s).win};
}

const plans=new Set(benchmarks.map(line=>line.join(' ')));
// Challenge the replay cap with winning one-move scripts from development,
// in addition to the regression probes and verified fixture routes.
for(let seed=0;seed<48;seed++){
  const result=bot(g.scenario(seed));
  if(result.win)plans.add(result.plan.join(' '));
}
const deals=g.deals??shelf.boards;
for(const {seed,level='standard'} of deals){
  const z=g.scenario(seed);
  let proof;
  for(const width of [8,16,32,64,128,256]){
    const {examples}=search(z,width,{level});
    for(const {plan} of examples){
      assert(replay(plan,z,undefined,g.initial(z),0,level).win);
      plans.add(plan.join(' '));
      proof=plan;
    }
    if(proof)break;
  }
  assert(proof,'Missing proof on board '+seed);
}
console.log('Verified deals',deals.length);
const sample=unseen.slice(480,960);
const winners=seeds=>seeds.filter(seed=>bot(g.scenario(seed)).win).length;
const calibration=winners(unseen.slice(0,480)),evaluation=winners(sample);
console.log('One-move wins per 480', {calibration,evaluation});
let strongest=0;
for(const line of plans){
  const plan=line.split(' ');
  const wins=sample.filter(seed=>replay(plan,g.scenario(seed)).win).length;
  strongest=Math.max(strongest,wins);
}
console.log('Fixed replay',{plans:plans.size,strongest});
const rates=strategies(sample,bot,[...plans].map(line=>line.split(' ')));
console.log('Strategy checks',rates);
assert(calibration>=144&&calibration<=240,'Calibration outside 30–50%');
assert(evaluation>=144&&evaluation<=240,'One-move win rate outside 30–50%');
assert(strongest<=120,'Fixed plan above 25%');
for(const [label,wins] of Object.entries(rates))assert(wins<=288,label+' above 60%');
