import {initial,step,seats,orders,guildHalls,verdict,targets,horizon} from './tools/balance/game.mjs';
import {dealAssembly,mandates} from './tools/balance/assembly.mjs';

const el=id=>document.getElementById(id);
const sites='ABCDEFGHIJKL', guilds='PQRS', slates='UVW–';
const move=el('move');
let catalogue,seed,board,history;

function start(number,lastCrossing=false){
  try {
    const scenario=dealAssembly(number,catalogue);
    const states=[initial(scenario)];
    if(lastCrossing){
      const opening=catalogue.routes[number].orders.split(' ').slice(0,16);
      for(const m of opening)states.push(step(states.at(-1),m,states.length,scenario));
    }
    seed=number;
    board=scenario;
    history=states;
    el('seed').value=number;
    el('game').hidden=false;
    el('status').hidden=true;
    render();
  } catch(error) {
    el('status').hidden=false;
    el('status').textContent='Could not verify this layout. '+error.message;
  }
}

function label(m){
  if(m==='..')return 'Wait';
  const type=sites.includes(m[0])?'Boat':'Pledge';
  return type+' · '+m[0]+' → '+m[1];
}

function drawMap(state){
  const owners=seats(state);
  const halls=guildHalls(state);
  el('map').innerHTML=state.n.map((population,i)=>{
    const resident=[...guilds].filter((_,j)=>halls[j]===i);
    return '<div class="island'+(owners[i]===0?' mine':'')+'">'+
      '<div class="spread"><b>'+sites[i]+'</b>'+slates[owners[i]]+'</div>'+
      '<div class="people">'+population.join(' ')+'</div>'+
      '<span class="hall">'+(resident.length?'Hall '+resident.join(' '):'')+'</span></div>';
  }).join('');
  el('ledger').innerHTML=[...guilds].map((guild,j)=>{
    const cap=state.freeze[0];
    const limit=cap?.origin===guild?'<small>U cap '+cap.limit+'</small>':'';
    return '<div><b>'+guild+' · '+slates[state.a[j]]+'</b>'+
      state.bids.map(b=>b[j]).join(' / ')+limit+'</div>';
  }).join('');
}

function preview(){
  const state=history.at(-1);
  let reply;
  const after=step(state,move.value,history.length,board,e=>{reply=e;});
  const halls=guildHalls(after);
  const forecast=mandates(after);
  const message=[];
  const edge=state.edges.find(e=>!after.edges.includes(e));
  if(edge){
    const [a,b]=edge;
    const origin=[a,b].find(site=>{
      const i=sites.indexOf(site);
      return state.n[i].some((v,j)=>v>after.n[i][j]);
    });
    if(origin)message.push('Boat '+origin+' → '+(origin===a?b:a));
    else message.push(edge+' closes empty');
  }
  const response=reply.action==='..'?'waits':'moves '+reply.action[0]+' → '+reply.action[1];
  message.push(reply.actor+' '+response);
  if(reply.threat>=0)message.push('challenging '+slates[reply.threat]);
  const locations=halls.map((site,j)=>guilds[j]+(site===null?' tied':' at '+sites[site])).join(' · ');
  const blocked=forecast.filter(r=>r.status==='Impossible').map(r=>r.row.toLowerCase());
  let advice='Undo to period 17 to change the crossing.';
  if(blocked.length && state.edges.length){
    const alternative=orders(state).some(order=>{
      const closed=step(state,order,history.length,board);
      return mandates(closed).every(r=>r.status!=='Impossible');
    });
    advice=alternative?'Change the order before confirming.':'No final order saves every row. Undo an earlier crossing.';
  }
  const warning=blocked.length
    ? '<strong>Cannot win. No hall in the '+blocked.join(' or ')+' row after the last crossing. Pledges cannot create a hall. '+
      advice+'</strong>':'';
  const review=history.length%4===0?'<br>Vote · '+points(after):'';
  const table='<table><caption>After this order and reply</caption>'+
    '<thead><tr><th>Row</th><th>U seats</th><th>Hall seat</th></tr></thead><tbody>'+
    forecast.map(r=>'<tr><th scope="row">'+r.row+'</th><td>'+r.count+' / 4</td>'+
      '<td class="'+r.status.toLowerCase().replace(' ','-')+'">'+r.status+
      (r.locations.length?' · '+r.locations.join(', '):'')+'</td></tr>').join('')+'</tbody></table>';
  el('forecast').innerHTML=warning+message.join(' · ')+review+table+locations;
  el('commit').textContent=blocked.length?'Play anyway':'Confirm';
}

function points(state){
  return state.score.map((n,i)=>slates[i]+' '+n).join(' · ');
}

function render(){
  const state=history.at(-1);
  const finished=history.length>horizon;
  const period=finished?'Final vote':'Period '+history.length+' / '+horizon;
  el('period').textContent='Seed '+seed+' · '+period;
  el('points').textContent=points(state);
  drawMap(state);
  el('undo').disabled=history.length===1;
  el('order').hidden=finished;
  el('commit').hidden=finished;
  el('finish').textContent='';
  if(finished){
    const result=verdict(state);
    const reasons=[];
    if(state.score[0]<targets.standard)reasons.push('Below '+targets.standard+' points.');
    if(state.score[0]<=Math.max(...state.score.slice(1)))reasons.push('U must lead outright.');
    if(result.rows.some(n=>n<2))reasons.push('Need two seats in each row.');
    for(const r of mandates(state)){
      if(r.status==='Impossible')reasons.push(r.row+' row has no hall. Undo to period 17 to change the crossing.');
      if(r.status==='Unheld')reasons.push(r.row+' hall seat unheld ('+r.locations.join(', ')+').');
    }
    el('finish').textContent=(result.win?'Standard won. All three hall mandates secured.':'Standard missed. '+reasons.join(' '))+
      ' Seats by row · '+result.rows.join(' / ')+'.';
    return;
  }
  move.replaceChildren(...orders(state).map(m=>new Option(label(m),m)));
  preview();
}

move.onchange=preview;
el('commit').onclick=()=>{
  history.push(step(history.at(-1),move.value,history.length,board));
  render();
};
el('undo').onclick=()=>{
  history.pop();
  render();
};
el('deal').onsubmit=event=>{
  event.preventDefault();
  start(el('seed').valueAsNumber);
};
el('lesson').onclick=()=>start(195,true);

try {
  catalogue=await fetch('./docs/balance/ARGUS-assembly.json').then(response=>response.json());
  el('start').disabled=false;
  start(195,true);
} catch {
  el('status').textContent='Could not load the Assembly catalogue. Serve the checkout over HTTP and reload.';
}
