import * as g from './game.mjs';
import {search,perturb,replay} from './search.mjs';
import {writeFileSync} from 'node:fs';

const limit=g.catalogSize;
const params={start:0,count:5,width:48};
let output;
for (const a of process.argv.slice(2)) {
  const m=a.match(/^--(start|count|width)=(\d+)$/);
  if (m) params[m[1]]=Number(m[2]);
  else if(a.startsWith('--json=')) output=a.slice(7);
  else throw Error('Options: --start=N --count=N --width=N --json=path');
}
const {start,count,width}=params;
if (count<1 || start+count>limit || width<2 || width>8192)
  throw Error('Use 1–'+limit+' unique scenarios starting at 0, width 2–8192.');
const baseline=g.scenario(0);
const reports=[];
console.log(g.game+' | bounded search, width '+width+' | first checkpoint '+g.checkpoint);
const probes=g.references.map((p,i)=>{
  const score=replay(p,baseline);
  if (!score.win) throw Error('Reference route failed');
  const sensitivity=perturb(p,baseline);
  const {tested,wins,failed,illegalLater}=sensitivity;
  console.log('Reference',i+1,'single changes',JSON.stringify({tested,wins,failed,illegalLater}));
  return {plan:p,score,sensitivity};
});
for (let seed=start;seed<start+count;seed++) {
  const z=g.scenario(seed);
  let result=search(z,width),retry=null;
  if(!result.found) {
    // Narrow beams can discard every winning opening. Do not count two searches together.
    for(const opening of g.orders(g.initial(z),1,z)){
      const attempted=search(z,Math.min(width,12),{opening});
      if(attempted.found){result=attempted;retry={opening,width:Math.min(width,12)};break;}
    }
  }
  const referenceResults=g.references.map(plan=>replay(plan,z));
  const witnessed=result.found>0 || referenceResults.some(r=>r.win);
  const label=!witnessed?'unresolved':result.checkpointStates<2?'review':'candidate';
  reports.push({seed,scenario:z,retry,...result,referenceResults,label});
  console.log('Seed',seed,label,'verified routes',result.found,'checkpoint states',
    result.checkpointStates,'terminal states',result.terminalStates,'first orders',
    result.firstOrders.length,'reference',referenceResults.map(x=>x.win?'win':x.illegal?'illegal':'loss').join('/'));
}
// The same full order string is replayed with no repairs. Count illegal replays as failures.
const portability=[];
for (const r of reports) {
  for (const ex of r.examples) {
    const wins=reports.filter(b=>replay(ex.plan,b.scenario).win).map(b=>b.seed);
    portability.push({from:r.seed,plan:ex.plan,wins});
  }
}
const maxTransfer=Math.max(0,...portability.map(p=>p.wins.length));
console.log('Best retained example transfers to',maxTransfer,'of',count,'boards including its own.');
console.log('Counts are lower bounds. A missing win is inconclusive. Review candidates before release.');
if(output) writeFileSync(output,JSON.stringify({game:g.game,version:g.rulesVersion,targets:g.targets,catalogSize:limit,params,checkpoint:g.checkpoint,
  probes,reports,portability},null,2)+'\n');
