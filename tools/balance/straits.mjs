// Paired, bounded audit of *every* population layout, including rejected seeds.
// Share all prefixes through period 17 when comparing one reply to two.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync,writeFileSync} from 'node:fs';
import * as g from './game.mjs';
import {replay} from './search.mjs';
const width=12;
const modes=['mixed','booked','automatic'];
const cutoffs=[6,10,14,17];
const path=new URL('../../docs/balance/ARGUS-straits.json',import.meta.url);
function advance(beam,t,z,automatic){
  const children=[],seen=new Set();
  for(const {s,plan} of beam)for(const m of g.orders(s)){
    if(automatic && /^[A-L]/.test(m))continue;
    const after=g.step(s,m,t,z),key=g.key(after,t);
    if(seen.has(key))continue;
    seen.add(key);
    children.push({s:after,plan:[...plan,m],value:g.rank(after,t,z)});
  }
  children.sort((a,b)=>b.value-a.value);
  if(t===24)return children;
  const keep=children.slice(0,Math.floor(.65*width));
  const heads=new Set(keep.map(x=>x.plan[0]));
  for(const x of children){
    if(keep.length===width)break;
    if(!heads.has(x.plan[0])){heads.add(x.plan[0]);keep.push(x);}
  }
  for(const x of children){
    if(keep.length===width)break;
    if(!keep.includes(x))keep.push(x);
  }
  return keep;
}
function verify(z,plan){
  const outcome=replay(plan,z);
  if(!outcome.win)throw Error('Missing Standard witness');
  return [plan.join(' '),outcome.score[0]];
}
function finish(beam,z,cut){
  let coast=null,active=null;
  for(const [t,layer] of cut){
    for(const p of layer){
      let s=p.s;
      for(let turn=t+1;turn<=24;turn++)s=g.step(s,'..',turn,z);
      if(!g.verdict(s).win)continue;
      coast=[t,...verify(z,p.plan.concat(Array(24-t).fill('..')))];
      break;
    }
    if(coast)break;
  }
  for(let t=18;t<=24;t++)beam=advance(beam,t,z,true);
  const winner=beam.find(x=>g.verdict(x.s).win);
  if(winner)active=verify(z,winner.plan);
  return {active,coast};
}
function audit(seed){
  const row={seed};
  for(const mode of modes){
    const z=g.winter(seed,mode==='booked',false);
    let beam=[{s:g.initial(z),plan:[]}];
    const cut=[];
    for(let t=1;t<=17;t++){
      beam=advance(beam,t,z,mode==='automatic');
      if(cutoffs.includes(t))cut.push([t,beam]);
    }
    for(const label of ['1','2','challenge'])row[mode+label]=finish(beam,{...z,double:label==='2',contest:label==='challenge'},cut);
  }
  return row;
}
function analyze(rows){
  const summary={};
  for(const mode of modes)for(const suffix of ['1','2','challenge']){
    const id=mode+suffix;
    const list=rows.map(x=>x[id]);
    const found=list.filter(x=>x.active||x.coast);
    const coast=list.filter(x=>x.coast);
    summary[id]={found:found.length,coast:coast.length,
      byCutoff:cutoffs.map(c=>coast.filter(x=>x.coast[0]===c).length)};
  }
  return summary;
}
function check(report){
  const {rows}=report;
  if(rows.length!==g.catalogSize || JSON.stringify(analyze(rows))!==JSON.stringify(report.summary))throw Error('Incomplete audit');
  let total=0;
  for(const [i,row] of rows.entries()){
    if(row.seed!==i)throw Error('Out of sequence');
    for(const mode of modes)for(const suffix of ['1','2','challenge']){
      const z={...g.winter(i,mode==='booked',suffix==='2'),contest:suffix==='challenge'};
      const {active,coast}=row[mode+suffix];
      for(const rec of [active,coast]){
        if(!rec)continue;
        const plan=rec.at(-2).split(' ');
        if(rec===coast && (!cutoffs.includes(rec[0])||plan.slice(rec[0]).some(m=>m!=='..')))throw Error('Not quiet');
        if(mode==='automatic'&&plan.some(m=>/^[A-L]/.test(m)))throw Error('Directed boat');
        if(verify(z,plan)[1]!==rec.at(-1))throw Error('Score drift');
        total++;
      }
    }
  }
  console.log(total+' winning plans replayed on '+rows.length+' layouts.');
}
if(!isMainThread){
  const {i,n,limit}=workerData;
  for(let seed=i;seed<limit;seed+=n)parentPort.postMessage(audit(seed));
} else if(process.argv.includes('--check')){
  check(JSON.parse(readFileSync(path)));
} else {
  const limit=process.argv.includes('--sample')?16:g.catalogSize;
  const n=6,rows=[];
  await Promise.all(Array.from({length:n},(_,i)=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{i,n,limit}});
    worker.on('message',r=>{rows.push(r);if(rows.length%96===0)console.error(rows.length+' / '+limit);});
    worker.on('error',reject);
    worker.on('exit',code=>code?reject(Error('Audit failed')):resolve());
  })));
  if(rows.length!==limit)throw Error('Incomplete results');
  rows.sort((a,b)=>a.seed-b.seed);
  const summary=analyze(rows);
  const report={width,cutoffs,summary,rows};
  if(limit===g.catalogSize)writeFileSync(path,JSON.stringify(report)+'\n');
  console.log(JSON.stringify(summary,null,2));
}
