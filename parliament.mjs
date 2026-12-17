import {drag,play} from './interaction.mjs';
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

function label(m){
  if(m==='..')return 'Wait';
  const type=sites.includes(m[0])?'Boat':'Pledge';
  return type+' · '+m[0]+' → '+m[1];
}

const islands=['Alder','Birch','Cairn','Drift','Eider','Fell','Grey','Haven','Inch','Jetty','Keel','Lantern'];
const trades=['Salters','Weavers','Miners','Pilots'];
let current=false;

let pending='';
function choose(m){
  pending='';
  current=false;
  move=m;
  preview();
}
function touch(token){
  if(history.length>horizon)return;
  const legal=orders(history.at(-1));
  if(pending&&legal.includes(pending+token))choose(pending+token);
  else if(token===pending)choose('..');
  else if(legal.some(m=>m[0]===token)){
    pending=token;
    move='..';
    current=true;
    preview();
  }
  document.querySelector('[data-token="'+token+'"]')?.focus({preventScroll:true});
}
for(const id of ['map','ledger'])el(id).onclick=e=>{
  const b=e.target.closest('[data-token]');
  if(b)touch(b.dataset.token);
};
drag('[data-token]','[data-token]',b=>b.dataset.token,(from,to)=>{
  if(history.length>horizon)return;
  const m=from.dataset.token+to.dataset.token;
  if(orders(history.at(-1)).includes(m))choose(m);
});
el('wait').onclick=()=>choose('..');

function lane(state,i,offset,route,auto){
  const edge=sites[i]+sites[i+offset];
  const active=route?.edge===edge,ghost=auto?.edge===edge;
  const ice=!state.edges.includes(edge);
  return `<i aria-hidden="true" class="lane ${offset===4?'south':'east'} ${active?'chosen':''} ${ice?'ice':''}">
    ${ghost?'<i class="ship phantom"></i>':''}
    ${active&&sites.includes(move[0])?'<i class="ship"></i>':''}</i>`;
}
function drawMap(state,route,finished=false,auto=null){
  const owners=seats(state),halls=guildHalls(state),top=leaders(state);
  const before=history.at(-1);
  const options=finished?[]:orders(before);
  const token=x=>{
    const enabled=options.some(m=>m.includes(x)),target=!!pending&&options.includes(pending+x);
    return `data-token="${x}" aria-pressed="${pending?x===pending:move.includes(x)}"
      ${enabled?'':'disabled'} ${target?'data-target':''}`;
  };
  el('caption').textContent=(finished?'Final':current?'Current':'After reply')+' · '+state.edges.length+' straits left';
  el('compare').textContent=current?'Preview':'Current';
  el('map').style.setProperty('--frost',(17-state.edges.length)*1.9+'px');
  el('map').innerHTML=state.n.map((population,i)=>{
    const site=sites[i],owner=slates[owners[i]];
    const resident=[...guilds].filter((_,j)=>halls[j]===i);
    const ties=top.filter(x=>x.sites.length>1&&x.sites.includes(i)).map(x=>x.guild);
    const figures=population.map((n,j)=>{
      const moving=auto?.origin===site&&before.n[i][j]>0;
      const ghosts=moving&&n<before.n[i][j]?1:0;
      const pawns=Array.from({length:n+ghosts},(_,k)=>
        `<i class="pawn ${moving&&!k?'outlined':''} ${ghosts&&!k?'gone':''}"></i>`).join('');
      return `<span class="${guilds[j]}">${pawns}</span>`;
    }).join('');
    const badge=resident.map(g=>`<b class="${g}">${g}</b>`).join('')+(ties.length?' ='+ties.join(''):'');
    const description=[site,islands[i],owner==='–'?'vacant':owner,...population.map((n,j)=>n+' '+trades[j]),
      ...resident.map(g=>g+' hall'),...ties.map(g=>g+' tied')].join(', ');
    return `<div class="berth">
      ${i%4===3?'':lane(before,i,1,route,auto)}${i>=8?'':lane(before,i,4,route,auto)}
      <button class="island party${owners[i]}" data-site="${site}" ${token(site)}
        title="${description}" aria-label="${description}" style="--x:${i%3*50}%;--y:${resident.length?50:0}%">
        <span class="coast"><b class="flag">${owner}</b>${islands[i]}</span>
        <span class="people ${population.reduce((a,b)=>a+b,0)>7?'crowd':''}">${figures}</span><span class="hall">${badge}</span>
      </button></div>`;
  }).join('');
  el('mandates').innerHTML=mandates(state).map((r,i)=>{
    const chairs=owners.slice(i*4,i*4+4).map((p,j)=>
      `<i class="chair party${p} ${halls.includes(i*4+j)?'roof':''}">${slates[p]}</i>`).join('');
    return `<div><b>${r.row}</b><div>${chairs}</div><span>${r.count} seat${r.count===1?'':'s'} · ${r.status==='Held'?'✓ Hall':r.status==='Unheld'?'No hall':r.status}</span></div>`;
  }).join('');
  el('ledger').innerHTML=`<h2>Guilds <small>${finished?'Final pledges':'Tap or drag between ropes'}</small></h2>
    <div class="guilds">${[...guilds].map((g,j)=>{
      const knots=state.bids.map((b,k)=>`<i class="party${k}">${slates[k]} ${b[j]}</i>`).join('');
      return `<button class="${g}" ${token(g)} aria-label="${g} ${trades[j]}, leads ${slates[state.a[j]]}, pledges U V W ${state.bids.map(b=>b[j]).join(' ')}">
        <b>${g} ${trades[j]}</b><span>${knots}</span>
        <strong>${state.freeze[0]?.origin===g?'<i class="clamp"></i>':''}${slates[state.a[j]]}</strong></button>`;
    }).join('')}</div>`;
}
function preview(){
  const state=history.at(-1), period=history.length;
  let reply;
  const after=step(state,move,period,board,e=>{reply=e;});
  const wait=step(state,'..',period,board);
  const rows=mandates(after), route=crossing(state,after);
  const auto=crossing(state,wait);
  drawMap(current?state:after,route,false,auto);
  const blocked=rows.filter(r=>r.status==='Impossible').map(r=>r.row.toLowerCase());
  const risk=danger(after,period,board);
  const initialRisk=move==='..'?risk:danger(wait,period,board);
  const hallCount=s=>mandates(s).filter(r=>r.status==='Held').length;
  const fallback=`<b>If you wait</b> · ${auto?'Packet '+auto.text:'Straits closed'} · ${hallCount(wait)}/3 hall rows.`+
    (initialRisk.length&&state.edges.length?' <span>Cannot win with automatic boats alone. At risk · '+initialRisk.join(' and ')+'.</span>':'');
  let warning='';
  if(blocked.length){
    const alternative=state.edges.length&&orders(state).some(m=>
      mandates(step(state,m,period,board)).every(r=>r.status!=='Impossible'));
    warning='Cannot win. No hall in the '+blocked.join(' or ')+' row after closure. '+
      (alternative?'Change the crossing.':'Undo an earlier crossing. Pledges cannot create a hall.');
  }else if(risk.length){
    warning='Cannot win with automatic boats alone. Protect '+risk.join(' and ')+'.';
  }
  el('risk').textContent=warning;
  const response=reply.action==='..'?'waits':'pledges '+reply.action[0]+' → '+reply.action[1];
  const vote=period%4===0;
  el('selection').textContent=pending?(sites.includes(pending)?'Sail from ':'Pledge from ')+pending+' → pick destination':
    label(move)+(auto&&!sites.includes(move[0])?' · Packet '+auto.text:'');
  el('commit').disabled=!!pending;
  el('wait').setAttribute('aria-pressed',!pending&&move==='..');
  el('forecast').textContent='Reply · '+reply.actor+' '+response+' · '+hallCount(after)+'/3 hall rows'+(vote?' · '+points(after):'');
  const cap=(current?state:after).freeze[0];
  el('record').innerHTML='<p>'+fallback+'</p>'+(cap?'U cap '+cap.origin+' '+cap.limit+' through '+cap.through+'. ':'')+'<b>After this order and reply</b>'+rows.map(r=>
    `<p>${r.row} · ${r.count} seat${r.count===1?'':'s'} · ${r.status} · ${r.locations.join(', ')||'No site'}</p>`).join('')+
    (route?'Crossing · '+route.text:'All straits closed.');
  const census=(current?state:after).n.map((pop,i)=>
    `<span>${sites[i]} · ${pop.join(' / ')}</span>`).join('');
  el('record').insertAdjacentHTML('beforeend',`<p>${current?'Current':'Projected'} island counts · P / Q / R / S</p><div class="census">${census}</div>`);
  el('commit').textContent=blocked.length?'Play anyway':sites.includes(move[0])?'Set sail · '+route.text:move==='..'?'Let it pass':'Tie pledge · '+move[0]+' → '+move[1];
}

function points(state){
  return state.score.map((n,i)=>['You','V','W'][i]+' '+n).join(' · ');
}

function render(){
  const state=history.at(-1);
  const finished=history.length>horizon;
  const period=finished?'Final vote':'Period '+history.length+' / '+horizon;
  el('settings').textContent='Layouts';
  el('period').textContent=period+(history.length%4===0?' · Vote':'');
  el('points').textContent=points(state);
  el('reopen').hidden=!finished;
  el('compare').hidden=el('course').hidden=finished;
  el('undo').disabled=history.length===1;
  el('order').hidden=finished;
  el('commit').hidden=finished;
  el('finish').textContent='';
  if(finished){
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
  const before=history.at(-1);
  let reply;
  const after=step(before,move,history.length,board,e=>{reply=e.action});
  const route=crossing(before,after);
  const token=x=>document.querySelector('[data-token="'+x+'"]');
  play((fly,animate)=>{
    if(route?.origin){
      const from=token(route.origin),to=token(route.dest);
      fly(from,to,'<i class="ship"></i>',0,560);
      before.n[sites.indexOf(route.origin)].forEach((v,j)=>{
        if(v)fly(from,to,'<i class="pawn '+guilds[j]+'"></i>',120+j*55,475);
      });
      animate(document.querySelector('.chosen'),[{background:'#fefefe',opacity:0},{background:'#eaffff',opacity:1}],360,450);
    }
    if(guilds.includes(move[0]))fly(token(move[0]),token(move[1]),'<i class="knot"></i>',0,400);
    if(reply!=='..')fly(token(reply[0]),token(reply[1]),'<i class="knot"></i>',510,400);
    const was=seats(before);
    seats(after).forEach((who,i)=>{
      if(who!==was[i])animate(document.querySelectorAll('.chair')[i],[{transform:'rotateX(90deg)'},{transform:'rotateX(0)'}],310,630);
    });
    animate(el('chamber'),[{filter:'brightness(1.2)'},{filter:'none'}],300,650);
  },()=>{history.push(after);render()});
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
