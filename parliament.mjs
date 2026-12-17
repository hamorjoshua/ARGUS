import {initial,step,seats,orders,guildHalls,verdict,targets,horizon} from './tools/balance/game.mjs';
import {opening,leaders,mandates,danger} from './tools/balance/halls.mjs';

const el=id=>document.getElementById(id);
const sites='ABCDEFGHIJKL', guilds='PQRS', slates='UVW–';
let seed,board,history,worker,move;

function start(number,lastCrossing=false){
  worker?.terminate();
  worker=new Worker('./tools/balance/deal-worker.mjs',{type:'module'});
  el('status').hidden=false;
  el('status').textContent='Checking layout '+number+'…';
  worker.onerror=()=>{el('status').textContent='Verification failed. Try another layout.';};
  worker.onmessage=({data})=>{
    if(data.error){
      el('status').textContent=data.error;
      return;
    }
    seed=number;
    board=data.board;
    history=[initial(board)];
    if(lastCrossing)for(const m of opening)history.push(step(history.at(-1),m,history.length,board));
    el('seed').value=number;
    el('game').hidden=false;
    el('status').hidden=true;
    render();
  };
  worker.postMessage(number);
}

function choose(m){
  move=m;
  const options=orders(history.at(-1));
  const boat=x=>sites.includes(x[0]);
  const button=(x,text,selected)=>'<button data-m="'+x+'" aria-pressed="'+selected+'">'+text+'</button>';
  const types=['..',options.find(x=>x!=='..'&&!boat(x)),options.find(boat)];
  let buttons='<div>'+types.map((x,i)=>x?button(x,['Wait','Pledge','Boat'][i],m==='..'?i===0:i===(boat(m)?2:1)):'').join('')+'</div>';
  if(m!=='..'){
    const routes=options.filter(x=>x!=='..'&&boat(x)===boat(m));
    const origins=[...new Set(routes.map(x=>x[0]))].sort();
    buttons+='<div>From '+origins.map(a=>button(routes.find(x=>x[0]===a),a,a===m[0])).join('')+'</div>'+
      '<div>To '+routes.filter(x=>x[0]===m[0]).map(x=>button(x,x[1],x===m)).join('')+'</div>';
  }
  el('move').innerHTML=buttons;
  preview();
}
el('move').onclick=e=>{if(e.target.dataset.m)choose(e.target.dataset.m);};

function label(m){
  if(m==='..')return 'Wait';
  const type=sites.includes(m[0])?'Boat':'Pledge';
  return type+' · '+m[0]+' → '+m[1];
}

function drawMap(state){
  const owners=seats(state);
  const halls=guildHalls(state), top=leaders(state), rows=mandates(state);
  const risk=danger(state,history.length-1,board);
  el('risk').textContent=risk.length?'Cannot win '+(state.edges.length?'with automatic boats alone. Direct a boat before closure to protect ':'without a hall. Undo a crossing to restore ')+risk.join(' and ')+'.':'';
  el('map').innerHTML=state.n.map((population,i)=>{
    const resident=[...guilds].filter((_,j)=>halls[j]===i);
    const ties=top.filter(x=>x.sites.length>1&&x.sites.includes(i)).map(x=>x.guild);
    const row=rows[Math.floor(i/4)];
    const header=i%4?'':'<div class="maprow">'+row.row+' · '+row.count+' seats (need 2) · Hall '+row.status.toLowerCase()+'</div>';
    return header+'<div class="island'+(owners[i]===0?' mine':'')+'">'+
      '<div class="spread"><b>'+sites[i]+'</b>'+slates[owners[i]]+'</div>'+
      '<div class="people">'+population.join(' ')+'</div>'+
      '<span class="hall">'+(resident.length?'Hall '+resident.join(' '):'')+(ties.length?'<br>Tie '+ties.join(' '):'')+'</span></div>';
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
  const after=step(state,move,history.length,board,e=>{reply=e;});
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
  const risk=danger(after,history.length,board);
  el('risk').hidden=sites.includes(move[0])&&risk.length===0;
  const warning=blocked.length
    ? '<strong>Cannot win. No hall in the '+blocked.join(' or ')+' row after the last crossing. Pledges cannot create a hall. '+
      advice+'</strong>':risk.length?'<strong>Cannot win if you leave the remaining crossings automatic. At risk · '+risk.join(' and ')+'.</strong>':'';
  const review=history.length%4===0?'<br>Vote · '+points(after):'';
  const table='<table><caption>After this order and reply</caption>'+
    '<thead><tr><th>Row</th><th>U seats</th><th>Hall seat</th></tr></thead><tbody>'+
    forecast.map(r=>'<tr><th scope="row">'+r.row+'</th><td>'+r.count+' / 4</td>'+
      '<td class="'+r.status.toLowerCase().replace(' ','-')+'">'+r.status+
      (r.locations.length?' · '+r.locations.join(', '):'')+'</td></tr>').join('')+'</tbody></table>';
  el('forecast').innerHTML=warning+(sites.includes(move[0])?'':label(move)+' · ')+message.join(' · ')+review+table+locations;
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
  el('risk').hidden=false;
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
  choose('..');
}

el('commit').onclick=()=>{
  history.push(step(history.at(-1),move,history.length,board));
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

el('start').disabled=false;
start(195);
