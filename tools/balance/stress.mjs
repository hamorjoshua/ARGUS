import * as g from './game.mjs';
import {search,replay} from './search.mjs';

// Improve ONE fixed script on a training set, then replay unchanged on withheld seeds.
// The baseline must stay solvable. There is no contingency planning during replay.
const total={ATLAS:1296,ARGUS:192,THEMIS:72,MIDAS:1792,DAEDALUS:5005}[g.game];
const train=Array.from({length:Math.min(48,total-1)},(_,i)=>g.scenario(i));
const start=search(train[0],48);
const score = plan => train.reduce((wins,z)=>wins+ +replay(plan,z).win,0);
const pool=[...g.references,...start.examples.map(x=>x.plan)].map(plan=>({plan,wins:score(plan)}));
let best=pool.sort((a,b)=>b.wins-a.wins)[0];
const progress=[best.wins];
for (let k=0;k<4 && best.wins<train.length;k++) {
  let candidate=best;
  let s=g.initial(train[0]);
  for(let i=0;i<g.horizon;i++) {
    for (const m of g.orders(s,i+1,train[0])) {
      if(m===best.plan[i]) continue;
      const plan=best.plan.slice();
      plan[i]=m;
      if (!replay(plan,train[0]).win) continue;
      const wins=score(plan);
      if (wins>candidate.wins) candidate={plan,wins};
    }
    s=g.step(s,best.plan[i],i+1,train[0]);
  }
  if (best===candidate) break;
  best=candidate;
  progress.push(best.wins);
}
let heldOutWins=0, heldOutIllegal=0;
for (let i=train.length;i<total;i++) {
  const result=replay(best.plan,g.scenario(i));
  if (result.win) heldOutWins++;
  if (result.illegal) heldOutIllegal++;
}
console.log(JSON.stringify({game:g.game,plan:best.plan,progress,training:train.length,
  heldOut:total-train.length,heldOutWins,heldOutIllegal,total,totalWins:heldOutWins+best.wins},null,2));
