// Plain-language turn report and move preview. Every figure comes from the engine's own states.
import {horizon,checkpoint,targets,seats,guildHalls} from './game.mjs';
import {crossing,mandates} from './halls.mjs';

export const islands=['Alder','Birch','Cairn','Drift','Eider','Fell','Grey','Haven','Inch','Jetty','Keel','Lantern'];
export const trades=['Salters','Weavers','Miners','Pilots'];
const sites='ABCDEFGHIJKL', guilds='PQRS';
const who=['you','Civic','League','nobody'];
const Who=['You','Civic','League','Nobody'];
export const list=xs=>xs.length<2?xs.join(''):xs.slice(0,-1).join(', ')+' and '+xs.at(-1);
const trade=g=>trades[guilds.indexOf(g)];
const island=x=>islands[sites.indexOf(x)];

function voyage(before,after,m){
  const route=crossing(before,after);
  if(!route)return before.edges.length?null:'Every strait is frozen. Only pledges can change seats now.';
  if(!route.origin)return 'Ice closed '+island(route.edge[0])+'–'+island(route.edge[1])+' with nobody aboard.';
  const i=sites.indexOf(route.origin);
  const aboard=before.n[i].flatMap((n,j)=>n?[trades[j]]:[]);
  const ship=sites.includes(m[0])?'Your boat':'The packet';
  return ship+' moved '+aboard.length+' '+(aboard.length===1?'person':'people')+' ('+list(aboard)+') from '+island(route.origin)+
    ' to '+island(route.dest)+'. That strait is now frozen.';
}
function pledge(party,m){
  return Who[party]+' moved a pledge from '+trade(m[0])+' to '+trade(m[1])+'.';
}
// Seats and guild allegiance that changed between two states.
function shifts(before,after){
  const out=[];
  const backs=after.a.flatMap((p,j)=>p!==before.a[j]?[trades[j]+' now '+(p===3?'split evenly':'back '+who[p])]:[]);
  if(backs.length)out.push({text:list(backs)+'.'});
  const was=seats(before), now=seats(after);
  const gained=now.flatMap((p,i)=>p!==was[i]&&p===0?[islands[i]]:[]);
  const to=(i,p)=>p===3?islands[i]+' (now vacant)':islands[i]+' to '+who[p];
  const lost=now.flatMap((p,i)=>p!==was[i]&&was[i]===0?[to(i,p)]:[]);
  const other=now.flatMap((p,i)=>p!==was[i]&&p!==0&&was[i]!==0?[to(i,p)]:[]);
  if(gained.length)out.push({tone:'gain',text:'You took '+list(gained)+'.'});
  if(lost.length)out.push({tone:'loss',text:'You lost '+list(lost)+'.'});
  if(other.length)out.push({text:'Seats changed: '+list(other)+'.'});
  if(!gained.length&&!lost.length&&!other.length)out.push({text:'No seat changed hands.'});
  // A hall follows its guild's most populated island. A tie leaves the guild without one.
  const h0=guildHalls(before), h1=guildHalls(after);
  const tied=h1.flatMap((site,j)=>site===null&&h0[j]!==null?[trades[j]]:[]);
  const moved=h1.flatMap((site,j)=>site!==null&&site!==h0[j]?[trades[j]+' hall moved to '+islands[site]]:[]);
  const halls=moved.concat(tied.length?[list(tied)+' lost '+(tied.length===1?'their hall':'their halls')+' to a tie']:[]);
  if(halls.length)out.push({text:halls.join('. ')+'.'});
  return out;
}

export function report(before,after,m,t,reply,target=targets.standard){
  const lines=[];
  const sail=voyage(before,after,m);
  if(!sites.includes(m[0])&&m!=='..')lines.push({text:pledge(0,m)});
  if(sail)lines.push({text:sail});
  if(reply)lines.push({text:reply.action==='..'?(reply.actor==='V'?'Civic':'League')+' left its pledges alone.':pledge('UVW'.indexOf(reply.actor),reply.action)});
  lines.push(...shifts(before,after));
  if(t%checkpoint===0){
    const d=after.score.map((n,i)=>n-before.score[i]);
    lines.push({tone:d[0]>=Math.max(d[1],d[2])?'gain':'loss',text:'Vote: you +'+d[0]+', Civic +'+d[1]+', League +'+d[2]+
      '. Each seat scores 1, or 2 if its holder also held it at the last vote.'});
    const cap=after.freeze[0];
    if(cap)lines.push({text:'Cap: one of your '+trade(cap.origin)+' pledges moved to your weakest guild. You can’t add '+trade(cap.origin)+' pledges until after the vote in period '+cap.through+'.'});
  }
  lines.push({tone:'pace',text:pace(after,t,target)});
  return {title:'Period '+t+(t%checkpoint===0?' · Vote':''),lines};
}

export function pace(s,t,target=targets.standard){
  const votes=Math.floor(horizon/checkpoint)-Math.floor(t/checkpoint);
  const rows=mandates(s).map(r=>r.row+' '+r.count+(r.status==='Held'?' with hall':''));
  const lead=s.score[0]>Math.max(s.score[1],s.score[2])?'leading':'not leading';
  return 'Points '+s.score[0]+' / '+target+', '+lead+', '+(votes?votes+' vote'+(votes===1?'':'s')+' left':'final')+
    '. Your seats by row: '+rows.join(', ')+'.';
}

// The rival reply is deterministic and already part of the projection.
export function outlook(before,after,reply,t){
  const owned=seats(after).filter(p=>p===0).length;
  const halls=mandates(after).filter(r=>r.status==='Held').length;
  const answer=reply.action==='..'?(reply.actor==='V'?'Civic':'League')+' holds':(reply.actor==='V'?'Civic':'League')+' answers '+trade(reply.action[0])+' → '+trade(reply.action[1]);
  let text=answer+'. You then hold '+owned+' seat'+(owned===1?'':'s')+', with your hall in '+halls+' of 3 rows.';
  if(t%checkpoint===0){
    const d=after.score.map((n,i)=>n-before.score[i]);
    text+=' Vote now: you +'+d[0]+', Civic +'+d[1]+', League +'+d[2]+'.';
  }
  return text;
}
