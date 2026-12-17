// Independent pre-reply probe, with no search results or previews shown to players.
import * as g from './game.mjs';
import {writeFileSync} from 'node:fs';
const islands=g.game==='ARGUS';
const letters='UVW-';
function decisions(seed) {
  let x=12071+seed*131;
  const random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
  const z=g.scenario(seed), frames=[];
  let s=g.initial(z);
  for(let t=1;t<=g.horizon;t++) {
    const legal=g.orders(s,t,z);
    const m=legal[Math.floor(random()*legal.length)];
    s=g.step(s,m,t,z,event=>frames.push({seed,t,...event}));
    if(s.lost) break;
  }
  return frames;
}
function count(e,outcome) {
  const i=e.actor==='V'?0:4;
  return islands ? outcome.seats.filter(x=>x===letters.indexOf(e.actor)).length :
    outcome.pressure[i]+outcome.pressure[i+1];
}
function evaluate(rows) {
  return {moves:rows.length,actionMatch:rows.filter(e=>e.guess===e.action).length,
    sameImmediateResult:rows.filter(e=>JSON.stringify(e.predicted)===JSON.stringify(e.actual)).length,
    sameScalar:rows.filter(e=>count(e,e.predicted)===count(e,e.actual)).length,
    differentWithSameImmediateResult:rows.filter(e=>e.guess!==e.action &&
      JSON.stringify(e.predicted)===JSON.stringify(e.actual)).length};
}
function question(e,i) {
  const s=e.before;
  let lines=['## Case '+(i+1)+' · '+e.actor+' to act · period '+e.t,''];
  if (islands) {
    lines.push('Each island shows P, Q, R and S in that order. The suffix is the previous award.','',
      '| A–D | E–H | I–L |','|---|---|---|');
    for(let u=0;u<4;u++) lines.push('| '+[u,u+4,u+8].map(j=>
      'ABCDEFGHIJKL'[j]+' · '+s.n[j].join(' ')+' · '+letters[s.past[j]]).join(' | ')+' |');
    lines.push('','Influence in P, Q, R, S order','');
    for(const [j,b] of s.bids.entries()) lines.push('- '+letters[j]+' · '+b.join(' '));
    const bans=s.freeze.map((f,j)=>f?letters[j]+' may hold at most '+f.limit+' in '+f.origin+' through vote '+f.through:null).filter(Boolean);
    lines.push('',bans.length?bans.join('. ')+'.':'No pledge caps in force.');
    lines.push('','Guild incumbents in the same order are **'+s.a.map(x=>letters[x]).join(' ')+'**.');
  } else {
    lines.push('Pressure in A–F order is **'+s.p.join(' · ')+'**. Reserve is '+s.reserve+'.',
      '','Standing power '+(s.left?s.standing+' ('+s.left+' left)':'absent')+
      '. Inherited orders '+s.old+' then '+s.recent+'. Ceiling '+s.ceiling+'.');
  }
  lines.push('','Legal replies in neutral order','',e.legal.slice().sort().join(' · '),
    '','Record a reply, the resulting '+(islands?'seat count':'home pressure sum')+
    ' for '+e.actor+', its best possible follow-up on this snapshot, and confidence from 1 to 5.','');
  return lines.join('\n');
}
const sample=Array.from({length:16},(_,i)=>decisions(i+5)).flat();
if (process.argv.includes('--cards')) {
  const cards=Array.from({length:12},(_,j)=>{
    const actor=j%2?'W':'V';
    const options=decisions(30+j).filter(e=>e.actor===actor);
    return options[(j*7+2)%options.length];
  });
  const intro=islands?
    'Predict the rival’s first transfer or wait, then its seat count immediately after that reply, before any review. A dash denotes a vacancy or independent group. Any crossing has already happened. Caps apply to both hypothetical transfers during the rival’s evaluation.':
    'Predict the new order and the actor’s total home pressure after its entire sitting. V serves A and B. W serves E and F. The snapshot is immediately before inherited powers run.';
  writeFileSync('FORECAST.md','# '+g.game+' · Blind forecast\n\n'+intro+
    ' Refer to the rules if needed. Finish all cases before looking at the answers.\n\n'+
    cards.map(question).join('\n'));
  const key=cards.map((e,i)=>[i+1,e.seed,e.t,e.actor,e.action,count(e,e.actual),
    e.now,e.total,e.followUp].join(','));
  writeFileSync('KEY.csv','case,seed,period,actor,reply,result,'+(islands?'utility_now,utility_sum,possible_follow_up':'decisive_criterion,unused')+'\n'+key.join('\n')+'\n');
} else {
  const out={game:g.game,policy:islands?'Immediate utility only':'Home criteria then scope and verb',
    sample:'Seeds 5 to 20. One uniform legal player rollout per seed.',
    all:evaluate(sample),V:evaluate(sample.filter(e=>e.actor==='V')),W:evaluate(sample.filter(e=>e.actor==='W'))};
  console.log(JSON.stringify(out,null,2));
}
