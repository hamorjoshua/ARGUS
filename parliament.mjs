import {initial,step,seats,orders,guildHalls,verdict,targets,horizon} from './tools/balance/game.mjs';
import {opening,leaders,mandates,danger,crossing} from './tools/balance/halls.mjs';

const el=id=>document.getElementById(id);
const sites='ABCDEFGHIJKL', guilds='PQRS', slates='UVW–';
let seed,board,history,worker,move;

function start(number,lastCrossing=false){
  el('setup').close();
  worker?.terminate();
  worker=new Worker('./tools/balance/deal-worker.mjs',{type:'module'});
  el('game').inert=true;
  el('status').hidden=false;
  el('status').textContent='Checking layout '+number+'…';
  worker.onerror=()=>{el('game').inert=false;el('status').textContent='Verification failed. Try another layout.';};
  worker.onmessage=({data})=>{
    el('game').inert=false;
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
  current=false;
  const options=orders(history.at(-1));
  const boat=x=>sites.includes(x[0]);
  const button=(x,text,selected,kind)=>`<button data-m="${x}" aria-pressed="${selected}"
    ${kind?'data-kind="'+kind+'"':'class="'+text+'"'}>${text}</button>`;
  const types=['..',options.find(x=>x!=='..'&&!boat(x)),options.find(boat)];
  const active=m==='..'?0:boat(m)?2:1;
  let buttons='<div>'+types.map((x,i)=>{
    const title=['Wait','Pledge','Boat'][i];
    return x?button(x,title,i===active,title.toLowerCase()):'';
  }).join('')+'</div>';
  if(m!=='..'&&!boat(m)){
    const routes=options.filter(x=>x!=='..'&&!boat(x));
    const origins=[...new Set(routes.map(x=>x[0]))].sort();
    buttons+='<div>From '+origins.map(a=>button(routes.find(x=>x[0]===a),a,a===m[0])).join('')+'</div>'+
      '<div>To '+routes.filter(x=>x[0]===m[0]).map(x=>button(x,x[1],x===m)).join('')+'</div>';
  }
  if(boat(m)){
    const routes=options.filter(boat);
    const select=(id,values,value)=>`<label>${id} <select id="${id}">${values.map(x=>
      `<option ${x===value?'selected':''} value="${x}">${islands[sites.indexOf(x)]}</option>`).join('')}</select></label>`;
    buttons+='<div>'+select('From',[...new Set(routes.map(x=>x[0]))].sort(),m[0])+
      select('To',routes.filter(x=>x[0]===m[0]).map(x=>x[1]),m[1])+'</div>';
  }
  const focused=document.activeElement;
  const selectId=focused.tagName==='SELECT'?focused.id:null;
  const picked=focused.dataset.m;
  el('move').innerHTML=buttons;
  if(selectId)el(selectId)?.focus({preventScroll:true});
  if(picked)el('move').querySelector('[data-m="'+picked+'"]')?.focus({preventScroll:true});
  preview();
}
el('move').onclick=e=>{if(e.target.dataset.m)choose(e.target.dataset.m);};

function label(m){
  if(m==='..')return 'Wait';
  const type=sites.includes(m[0])?'Boat':'Pledge';
  return type+' · '+m[0]+' → '+m[1];
}

const islands=['Alder','Birch','Cairn','Drift','Eider','Fell','Grey','Haven','Inch','Jetty','Keel','Lantern'];
const trades=['Salters','Weavers','Miners','Pilots'];
let current=false;

function from(origin){
  const routes=orders(history.at(-1));
  const route=routes.find(m=>m[0]===origin);
  if(route)choose(route);
}
el('move').onchange=e=>{
  if(e.target.id==='From')from(e.target.value);
  if(e.target.id==='To')choose(move[0]+e.target.value);
};
el('map').onclick=e=>{
  const site=e.target.closest('[data-site]')?.dataset.site;
  if(!site)return;
  const route=move[0]+site;
  if(orders(history.at(-1)).includes(route))choose(route);
  else from(site);
  el('map').querySelector('[data-site="'+site+'"]')?.focus({preventScroll:true});
};

function lane(state,i,offset,route){
  const edge=sites[i]+sites[i+offset];
  const active=route?.edge===edge;
  const type=active?'boat':state.edges.includes(edge)?'open':'ice';
  return `<i aria-hidden="true" class="lane ${offset===4?'south':'east'} ${type}"></i>`;
}

function drawMap(state,route,finished=false){
  const owners=seats(state), halls=guildHalls(state), top=leaders(state);
  const before=history.at(-1);
  const options=finished?[]:orders(before);
  el('caption').textContent=(finished?'Final':current?'Current':'After reply')+' · '+state.edges.length+' open strait'+(state.edges.length===1?'':'s');
  el('compare').textContent=current?'Preview':'Current';
  el('map').innerHTML=state.n.map((population,i)=>{
    const site=sites[i], owner=slates[owners[i]];
    const resident=[...guilds].filter((_,j)=>halls[j]===i);
    const ties=top.filter(x=>x.sites.length>1&&x.sites.includes(i)).map(x=>x.guild);
    const cubes=population.map((n,j)=>`<span class="${guilds[j]}${n?'':' empty'}">${n}</span>`).join('');
    const roofs=resident.map(g=>`<b class="${g}">${g}</b>`).join('');
    const badge=roofs+(ties.length?' Tie '+ties.join(''):'');
    const source=site===route?.origin, dest=site===route?.dest;
    const available=options.some(m=>m[0]===site||m===move[0]+site);
    const description=[site,islands[i],owner==='–'?'vacant':owner,...population.map((n,j)=>n+' '+trades[j]),
      ...resident.map(g=>g+' hall'),...ties.map(g=>g+' tied')].join(', ');
    return `<div class="berth">
      ${i%4===3?'':lane(state,i,1,route)}${i>=8?'':lane(state,i,4,route)}
      <button class="island party${owners[i]} ${source?'source':dest?'dest':''}" data-site="${site}"
        aria-label="${description}" ${available?'':'disabled'}>
        <span class="coast"><span class="flag">${owner}</span>${islands[i]}</span>
        <span class="people">${cubes}</span>
        <span class="hall">${badge}</span>
      </button></div>`;
  }).join('');
  el('mandates').innerHTML=mandates(state).map(r=>
    `<div>${r.row} · ${r.count} seat${r.count===1?'':'s'}<b>${r.status==='Held'?'✓ Hall held':r.status==='Unheld'?'Hall unheld':r.status}</b></div>`).join('');
  const cap=state.freeze[0];
  el('ledger').innerHTML=`<div class="line"><b>Pledges · You / V / W</b>
    <span>${cap?'U cap '+cap.origin+' '+cap.limit+' through '+cap.through:'U · You / V · Civic / W · League'}</span></div>
    <div class="guilds">${[...guilds].map((g,j)=>`<div class="${g}"><b>${g} ${trades[j]}</b>
      <small>Lead · ${slates[state.a[j]]}</small>${state.bids.map(b=>b[j]).join(' / ')}</div>`).join('')}</div>`;
}

function preview(){
  const state=history.at(-1), period=history.length;
  let reply;
  const after=step(state,move,period,board,e=>{reply=e;});
  const wait=step(state,'..',period,board);
  const rows=mandates(after), route=crossing(state,after);
  const auto=crossing(state,wait);
  drawMap(current?state:after,current?null:route);
  const blocked=rows.filter(r=>r.status==='Impossible').map(r=>r.row.toLowerCase());
  const risk=danger(after,period,board);
  const initialRisk=move==='..'?risk:danger(wait,period,board);
  const hallCount=s=>mandates(s).filter(r=>r.status==='Held').length;
  el('wait').innerHTML=`<b>If you wait</b> · ${auto?'Packet '+auto.text:'Straits closed'} · ${hallCount(wait)}/3 hall rows.`+
    (initialRisk.length&&state.edges.length?' <span>Cannot win with automatic boats alone. At risk · '+initialRisk.join(' and ')+'.</span>':'');
  let warning='';
  if(blocked.length){
    const alternative=state.edges.length&&orders(state).some(m=>
      mandates(step(state,m,period,board)).every(r=>r.status!=='Impossible'));
    warning='Cannot win. No hall in the '+blocked.join(' or ')+' row after closure. '+
      (alternative?'Change the crossing.':'Undo an earlier crossing. Pledges cannot create a hall.');
  }else if(risk.length&&risk.join()!==initialRisk.join()){
    warning='Direct another boat before closure to protect '+risk.join(' and ')+'.';
  }
  el('risk').textContent=warning;
  const response=reply.action==='..'?'waits':'pledges '+reply.action[0]+' → '+reply.action[1];
  const vote=period%4===0;
  const metrics=s=>[vote?'+'+(s.score[0]-state.score[0]):seats(s).filter(x=>x===0).length,hallCount(s)+' / 3',s.edges.length];
  const base=metrics(wait);
  el('selection').textContent=label(move);
  el('map').dataset.guild=guilds.includes(move[0])?move[1]:'';
  el('forecast').innerHTML=`<p>${route&&move!=='..'?'Packet '+route.text+' · ':''}${reply.actor} ${response}.${vote?' Vote · '+points(after):''}</p>
    <div class="stats">${metrics(after).map((v,i)=>`<div>${[vote?'Vote points':'Your seats','Hall rows','Straits'][i]}
      <b>${v}</b>${move==='..'?'':'Wait · '+base[i]}</div>`).join('')}</div>`;
  el('record').innerHTML='<b>After this order and reply</b>'+rows.map(r=>
    `<p>${r.row} · ${r.count} seat${r.count===1?'':'s'} · ${r.status} · ${r.locations.join(', ')||'No site'}</p>`).join('')+
    (route?'Crossing · '+route.text:'All straits closed.');
  el('commit').textContent=blocked.length?'Play anyway':'Sign period '+period;
}

function points(state){
  return state.score.map((n,i)=>['You','V','W'][i]+' '+n).join(' · ');
}

function render(){
  const state=history.at(-1);
  const finished=history.length>horizon;
  const period=finished?'Final vote':'Period '+history.length+' / '+horizon;
  el('settings').textContent='Seed '+seed;
  el('period').textContent=period+(history.length%4===0?' · Vote':'');
  el('points').textContent=points(state);
  el('reopen').hidden=!finished;
  el('compare').hidden=finished;
  el('undo').disabled=history.length===1;
  el('order').hidden=finished;
  el('commit').hidden=finished;
  el('finish').textContent='';
  if(finished){
    el('map').dataset.guild='';
    drawMap(state,null,true);
    el('record').textContent='Final vote · '+points(state);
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
el('undo').onclick=el('reopen').onclick=()=>{
  history.pop();
  render();
};
el('deal').onsubmit=event=>{
  event.preventDefault();
  start(el('seed').valueAsNumber);
};
el('compare').onclick=()=>{current=!current;preview();};
el('settings').onclick=()=>el('setup').showModal();
el('close').onclick=()=>el('setup').close();
el('lesson').onclick=()=>start(195,true);

el('start').disabled=false;
start(195);
