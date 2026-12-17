// Seek independent wins on the first 24 evaluation boards, without selecting
// by the result of the stress probe. Keep the plans so the denominator is auditable.
import {readFileSync} from 'node:fs';
import * as g from './game.mjs';
import {split,tryPlan,runInfo} from './portfolio.mjs';
import {replay,search} from './search.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../../docs/balance/'+g.game+'-'+name+'.json',import.meta.url)));
const stress=read('stress');
if(stress.version!==g.rulesVersion || JSON.stringify(stress.targets)!==JSON.stringify(g.targets))throw Error('Refresh stress results');
const policy=g.follow?read('recipe').best.policy:null;
const rows=[];
for(const seed of split().unseen.slice(0,24)) {
  const z=g.scenario(seed);
  let example=search(z,24).examples[0];
  if(!example){
    for(const opening of [...new Set(g.orders(g.initial(z),1,z).map(m=>m.split(':')[0]))].slice(0,8)){
      example=search(z,12,{opening}).examples[0];
      if(example)break;
    }
  }
  const probe=policy?replay(g.follow(z,policy),z):g.repair?tryPlan(stress.adaptive.plan,z,true):replay(stress.strict.plan,z);
  if(example && !replay(example.plan,z).win)throw Error('Invalid witness');
  rows.push({seed,probe,independent:example?.plan.join(' ')??null});
}
const verified=rows.filter(x=>x.independent);
console.log(JSON.stringify({...runInfo,policy,checked:rows.length,verified:verified.length,
  wins:verified.filter(x=>x.probe.win).length,illegal:verified.filter(x=>x.probe.illegal).length,
  legalLosses:verified.filter(x=>!x.probe.win&&!x.probe.illegal).length,rows},null,2));
