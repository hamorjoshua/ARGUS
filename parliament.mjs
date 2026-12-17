import {drag,play} from './interaction.mjs';
import {initial,step,seats,orders,guildHalls,verdict,targets,horizon} from './tools/balance/game.mjs';
import {opening,leaders,mandates,danger,crossing} from './tools/balance/halls.mjs';
import {createTips} from './tips.mjs';
import {hints} from './hints.mjs';
import {report,outlook} from './tools/balance/story.mjs';
import {tell,foresee} from './story-ui.mjs';
import {createTerms} from './terms.mjs';
import {glossary} from './glossary.mjs';

createTerms(glossary);

const guide=createTips('ARGUS',hints);
const el=id=>document.getElementById(id);
const sites='ABCDEFGHIJKL', guilds='PQRS', slates='UVW–';
let seed,board,history,worker,move,told=[];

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
    guide.restart();
    seed=number;
    board=data.board;
    history=[initial(board)];
    told=[];
    if(lastCrossing)for(const m of opening)history.push(step(history.at(-1),m,history.length,board));
    el('seed').value=number;
    el('game').hidden=false;
    el('status').hidden=true;
    for(let t=1;t<history.length;t++)told.push(null);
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
  const active=route?.edge===edge,ghost=auto?.edge===edge&&auto.origin;
  const ice=!state.edges.includes(edge);
  return `<i aria-hidden="true" data-edge="${edge}" class="lane ${offset===4?'south':'east'} ${active?'chosen':''} ${ice?'ice':''}">
    ${ghost?`<i class="ship phantom" data-direction="${offset===4?auto.origin===edge[0]?'↓':'↑':auto.origin===edge[0]?'→':'←'}"></i>`:''}
    ${active&&sites.includes(move[0])?'<i class="ship"></i>':''}</i>`;
}
// Reserve the width of each knot first. Equal bids touch, and the
// remaining length of the rope measures distance from the leading bid.
function rope(state,g,j){
  const bids=state.bids.map((row,k)=>({party:k,n:row[j]})).sort((a,b)=>b.n-a.n);
  const high=bids[0].n;
  return bids.map(({party,n},index)=>{
    const lock=state.freeze[party];
    const clamp=lock?.origin===g?`<em class="clamp" title="Cap ${lock.limit} through ${lock.through}"></em>`:'';
    const position=(high-n)/Math.max(3,high);
    return `<i class="party${party}" style="--pos:${position};--index:${index}">${slates[party]}${n}${clamp}</i>`;
  }).join('');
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
  const open=(route?before:state).edges.length;
  const stage=finished?'Final':current?'Current':'After reply';
  el('caption').innerHTML=`${stage} · ${open?open+' period'+(open===1?'':'s')+' to freeze':'Frozen'}
    <span class="winter" aria-hidden="true" style="--open:${100*open/17}%"></span>`;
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
    const flag=g=>`<b class="banner ${g}">${g}</b>`;
    const badge=resident.map(flag).join('')+ties.map(g=>`<span class="tie" title="${g} tied">${flag(g)}${flag(g)}</span>`).join('');
    const description=[site,islands[i],owner==='–'?'vacant':owner,...population.map((n,j)=>n+' '+trades[j]),
      ...resident.map(g=>g+' hall'),...ties.map(g=>g+' tied')].join(', ');
    return `<div class="berth">
      ${i%4===3?'':lane(route?before:state,i,1,route,auto)}${i>=8?'':lane(route?before:state,i,4,route,auto)}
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
      const knots=rope(state,g,j);
      return `<button class="${g}" ${token(g)} aria-label="${g} ${trades[j]}, leads ${slates[state.a[j]]}, pledges U V W ${state.bids.map(b=>b[j]).join(' ')}">
        <b>${g} ${trades[j]}</b><span>${knots}</span>
        <strong>${slates[state.a[j]]}</strong></button>`;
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
  guide.update({turn:period,state,wait,auto,board,hall:guildHalls(current?state:after).some(i=>i!==null)});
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
    move==='..'&&auto?'Packet '+auto.text:label(move);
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
  foresee(el('outlook'),pending?'':sites.includes(move[0])?'If you sail:':move==='..'?'If you wait:':'If you pledge:',pending?'':outlook(state,after,reply,period));
  el('commit').textContent=blocked.length?'Play anyway':sites.includes(move[0])?'Set sail':move==='..'?'Let it pass':'Tie pledge';
}

function points(state){
  return state.score.map((n,i)=>['You','V','W'][i]+' '+n).join(' · ');
}

function render(){
  tell(el('story'),told.at(-1)??null);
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
    guide.update({turn:history.length,done:true});
    return;
  }
  choose('..');
}


// One short, decaying burst. Silent if Web Audio is unavailable.
let audio;
function crack(){
  if(!audio||audio.state!=='running')return;
  const sample=audio.createBuffer(1,Math.floor(audio.sampleRate*.105),audio.sampleRate);
  const wave=sample.getChannelData(0);
  for(let i=0;i<wave.length;i++)wave[i]=.18*(Math.random()-.5)*Math.exp(-5*i/wave.length);
  const source=audio.createBufferSource();
  source.buffer=sample;
  source.connect(audio.destination);
  source.start();
}
el('commit').onclick=()=>{
  const before=history.at(-1);
  let reply;
  const after=step(before,move,history.length,board,e=>{reply=e});
  const route=crossing(before,after);
  const token=x=>document.querySelector('[data-token="'+x+'"]');
  play(el('map'),({at,fly,animate})=>{
    drawMap(before,null);
    if(route){
      try{if(window.AudioContext)audio??=new AudioContext()}catch{/* Visual crack only. */}
      const lane=document.querySelector('[data-edge="'+route.edge+'"]');
      if(route.origin){
        const from=token(route.origin),to=token(route.dest);
        fly(from,to,'<i class="ship"></i>',0,315);
        before.n[sites.indexOf(route.origin)].forEach((v,j)=>{
          if(v)fly(lane,to.querySelector('.'+guilds[j]),`<i class="pawn ${guilds[j]}"></i>`,232+22*j,168);
        });
      }
      at(420,()=>{lane.classList.add('ice','closing');crack()});
      animate(lane,[{clipPath:'inset(0 49%)'},{clipPath:'inset(0)'}],174,420);
    }
    function tug(action,party,start){
      if(!guilds.includes(action[0]))return;
      const [from,to]=[...action].map(g=>token(g).querySelector('.party'+party));
      fly(from,to,'<i class="knot"></i>',start,205);
      for(const knot of [from,to]){
        animate(knot.parentElement,[{translate:'0'},{translate:'-10px'},{translate:'3px'},{translate:'0'}],225,start);
      }
    }
    tug(move,0,55);
    const was=seats(before),oldHalls=guildHalls(before),halls=guildHalls(after);
    const changed=seats(after).flatMap((who,i)=>who!==was[i]||oldHalls.includes(i)!==halls.includes(i)?[i]:[]);
    const flip=(a,b)=>changed.forEach(i=>animate(document.querySelectorAll('.chair')[i],
      [{transform:'rotateX('+a+'deg)'},{transform:'rotateX('+b+'deg)'}],104));
    at(500,()=>flip(0,90));
    halls.forEach((site,j)=>{
      const old=oldHalls[j],g=guilds[j];
      const from=old===null?token(g):token(sites[old]),to=site===null?token(g):token(sites[site]);
      const banner=`<b class="banner ${g}">${g}</b>`;
      if(site!==old)fly(from,to,banner,515,275);
      if(site!==null&&was[site]!==seats(after)[site])
        fly(to,document.querySelectorAll('.chair')[site],banner,550,235);
    });
    at(605,()=>{
      drawMap(after,null);
      flip(-90,0);
      tug(reply.action,slates.indexOf(reply.actor),0);
    });
  },()=>{
    told.push(report(before,after,move,history.length,reply));
    history.push(after);render();
    tell(el('story'),told.at(-1),true);
  });
};
el('undo').onclick=el('reopen').onclick=()=>{
  history.pop();
  told.pop();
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
