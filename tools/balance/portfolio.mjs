import * as g from './game.mjs';
import {replay,search} from './search.mjs';

// Seed 0 and 47 adjacent development seeds come first. Reserve a deterministic
// second block of 480 after a development sample for transfer. Never score it during hill climbing.
export function split(full=false,size=g.catalogSize) {
  const training=Array.from({length:48},(_,i)=>i);
  const unseen=Array.from({length:size-48},(_,i)=>i+48);
  let x=0x2013dde1;
  for(let i=unseen.length-1;i>0;i--) {
    x=(Math.imul(x,1664525)+1013904223)>>>0;
    const j=Math.floor((x/4294967296)*(i+1));
    [unseen[i],unseen[j]]=[unseen[j],unseen[i]];
  }
  return {training,unseen:full?unseen:unseen.slice(480,960)};
}

export function tryPlan(plan,z,repair=false,level='standard'){
  if (!repair) return replay(plan,z,undefined,g.initial(z),0,level);
  if(!g.repair)throw Error('No repair policy');
  const fixed=plan.slice();
  let s=g.initial(z),edits=0;
  for(let i=0;i<fixed.length;i++){
    const legal=g.orders(s,i+1,z);
    if(!legal.includes(fixed[i])){
      fixed[i]=g.repair(s,fixed[i],i+1,z,legal);
      if(!legal.includes(fixed[i]))throw Error('Illegal substitution');
      edits++;
    }
    s=g.step(s,fixed[i],i+1,z);
  }
  return {...g.verdict(s,level),edits};
}

export function measure(plan,boards,repair=false,level='standard') {
  let wins=0,illegal=0,changed=0,edits=0,recovered=0;
  for(const z of boards) {
    const r=tryPlan(plan,z,repair,level);
    if (r.win) wins++;
    if (r.illegal) illegal++;
    if (r.edits) {changed++;edits+=r.edits;if(r.win)recovered++;}
  }
  return {total:boards.length,wins,illegal,losses:boards.length-wins-illegal,
    ...(repair?{changed,edits,recovered}:{})};
}

export function pool(){
  const z=g.scenario(0);
  const sample=search(z,48).examples.map(x=>x.plan);
  const all=[...g.references,...sample,...(g.lesson?[g.lesson]:[]),g.previousPlan,...(g.probes??[])];
  return Array.from(new Map(all.map(p=>[p.join(' '),p])).values());
}
export const runInfo={game:g.game,version:g.rulesVersion,size:g.catalogSize,targets:g.targets};
