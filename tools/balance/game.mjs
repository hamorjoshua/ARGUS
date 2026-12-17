export const rulesVersion=4, catalogSize=1152;
export const targets=Object.freeze({"lesson":60,"standard":72,"distinction":90});
export const game='ARGUS', horizon=24, checkpoint=4;
const sites='ABCDEFGHIJKL', groups='PQRS', parties='UVW';
const start='3100 1201 0121 0013 2011 1220 0112 1102 2200 1012 0130 2020'.split(' ');
const allEdges=[];
for(let i=0;i<12;i++) {
  if (i%4<3) allEdges.push(sites[i]+sites[i+1]);
  if (i<8) allEdges.push(sites[i]+sites[i+4]);
}
export function scenario(seed) {
  // Rotate rows as blocks and offset each row on the fixed grid.
  const k=seed*101%192;
  // A ring of six alternatives exchanges one founding population across
  // rows. The original row rotations and offsets still give 192 layouts.
  const source=start.slice();
  const swap=[[0,0],[0,4],[1,6],[2,8],[3,11],[5,9]][(Math.floor(seed/192)+seed%192)%6];
  const [a,b]=swap;
  [source[a],source[b]]=[source[b],source[a]];
  return {rows:Array.from({length:12},(_,i)=>{
    const row=Math.floor(i/4), shift=Math.floor(k/3/4**row)%4;
    return source[(row+k%3)%3*4+(i+shift)%4];
  })};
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
  return {
    freeze:[null,null,null],n:z.rows.map(x=>[...x].map(Number)),edges:allEdges.slice(),
    bids:[[3,2,2,2],[1,3,2,1],[1,1,3,2]],a:[0,1,2,2],past:Array(12).fill(3),score:[0,0,0]};
}
// A reduced bid may be replenished, but only up to its review cap.
function blocked(b,mark,to) {
  return mark && to===mark.origin && b[groups.indexOf(to)]>=mark.limit;
}
export function transfers(b,mark=null) {
  const options=['..'];
  for(let i=0;i<4;i++) if(b[i])
    for(let j=0;j<4;j++) if (i!==j && !blocked(b,mark,groups[j])) options.push(groups[i]+groups[j]);
  return options;
}
export function orders(s) {
  const legal=transfers(s.bids[0],s.freeze[0]);
  for (const edge of s.edges) {
    for(const route of [edge,edge[1]+edge[0]]) {
      const src=s.n[sites.indexOf(route[0])];
      if(src.some(Boolean))legal.push(route);
    }
  }
  return legal;
}
function migrate(s,m) {
  if (!s.edges.length) return;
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
  for(let j=0;j<4;j++) if(s.n[from][j]) {s.n[from][j]--;s.n[to][j]++;}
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
export function response(s,p,observe) {
  const halls=guildHalls(s);
  // Utility depends on affiliation only while geography and review history are fixed.
  const cache=new Map(), choices=transfers(s.bids[p],s.freeze[p]);
  function value(a) {
    const key=64*a[0]+16*a[1]+4*a[2]+a[3];
    if(cache.has(key)) return cache.get(key);
    let points=0;
    const winners=seats(s,a);
    for(let i=0;i<12;i++) if (winners[i]===p)
      points+=p===1?4+2*(s.past[i]===p):1;
    for(let j=0;j<4;j++) if (a[j]===p) points+=p===1?1:[13,11,13,12][j];
    const represented=new Set();
    for(const site of halls)if(site!==null && winners[site]===p)represented.add(Math.floor(site/4));
    points+=4*represented.size;
    cache.set(key,points);
    return points;
  }
  let best,high=-Infinity;
  for(const m of choices){
    const next=transfer(s.bids,s.a,p,m);
    const points=value(next);
    undo(s.bids,p,m);
    if(points>high){best=m;high=points;}
  }
  if(observe)observe({actor:parties[p],action:best});
  return best;
}
function commit(s,p,m) {
  s.a=transfer(s.bids,s.a,p,m);
}

export function legal(s,m){
  if(!sites.includes(m[0]))return transfers(s.bids[0],s.freeze[0]).includes(m);
  if(m.length!==2)return false;
  const a=m[0],b=m[1];
  if(!s.edges.includes(a<b?a+b:b+a))return false;
  const pop=s.n[sites.indexOf(a)];
  return pop.some(Boolean);
}

export function step(prev,m,t,z,observe) {
  if (!legal(prev,m)) throw new RangeError('Illegal order '+m+' in period '+t);
  const s={...prev,freeze:prev.freeze.slice(),n:prev.n.slice(),bids:prev.bids.map(x=>x.slice()),score:prev.score.slice()};
  migrate(s,m);
  if(!sites.includes(m[0])) commit(s,0,m);
  const rival=t%2?1:2;
  commit(s,rival,response(s,rival,observe));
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
        s.freeze[p]={origin,limit:hi-1,through:t+4};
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
  const mandates=hallRows(guildHalls(s),s.past);
  return {win:win && mandates.every(Boolean),score:s.score,rows,mandates};
}
export function rank(s,t) {
  const current=seats(s), rows=counts(current);
  const continuity=current.filter((v,i)=>!v && !s.past[i]).length;
  let bonus=0;
  {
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
