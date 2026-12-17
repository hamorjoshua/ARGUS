// Extra effort for one question only. This is separate from the paired width-12 arms.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync,writeFileSync} from 'node:fs';
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
const base=new URL('../../docs/balance/',import.meta.url);
const read=key=>JSON.parse(readFileSync(new URL('ARGUS-'+key+'.json',base)));
const automatic=plan=>plan.every(m=>!(/^[A-L]/.test(m)));
const cutoffs=[6,10,14,17];
function run(){
  const {i,n}=workerData;
  const known=read('certified').verified;
  const shallow=read('straits').rows;
  const quiet=read('quiet').rows;
  for(let seed=i;seed<g.catalogSize;seed+=n){
    const z=g.scenario(seed),plans=[known[seed].orders.split(' ')];
    for(const k of ['mixed1','automatic1']){
      for(const rec of Object.values(shallow[seed][k]))if(rec)plans.push(rec.at(-2).split(' '));
    }
    let alone=plans.find(automatic);
    if(!alone){
      const a=search(z,48,{allow:(_,m)=>!(/^[A-L]/.test(m))});
      plans.push(...a.examples.map(x=>x.plan));
      alone=plans.find(automatic);
    }
    const extra=quiet.find(x=>x.seed===seed)?.firstVerified;
    if(extra)plans.push(extra.plan.split(' '));
    let coast;
    for(const cutoff of cutoffs){
      for(const plan of plans){
        const wait=plan.map((m,i)=>i<cutoff?m:'..');
        if(replay(wait,z).win){coast={cutoff,plan:wait.join(' ')};break;}
      }
      if(coast)break;
    }
    if(alone&&!replay(alone,z).win)throw Error('No automatic win');
    parentPort.postMessage({seed,automatic:alone?.join(' ')??null,coast:coast??null});
  }
}
if(!isMainThread)run();
else{
  const rows=[],n=6;
  await Promise.all(Array.from({length:n},(_,i)=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{i,n}});
    w.on('message',x=>rows.push(x));
    w.on('error',reject);
    w.on('exit',code=>code?reject(Error('Worker failed')):resolve());
  })));
  rows.sort((a,b)=>a.seed-b.seed);
  if(rows.length!==g.catalogSize||rows.some((x,i)=>x.seed!==i))throw Error('Missing board');
  const summary={layouts:rows.length,automatic:rows.filter(x=>x.automatic).length,
    coast:rows.filter(x=>x.coast).length,byCutoff:cutoffs.map(t=>rows.filter(x=>x.coast?.cutoff===t).length)};
  console.log(summary);
  writeFileSync(new URL('ARGUS-automatic.json',base),JSON.stringify({summary,rows})+'\n');
}
