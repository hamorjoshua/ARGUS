import {readFileSync} from 'node:fs';
import {catalogSize,guildHalls,hallRows,horizon,initial,orders,step,verdict} from './game.mjs';
import {dealAssembly} from './assembly.mjs';
import {replay} from './search.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../../docs/balance/ARGUS-'+name+'.json',import.meta.url)));
const catalogue=read('assembly');
const original=read('automatic').rows;
const pledges=read('pledges');
const winners=new Map(pledges.wins.map(row=>[row.seed,row.orders.split(' ')]));
const unknown=new Set(pledges.unresolved);
if(catalogue.routes.length!==catalogSize || original.length!==catalogSize)throw Error('Incomplete catalogue');

const totals={verified:0,steeringRequired:0,automaticWitnesses:0,unresolved:0};
const oldFinishes={tested:0,withHallsOnly:0,withHallsAndChallenge:0};
const quiet={ordinary:0,challenge:0,both:0};

function coast(afterCrossing,z){
  let s=afterCrossing;
  for(let t=18;t<=horizon;t++)s=step(s,'..',t,z);
  return verdict(s).win;
}

for(let seed=0;seed<catalogSize;seed++){
  const z=dealAssembly(seed,catalogue);
  const ordinary={...z,contest:false};
  totals.verified++;
  // Auto migration reads populations and open straits only. Every possible
  // sequence of pledges and waits therefore has this exact final geography.
  let automatic=initial(z);
  for(let t=1;automatic.edges.length;t++)automatic=step(automatic,'..',t,z);
  const accessible=hallRows(guildHalls(automatic)).every(Boolean);
  if(!accessible)totals.steeringRequired++;

  const plan=catalogue.routes[seed].orders.split(' ');
  if(winners.has(seed)){
    const proof=winners.get(seed);
    if(!accessible || unknown.has(seed) || proof.some(m=>/^[A-L]/.test(m)) || !replay(proof,z).win)
      throw Error('Invalid pledge-only proof for '+seed);
    totals.automaticWitnesses++;
  }else if(unknown.has(seed)){
    if(!accessible)throw Error('Missing hall on unresolved seed '+seed);
    totals.unresolved++;
  }else if(accessible)throw Error('Unclassified layout '+seed);
  // Exhaust every legal last order after the recorded 16-period prefix.
  // Both rivals face exactly the same positions when the last week starts.
  let prefix=initial(z);
  for(let t=1;t<=16;t++)prefix=step(prefix,plan[t-1],t,z);
  let normalWin=false, challengeWin=false;
  for(const move of orders(prefix)){
    const closed=step(prefix,move,17,z);
    if(!hallRows(guildHalls(closed)).every(Boolean))continue;
    if(coast(closed,ordinary))normalWin=true;
    if(coast(closed,z))challengeWin=true;
  }
  if(normalWin)quiet.ordinary++;
  if(challengeWin)quiet.challenge++;
  if(normalWin && challengeWin)quiet.both++;

  // Compare the same published quiet routes under each treatment. These
  // counts measure survival of fixed plans, not all possible quiet wins.
  const row=original[seed];
  if(row.seed!==seed)throw Error('Mismatched quiet route');
  if(row.coast){
    const oldPlan=row.coast.plan.split(' ');
    oldFinishes.tested++;
    if(replay(oldPlan,ordinary).win)oldFinishes.withHallsOnly++;
    if(replay(oldPlan,z).win)oldFinishes.withHallsAndChallenge++;
  }
}
if(pledges.excluded!==totals.steeringRequired || pledges.wins.length!==totals.automaticWitnesses ||
   pledges.unresolved.length!==totals.unresolved || pledges.rules!==catalogue.rules)
  throw Error('Wrong pledge-only catalogue');
console.log({totals,oldFinishes,quiet});
