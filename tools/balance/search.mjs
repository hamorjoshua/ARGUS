import * as game from './game.mjs';

// The same transition function is used for search, independent replay and perturbations.
export function replay(plan,z,observe,initial=game.initial(z),start=0,level='standard') {
  let state=initial;
  for (let i=start;i<plan.length;i++) {
    const m=game.normalize?.(state,plan[i])??plan[i];
    if (!(game.legal?.(state,m,i+1,z) ?? game.orders(state,i+1,z).includes(m))) return {win:false,illegal:i+1};
    state=game.step(state,m,i+1,z,observe);
    if (state.lost) return {win:false,failed:i+1};
  }
  if (plan.length!==game.horizon) throw Error('Incomplete route');
  return game.verdict(state,level);
}

// One distinct replacement position at a time. The player gets no new choices later.
export function perturb(plan,z) {
  let state=game.initial(z);
  const counts={tested:0,wins:0,failed:0,illegalLater:0,byTurn:[]};
  for (let i=0;i<plan.length;i++) {
    const t=i+1, baseline=game.step(state,plan[i],t,z);
    const seen=new Set([game.key(baseline,t)]);
    const turn={t,tested:0,wins:0,failed:0,illegalLater:0};
    for (const m of game.orders(state,t,z)) {
      if (m===plan[i]) continue;
      const alt=game.step(state,m,t,z), id=game.key(alt,t);
      if (seen.has(id)) continue;
      seen.add(id);
      const result=alt.lost?{win:false}:replay(plan,z,undefined,alt,t);
      turn.tested++;
      if (result.illegal) turn.illegalLater++;
      else if (result.win) turn.wins++;
      else turn.failed++;
    }
    for (const k of ['tested','wins','failed','illegalLater']) counts[k]+=turn[k];
    counts.byTurn.push(turn);
    state=baseline;
  }
  return counts;
}

function shortlist(candidates,width) {
  candidates.sort((a,b)=>b.rank-a.rank);
  const keep=candidates.slice(0,Math.floor(width*.65)), seen=new Set(keep.map(x=>x.family));
  const tail=candidates.slice(keep.length);
  // Reserve part of each beam for alternate first actions. This is deliberately selective.
  for (const x of tail) {
    if (keep.length===width) break;
    if (!seen.has(x.family)) {
      keep.push(x);
      seen.add(x.family);
      x.reserved=true;
    }
  }
  for (const x of tail) {
    if(keep.length===width) break;
    if (!x.reserved) keep.push(x);
  }
  return keep;
}

export function search(z,width,{opening,allow,visit,level='standard',lanes=game.lanes??[undefined]}={}) {
  const tiers=Object.fromEntries(Object.keys(game.targets).map(k=>[k,0]));
  const structural=new Set();
  let transitions=0;
  const paths=new Set();
  const wins=[],terminal=new Set(),openings=new Set(),first=new Set();
  for(const lane of lanes) {
    let beam=[{s:game.initial(z),plan:[],family:null}];
    for (let t=1;t<=game.horizon;t++) {
      const candidates=[],seen=new Set();
      for (const parent of beam) {
        for (const m of game.orders(parent.s,t,z)) {
          if(t===1 && opening!==undefined && m!==opening) continue;
          if(allow && !allow(parent.s,m,t,z)) continue;
          const s=game.step(parent.s,m,t,z);
          transitions++;
          if (s.lost || game.impossible?.(s,t)) continue;
          const id=game.key(s,t);
          const origin=t===game.checkpoint?id:parent.origin;
          if (t===game.horizon) {
            const score=game.verdict(s,level);
            // One path per retained prefix and distinct final position.
            const last=parent.plan.join(' ')+'|'+id;
            if (paths.has(last)) continue;
            paths.add(last);
            const plan=[...parent.plan,m];
            for(const k of Object.keys(tiers)) if(game.verdict(s,k).win) tiers[k]++;
            if(!score.win) continue;
            const replayed=replay(plan,z,undefined,game.initial(z),0,level);
            if (JSON.stringify(score)!==JSON.stringify(replayed)) throw Error('Replay mismatch');
            structural.add(plan.map(m=>m.split(':')[0]).join(' '));
            if(visit) visit(plan,score);
            wins.push({plan,score,rank:game.rank(s,t,z),origin});
            openings.add(origin);
            first.add(parent.family);
            terminal.add(id);
            continue;
          }
          if (seen.has(id)) continue;
          seen.add(id);
          const family=parent.family??m.split(':')[0];
          candidates.push({s,plan:[...parent.plan,m],family,origin,rank:game.rank(s,t,z,lane)});
        }
      }
      if (!candidates.length) break;
      beam=shortlist(candidates,width);
    }
  }
  wins.sort((a,b)=>b.rank-a.rank);
  const examples=[],visited=new Set();
  for (const {origin,plan,score} of wins) {
    if (visited.has(origin)) continue;
    visited.add(origin);
    examples.push({plan,score});
    if (examples.length===4) break;
  }
  return {transitions,found:wins.length,structuralPlans:structural.size,tiers,terminalStates:terminal.size,
    checkpointStates:openings.size,firstOrders:[...first].sort(),examples};
}
