import * as g from './game.mjs';

// Historical test inputs never imported by the browser.
export const fixtures=[
  'EI QS QS HL PS GF RS EA SQ QS SP DC QP PS DH PS QP .. .. SP QS PQ PQ ..'.split(' '),
  ['KG','EI','IJ','PQ','HL','QP',...Array(18).fill('..')]
];
export const references=[fixtures[0]];
export const lesson=fixtures[1];

// Previously published stress plan, retained for comparisons.
export const previousPlan='EI QS QS HL PS GF RS EA SQ QS SP DC QP PS DH PS QP .. .. SP QS PQ QP ..'.split(' ');

export const benchmarks=[...references,lesson,previousPlan];

// A one-period reply is included. Favor three competitive guild bids,
// safe hall locations and enough seats in each row for the final vote.
export function value(s){
  const margins=s.a.map((party,i)=>s.bids[0][i]-Math.max(s.bids[1][i],s.bids[2][i])+Number(party===0))
    .sort((a,b)=>b-a);
  const owners=g.seats(s),halls=g.guildHalls(s);
  let total=6*(Math.min(1,margins[0])+Math.min(1,margins[1])+Math.min(1,margins[2]))+
    2*s.a.filter(y=>!y).length;
  for(let start=0;start<12;start+=4){
    let prize=0,seats=0;
    for(let i=start;i<start+4;i++){
      const mine=owners[i]===0;
      if(mine)seats++;
      const guild=halls.indexOf(i);
      if(guild<0)continue;
      const secure=!s.edges.some(edge=>edge.includes('ABCDEFGHIJKL'[i]));
      const margin=s.n[i][guild]-Math.max(...s.n.map((n,j)=>i===j?0:n[guild]));
      prize=Math.max(prize,(mine?12:0)+12+7*(Number(secure)+Math.min(margin-1,2)*.3));
    }
    total+=prize+2*Math.min(seats,2)+seats*.5;
  }
  return total+.25*s.score[0];
}
export function strategies(sample,bot){
  let automatic=0,coasting=0;
  for(const seed of sample){
    const z=g.scenario(seed);
    let state=g.initial(z);
    for(let t=1;t<=17;t++)state=g.step(state,'..',t,z);
    if(g.hallRows(g.guildHalls(state)).every(Boolean))automatic++;
    if(bot(z,(after,t,board,m)=>t>17&&m!=='..'?-Infinity:value(after)).win)coasting++;
  }
  return {automaticGeographyPossible:automatic,coasting};
}
