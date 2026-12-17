export const rulesVersion=3, catalogSize=1152;
export const targets=Object.freeze({"lesson":60,"standard":75,"distinction":90});
export const game='ARGUS', horizon=24, checkpoint=4;
export const defaultPolicy='cap';
const sites='ABCDEFGHIJKL', groups='PQRS', parties='UVW';
export const fixtures=[
  'EI QS QS HL PS GF RS EA SQ QS SP DC QP PS DH PS QP .. .. SP QS PQ PQ ..'.split(' '),
  ['KG','EI','IJ','PQ','HL','QP',...Array(18).fill('..')]
];
export const references=[fixtures[0]];
export const lesson=fixtures[1];
const start='3100 1201 0121 0013 2011 1220 0112 1102 2200 1012 0130 2020'.split(' ');
const allEdges=[];
for(let i=0;i<12;i++) {
  if (i%4<3) allEdges.push(sites[i]+sites[i+1]);
  if (i<8) allEdges.push(sites[i]+sites[i+4]);
}
export function scenario(seed,policy=defaultPolicy) {
  if (!['unit','cap'].includes(policy)) throw new RangeError('Unknown redistribution policy');
  // Rotate rows as blocks and offset each row on the fixed grid.
  const k=seed*101%192;
  // A ring of six alternatives exchanges one founding population across
  // rows. The original row rotations and offsets still give 192 layouts.
  const source=start.slice();
  const swap=[[0,0],[0,4],[1,6],[2,8],[3,11],[5,9]][(Math.floor(seed/192)+seed%192)%6];
  const [a,b]=swap;
  [source[a],source[b]]=[source[b],source[a]];
  return {policy,rows:Array.from({length:12},(_,i)=>{
    const row=Math.floor(i/4), shift=Math.floor(k/3/4**row)%4;
    return source[(row+k%3)%3*4+(i+shift)%4];
  })};
}
// Explicit comparisons keep v3 fixtures usable. The booked action sends
// one member of one chosen guild. Public crossings always take a mixed load.
export function winter(seed,booking=true,double=false) {
  return {...scenario(seed),booking,double};
}
export const assemblyVersion='assembly-1';
export function assembly(seed) {
  if(!Number.isSafeInteger(seed) || seed<0 || seed>=catalogSize)throw new RangeError('Invalid seed');
  return {...scenario(seed),assembly:assemblyVersion,contest:true};
}
// A tied guild has no single hall. Several guilds can share the same site.
export function guildHalls(s) {
  const halls=[];
  for(let guild=0;guild<4;guild++){
    let high=0, hall=null;
    for(let site=0;site<s.n.length;site++){
      const members=s.n[site][guild];
      if(members>high){
        high=members;
        hall=site;
      } else if(members===high)hall=null;
    }
    halls.push(hall);
  }
  return halls;
}
export function hallRows(halls,owners) {
  const rows=[false,false,false];
  for(const site of halls){
    if(site!==null && (!owners || owners[site]===0))rows[Math.floor(site/4)]=true;
  }
  return rows;
}
export function initial(z) {
  return {...(z.assembly?{assembly:z.assembly}:{}),...(z.booking?{booking:true}:{}),
    freeze:[null,null,null],n:z.rows.map(x=>[...x].map(Number)),edges:allEdges.slice(),
    bids:[[3,2,1,1],[1,3,2,1],[1,1,3,2]],a:[0,1,2,2],past:Array(12).fill(3),score:[0,0,0]};
}
// Each slate has at most one restriction. In the unit comparison, unmarked pledges move first.
// A single marked pledge may move elsewhere, carrying its original restriction.
function blocked(b,mark,from,to) {
  if(mark && 'limit' in mark) return to===mark.origin && b[groups.indexOf(to)]>=mark.limit;
  return mark && from===mark.at && to===mark.origin && b[groups.indexOf(from)]===1;
}
function movedMark(b,mark,m) {
  if (!mark || m[0]!==mark.at || b[groups.indexOf(m[0])]!==1) return mark;
  return {...mark,at:m[1]};
}
export function transfers(b,mark=null) {
  const options=['..'];
  for(let i=0;i<4;i++) if(b[i])
    for(let j=0;j<4;j++) if (i!==j && !blocked(b,mark,groups[i],groups[j])) options.push(groups[i]+groups[j]);
  return options;
}
export function orders(s) {
  const legal=transfers(s.bids[0],s.freeze[0]);
  for (const edge of s.edges) {
    for(const route of [edge,edge[1]+edge[0]]) {
      const src=s.n[sites.indexOf(route[0])];
      if(s.booking) {
        for(let j=0;j<4;j++) if(src[j]) legal.push(route+groups[j]);
      } else if(src.some(Boolean))legal.push(route);
    }
  }
  return legal;
}
function migrate(s,m) {
  if (!s.edges.length) return;
  const selected=m.length===3?groups.indexOf(m[2]):-1;
  let path=m.slice(0,2);
  if(!sites.includes(m[0])) {
    const people=s.n.map(a=>a[0]+a[1]+a[2]+a[3]);
    let top=-Infinity;
    path=s.edges[0];
    for(const ab of s.edges) for(const edge of [ab,ab[1]+ab[0]]) {
      const a=people[sites.indexOf(edge[0])],b=people[sites.indexOf(edge[1])];
      if (!a) continue;
      const value=100*(a-b)+a;
      if (value>top || (value===top && edge<path)) {top=value;path=edge;}
    }
  }
  const from=sites.indexOf(path[0]),to=sites.indexOf(path[1]);
  s.edges=s.edges.filter(ab=>ab!==(from<to?path:path[1]+path[0]));
  s.n[from]=s.n[from].slice(); s.n[to]=s.n[to].slice();
  for(let j=0;j<4;j++) if((selected<0||j===selected)&&s.n[from][j]) {s.n[from][j]--;s.n[to][j]++;}
}
function allegiance(b,a,j) {
  const top=Math.max(b[0][j],b[1][j],b[2][j]);
  if (!top) return 3;
  if (a[j]<3 && b[a[j]][j]===top) return a[j];
  let w=3;
  for(let i=0;i<3;i++) if (b[i][j]===top) {
    if(w!==3) return 3;
    w=i;
  }
  return w;
}
function transfer(bids,a,p,m) {
  if (m==='..') return a;
  const from=groups.indexOf(m[0]),to=groups.indexOf(m[1]);
  bids[p][from]--; bids[p][to]++;
  const next=a.slice();
  next[from]=allegiance(bids,a,from);
  next[to]=allegiance(bids,a,to);
  return next;
}
function undo(bids,p,m) {
  if(m==='..') return;
  bids[p][groups.indexOf(m[0])]++; bids[p][groups.indexOf(m[1])]--;
}
export function seats(s,a=s.a) {
  return s.n.map(pop=>{
    const votes=[0,0,0,0];
    for(let j=0;j<4;j++) votes[a[j]]+=pop[j];
    const high=Math.max(...votes);
    const i=votes.indexOf(high);
    return votes.lastIndexOf(high)===i?i:3;
  });
}
export function response(s,p,observe,twice=false,contest=false) {
  // Utility depends on affiliation only while geography and review history are fixed.
  const cache=new Map(), choices=transfers(s.bids[p],s.freeze[p]);
  // Once travel ends, a contested slate can challenge the strongest
  // opposing delegation. The current score and tie order are public.
  const rivals=p===1?[0,2]:[0,1];
  const threat=contest?(s.score[rivals[0]]>=s.score[rivals[1]]?rivals[0]:rivals[1]):-1;
  function value(a) {
    const key=64*a[0]+16*a[1]+4*a[2]+a[3];
    if(cache.has(key)) return cache.get(key);
    let points=0;
    const winners=seats(s,a);
    for(let i=0;i<12;i++) if (winners[i]===p)
      points+=p===1?4+2*(s.past[i]===p):1;
    for(let j=0;j<4;j++) if (a[j]===p) points+=p===1?1:[13,11,13,12][j];
    if(contest){
      for(let i=0;i<12;i++)if(winners[i]===threat)points-=p===1?4+2*(s.past[i]===threat):1;
      for(let j=0;j<4;j++)if(a[j]===threat)points-=p===1?1:[13,11,13,12][j];
    }
    cache.set(key,points);
    return points;
  }
  let best,greedy;
  const threats=[];
  for (const m of choices) {
    const nextMark=movedMark(s.bids[p],s.freeze[p],m);
    const a=transfer(s.bids,s.a,p,m), now=value(a);
    let later=now, followUp='..';
    for (const next of transfers(s.bids[p],nextMark)) {
      const future=transfer(s.bids,a,p,next);
      const payoff=value(future);
      if (payoff>later) {later=payoff;followUp=next;}
      undo(s.bids,p,next);
    }
    undo(s.bids,p,m);
    const both=now+later, plan={m,a,now,both,followUp};
    if(observe){
      // The first move is undone above. Recreate each line on a scratch ledger.
      const trial=s.bids.map(row=>row.slice());
      const immediate=transfer(trial,s.a,p,m);
      const end=transfer(trial,immediate,p,followUp);
      const gained=[...groups].filter((_,j)=>end[j]===p && immediate[j]!==p).join('');
      threats.push({first:m,followUp,gained});
    }
    if(!greedy || now>greedy.now) greedy=plan;
    if(!best || both>best.both || (both===best.both && now>best.now)) best=plan;
  }
  if(observe) {
    const result=x=>({affiliations:x.a,seats:seats(s,x.a)});
    observe({before:structuredClone(s),actor:parties[p],legal:choices,threats,action:best.m,twice,threat,
      guess:greedy.m,actual:result(best),predicted:result(greedy),now:best.now,total:best.both,followUp:best.followUp});
  }
  return twice?[best.m,best.followUp]:best.m;
}
function commit(s,p,m) {
  s.freeze[p]=movedMark(s.bids[p],s.freeze[p],m);
  s.a=transfer(s.bids,s.a,p,m);
}

export function legal(s,m){
  if(!sites.includes(m[0]))return transfers(s.bids[0],s.freeze[0]).includes(m);
  if(m.length!==(s.booking?3:2))return false;
  const a=m[0],b=m[1];
  if(!s.edges.includes(a<b?a+b:b+a))return false;
  const pop=s.n[sites.indexOf(a)];
  return s.booking?pop[groups.indexOf(m[2])]>0:pop.some(Boolean);
}

export function step(prev,m,t,z,observe) {
  if (!legal(prev,m)) throw new RangeError('Illegal order '+m+' in period '+t);
  const s={...prev,freeze:prev.freeze.slice(),n:prev.n.slice(),bids:prev.bids.map(x=>x.slice()),score:prev.score.slice()};
  migrate(s,m);
  if(!sites.includes(m[0])) commit(s,0,m);
  const rival=t%2?1:2;
  // Resolve the existing best two-pledge plan with no intervening turn.
  // Its second action was evaluated under the same still-active ceiling.
  const twice=!!z.double && t>17;
  const reply=response(s,rival,observe,twice,(z.contest && t>17)||(z.mandate==='challenge' && rival===1));
  if(twice)for(const move of reply)commit(s,rival,move);
  else commit(s,rival,reply);
  if(t%4===0) {
    const current=seats(s);
    for(let j=0;j<12;j++) if(current[j]<3) s.score[current[j]]+=1+ +(current[j]===s.past[j]);
    s.past=current;
    // Keep the ban through this vote. Expire it before any fresh redistribution.
    s.freeze.fill(null);
    if(t<24) for(let p=0;p<3;p++) {
      const b=s.bids[p],hi=Math.max(...b);
      if (hi>3) {
        const origin=groups[b.indexOf(hi)],at=groups[b.indexOf(Math.min(...b))];
        s.a=transfer(s.bids,s.a,p,origin+at);
        s.freeze[p]=z.policy==='unit' ? {origin,at,through:t+4}
          : {origin,limit:hi-1,through:t+4};
      }
    }
  }
  return s;
}
function counts(owners) {
  return [0,4,8].map(i=>owners.slice(i,i+4).filter(x=>x===0).length);
}
export function verdict(s,level='standard') {
  if (!Object.hasOwn(targets,level)) throw new RangeError('Unknown target level');
  const target=targets[level];
  const rows=counts(s.past);
  const win=s.score[0]>=target && s.score[0]>Math.max(...s.score.slice(1)) && Math.min(...rows)>=2;
  if(s.assembly){
    const mandates=hallRows(guildHalls(s),s.past);
    return {win:win && mandates.every(Boolean),score:s.score,rows,mandates};
  }
  return {win,score:s.score,rows};
}
export function rank(s,t) {
  const current=seats(s), rows=counts(current);
  const continuity=current.filter((v,i)=>!v && !s.past[i]).length;
  let bonus=0;
  if(s.assembly){
    const halls=guildHalls(s);
    const available=hallRows(halls).filter(Boolean).length;
    const controlled=hallRows(halls,current).filter(Boolean).length;
    // Prioritize access before the last boats depart, then ownership at the final votes.
    const accessWeight=t>=14?10:t*.35;
    const controlWeight=t>=20?10:1.5;
    bonus=accessWeight*available+controlWeight*controlled;
  }
  return bonus+s.score[0]-.3*Math.max(...s.score.slice(1)) + 2*rows.reduce((a,b)=>a+b,0)+continuity+
    (t>19?9:1.4)*Math.min(...rows)+s.a.filter(x=>!x).length;
}
export const key = s=>JSON.stringify(s);

// Previously published stress plan, retained for comparisons.
export const previousPlan='EI QS QS HL PS GF RS EA SQ QS SP DC QP PS DH PS QP .. .. SP QS PQ QP ..'.split(' ');
