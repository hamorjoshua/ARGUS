// Look for a winning prefix that can coast through the political phase.
// Check the opening audit as well, since a pooled beam can miss a winning start.
import {readFileSync} from 'node:fs';
import {search,replay} from './search.mjs';
import * as g from './game.mjs';
const {rows}=JSON.parse(readFileSync(new URL('../../docs/balance/ARGUS-openings.json',import.meta.url)));
export function shortcut(seed,z){
  const proofs=rows.find(x=>x.seed===seed)?.proof??[];
  for(const cutoff of [6,10,14,17]){
    const allow=(s,m,t)=>t<=cutoff||m==='..';
    for(const {opening,width} of [{width:48},{width:12,opening:'..'}]){
      const r=search(z,width,{allow,opening});
      if(!r.found)continue;
      const {plan,score}=r.examples[0];
      if(!replay(plan,z).win || plan.slice(cutoff).some(m=>m!=='..'))throw Error('Invalid shortcut');
      return {cutoff,width,opening,plan:plan.join(' '),score};
    }
    for(const witness of proofs){
      const plan=witness.plan.split(' ').map((m,i)=>i<cutoff?m:'..');
      const score=replay(plan,z);
      if(score.win)return {cutoff,source:'opening audit',plan:plan.join(' '),score};
    }
  }
  return null;
}
