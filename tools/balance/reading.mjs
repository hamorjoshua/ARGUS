// Two consistent motives, two observed decisions and a third choice. All
// comparisons start at the exact same state, including the player's order.
import * as g from './game.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const options={
  MIDAS:['incumbent','V chooses within the earliest district and seals a building if possible.','When both would finish or neither would, take a rival’s building and pay the fee.','When both would finish or neither would, keep building under V’s own name and save the fee.'],
  ARGUS:['challenge','V looks one transfer beyond the immediate vote.','Build the strongest delegation for V.','Widen the gap against the strongest opponent, even at a cost to V.'],
  THEMIS:['staff','North resolves home flooding, home water, city flooding and the reserve first.','Release spare crews when the urgent work is done.','Keep as many crews on call as possible when the urgent work is done.']
};
const [alternative,rule,normal,other]=options[g.game];
const verbs={L:'Levy',T:'Transfer',R:'Relief'};
function describe(e,z){
  if(g.game==='MIDAS'){
    if(e.index<0)return null;
    const stack=e.before.stacks[e.index],top=stack.at(-1),height=z.heights[e.index];
    const fee=top==='V'?'no fee':'pay '+top;
    return {label:e.project+' · '+top+' holds '+stack.length+'/'+height,
      impact:(stack.length+1===height?'Seal under V':'Leave open under V')+', '+fee+'.'};
  }
  if(g.game==='THEMIS'){
    const m=e.action;
    return {label:verbs[m[0]]+' × '+m[1],impact:'South inherits '+m+' and can call '+m[1]+
      ' shift'+(m[1]==='1'?'':'s')+'. Water '+e.actual.pressure.join(' · ')+'. Reserve '+e.actual.reserve+'.'};
  }
  const gain=e.threats.find(x=>x.first===e.action).gained;
  const s=e.before,b=s.bids[1].slice();
  if(e.action!=='..'){b['PQRS'.indexOf(e.action[0])]--;b['PQRS'.indexOf(e.action[1])]++;}
  const count=p=>e.actual.seats.filter(x=>x===p).length;
  return {label:e.action==='..'?'Wait':e.action[0]+' → '+e.action[1],
    impact:'V pledges P/Q/R/S '+b.join('/')+'. Seats U/V/W '+[0,1,2].map(count).join('/')+
      '. If unanswered, '+(e.followUp==='..'?'no stronger second move':e.followUp+(gain?' could take '+gain:''))+'.'};
}
function pair(s,t,m,z){
  const seen=[];
  const states=[z,{...z,mandate:alternative}].map((config,i)=>g.step(s,m,t,config,e=>{
    if((e.actor??e.rival)!=='V')return;
    const b=e.before;
    const context=g.game==='MIDAS'?'V has '+b.cash[1]+' funds.':g.game==='THEMIS'?
      'North inherits '+b.old+' and '+b.recent+'. Available shifts '+b.ceiling+'.':
      'Points U/V/W '+b.score.join('/')+'. V pledges P/Q/R/S '+b.bids[1].join('/')+'.';
    seen[i]={context,...describe(e,z)};
  }));
  if(!seen[0]?.label||!seen[1]?.label||seen[0].label===seen[1].label)return {states};
  return {states,caseData:{t,context:seen[0].context,options:seen.map(({label,impact})=>({label,impact}))}};
}
export function generate(){
  const deck=[];
  for(const profile of [0,1]){
    let trial;
    for(let seed=profile;seed<400&&!trial;seed+=2){
      const z=g.scenario(seed),events=[],orders=[];
      let s=g.initial(z);
      for(let t=1;t<=g.horizon&&!s.lost;t++){
        const legal=g.orders(s,t,z);
        const favorite=g.references[seed%g.references.length][t-1];
        const m=legal.includes(favorite)?favorite:legal[(seed+17*t)%legal.length];
        const {states,caseData}=pair(s,t,m,z);
        orders.push(m);
        if(caseData)events.push(caseData);
        if(events.length===3){trial={seed,profile,orders,events};break;}
        s=states[profile];
      }
    }
    if(!trial)throw Error('Missing example '+profile);
    deck.push(trial);
  }
  return {game:g.game,version:g.rulesVersion,rule,motives:[normal,other],deck};
}
export function render(data){
  const lines=['# '+g.game+' · Reading a rival',
    'Give a participant **one** case. Alternate cases across people. Cover the key. These are selected moments of disagreement from one campaign per case. Both replies are legal. The rival keeps the same objective throughout a case.',
    rule,'The rival may follow either motive.','- '+normal+'\n- '+other,
    'Read the first two decisions. For the third, name the motive, predict the reply and say which of your own orders you would reconsider. Record confidence from 1 to 5 before revealing the key.'];
  const key=['## Facilitator key','Ask which earlier choice changed the forecast. Score motive, move and consequence separately. An accurate guess alone does not demonstrate that someone inferred the motive.'];
  for(const [n,x] of data.deck.entries()){
    const title='Case '+(n+1);
    lines.push('## '+title);
    const order=(n+x.seed+1)%2;
    for(const [i,e] of x.events.entries()){
      const list=(order+i)%2?[1,0]:[0,1];
      lines.push('**Turn '+e.t+'** · '+e.context,
        list.map((id,k)=>'- **'+'AB'[k]+'** · '+e.options[id].label+' — '+e.options[id].impact).join('\n'),
        i<2?'Observed choice **'+'AB'[list.indexOf(x.profile)]+'**.':'Which choice will the rival make?');
      if(i===2)key.push('### '+title,data.motives[x.profile]+' **'+'AB'[list.indexOf(x.profile)]+'** · '+e.options[x.profile].impact,
        'Seed '+x.seed+' · '+(x.profile?alternative:'standard')+' · Orders `'+x.orders.join(' ')+'`');
    }
  }
  return lines.concat(key).join('\n\n')+'\n';
}
export function page(decks){
  const template=readFileSync(new URL('./reading.html',import.meta.url),'utf8');
  return template.replace('%%DECKS%%',()=>JSON.stringify(decks).replaceAll('<','\\u003c'));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const data=generate();
  writeFileSync(new URL('../../rival.html',import.meta.url),page([data]));
  writeFileSync(new URL('../../READING.md',import.meta.url),render(data));
  writeFileSync(new URL('../../docs/balance/'+g.game+'-reading.json',import.meta.url),JSON.stringify(data,null,2)+'\n');
}
