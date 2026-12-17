import * as g from './game.mjs';
import {search,replay} from './search.mjs';
const rows=[];
const wait='..';
for(let seed=0;seed<5;seed++){
  const z=g.scenario(seed), state=g.initial(z), options=g.orders(state,1,z);
  const proof=[],retained=[],quiet=[];
  let middle=0, likely=0;
  const positions=new Set();
  const check=(plan,n)=>{
    let s=g.initial(z);
    for(let i=0;i<n;i++) s=g.step(s,plan[i],i+1,z);
    return g.key(s,n);
  };
  for(const opening of options){
    // Give every legal first move its own beam. A missed route is inconclusive.
    const x=search(z,12,{opening});
    if(!x.found)continue;
    const {plan,score}=x.examples[0];
    if(!replay(plan,z).win || plan[0]!==opening) throw Error('Invalid opener');
    proof.push({opening,plan:plan.join(' '),score});
    positions.add(check(plan,g.checkpoint));
    if(g.game==='ARGUS') {
      const idle=plan.map((m,i)=>i<17?m:wait);
      const after=replay(idle,z);
      if(after.win) quiet.push({opening,score:after.score[0]});
      middle+=plan.slice(17).filter(m=>m!==wait).length;
      for(const i of [6,10,14,17]) {
        const cut=plan.map((m,j)=>j<i?m:wait);
        if(replay(cut,z).win) {retained.push({opening,lastOrderBy:i});break;}
      }
    } else {
      middle+=plan.filter(m=>m!=='-').length;
      likely+=Math.max(...plan.join(' ').split(/[^ -]+/).map(x=>x.split('-').length-1));
    }
  }
  rows.push({seed,legal:options.length,wins:proof.length,checkpointStates:positions.size,
    ...(g.game==='ARGUS'?{tailPassWins:quiet.length,lastOrder:retained,lateTransfers:middle}:
      {activeOrders:middle,sumLongestHoldStreaks:likely}),proof});
}
console.log(JSON.stringify({widthPerOpening:12,rows},null,2));
