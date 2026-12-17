import * as g from './game.mjs';
import {replay} from './search.mjs';
import {split,pool,runInfo,measure} from './portfolio.mjs';

const {training,unseen}=split(process.argv.includes('--full'));
const train=training.map(i=>g.scenario(i)),check=unseen.map(i=>g.scenario(i));
const candidates=pool();
if(!candidates.length)throw Error('No winning development route');

function trainPlan(repair) {
  const score=plan=>measure(plan,train,repair).wins;
  let best=candidates.map(plan=>({plan,wins:score(plan)})).sort((a,b)=>b.wins-a.wins)[0];
  const progress=[best.wins];
  for(let pass=0;pass<4 && best.wins<train.length;pass++){
    let next=best;
    const pivot=train.find(z=>replay(best.plan,z).win);
    if(!pivot)break;
    let s=g.initial(pivot);
    for(let i=0;i<g.horizon;i++){
      for(const m of g.orders(s,i+1,pivot)) {
        if(m===best.plan[i])continue;
        const plan=best.plan.slice();
        plan[i]=m;
        if (!replay(plan,pivot).win)continue;
        const wins=score(plan);
        if(wins>next.wins)next={plan,wins};
      }
      s=g.step(s,best.plan[i],i+1,pivot);
    }
    if(best===next)break;
    best=next;
    progress.push(best.wins);
  }
  const {plan}=best;
  const common=measure(plan,check,repair);
  return {plan,progress,training:measure(plan,train,repair),
    heldOut:common,
    ...(g.repair?{samePlanOtherMode:measure(plan,check,!repair)}:{})};
}
const strict=trainPlan(false);
const adaptive=g.repair?trainPlan(true):undefined;
console.log(JSON.stringify({...runInfo,strict,adaptive,
  previousPlan:g.previousPlan,previousOnNewBoards:measure(g.previousPlan,check),
  ...(g.repair?{previousRepaired:measure(g.previousPlan,check,true)}:{})},null,2));
