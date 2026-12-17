// Browser-safe public entry point. scenario() only describes a candidate.
// Call deal in a worker on uncached seeds. No seed substitution or easier goals.
import * as g from './game.mjs';
import {replay,search} from './search.mjs';

function raw(seed){
  if(!Number.isSafeInteger(seed)||seed<0||seed>=g.catalogSize)throw RangeError('Invalid seed');
  return g.scenario(seed);
}
export function certify(seed,orders){
  const z=raw(seed);
  if(!Array.isArray(orders)||orders.length!==g.horizon||orders.some(x=>typeof x!=='string'))throw Error('Invalid proof length or move');
  const score=replay(orders,z);
  if(!score.win)throw Error('Missing legal Standard win for seed '+seed);
  return {game:g.game,version:g.rulesVersion,seed,orders:orders.join(' ')};
}
export function openProof(proof){
  if(proof.game!==g.game || proof.version!==g.rulesVersion)throw Error('Stale or foreign proof');
  const {seed}=proof;
  const plan=proof.orders.split(' ');
  certify(seed,plan);
  const scenario=raw(seed);
  const distinctionVerified=replay(plan,scenario,undefined,g.initial(scenario),0,'distinction').win;
  // A client gets a board without the winning line.
  return {game:g.game,version:g.rulesVersion,seed,scenario,standardVerified:true,distinctionVerified};
}
export function prove(seed){
  const z=raw(seed);
  if(g.construct){
    const witness=g.construct(z);
    if(witness)return certify(seed,witness);
  }
  for(const width of (g.game==='DAEDALUS'?[8,24,64,128,256,512,1024]:[8,24,64])){
    const found=search(z,width).examples[0];
    if(found)return certify(seed,found.plan);
  }
  for(const opening of [...new Set(g.orders(g.initial(z),1,z).map(m=>m.split(':')[0]))].slice(0,12)){
    const found=search(z,12,{opening}).examples[0];
    if(found)return certify(seed,found.plan);
  }
  return null;
}
export function deal(seed,proof){
  raw(seed);
  if(proof && seed!==proof.seed)throw Error('Wrong seed in proof');
  const candidate=proof??prove(seed);
  if(!candidate)return {status:'unresolved',seed};
  return {status:'verified',board:openProof(candidate)};
}

export const family=z=>g.game==='ATLAS'?z.types+z.due.slice(0,3).join(''):String(z.phase)+z.phaseF;
export function fromCover(seed,cover){
  if(cover.game!==g.game||cover.rules!==g.rulesVersion)throw Error('Stale cover');
  const z=raw(seed);
  const group=cover.rows.find(x=>x.key===family(z));
  if(!group)return null;
  if(group.index){
    const line=group.routes[group.index[seed]];
    if(!line)return null;
    return certify(seed,line.orders.split(' '));
  }
  for(const {orders} of group.routes){
    const plan=orders.split(' ');
    if(replay(plan,z).win)return certify(seed,plan);
  }
  return null;
}
