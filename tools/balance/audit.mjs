// Store every attempt, including misses, in seed order. No filtering for play quality.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import * as g from './game.mjs';
import {split} from './portfolio.mjs';
import {deal,prove,openProof,certify,fromCover,family} from './deal.mjs';
import {search,replay} from './search.mjs';
const path=new URL('../../docs/balance/'+g.game+'-certified.json',import.meta.url);
if(!isMainThread){
  const crossed=new URL('../../docs/balance/ARGUS-straits.json',import.meta.url);
  const cache=g.game==='ARGUS'&&existsSync(crossed)?JSON.parse(readFileSync(crossed)).rows:[];
  // Reuse orders only after replay on the exact seed. Keep a fixed number of
  // logical lanes for reproducibility regardless of the number of CPU workers.
  const plans=new Map();
  function find(seed){
    if(g.game==='MIDAS'){
      const z=g.scenario(seed),key=z.founders+'|'+seed%12;
      const list=plans.get(key)??[];
      for(const plan of list)if(replay(plan,z).win)return certify(seed,plan);
      const proof=prove(seed);
      if(proof)plans.set(key,[proof.orders.split(' '),...list].slice(0,40));
      return proof;
    }
    if(g.game==='ARGUS'){
      const row=cache[seed];
      for(const result of [row?.mixed1,row?.automatic1]){
        const known=result?.active??result?.coast;
        if(known)return certify(seed,known.at(-2).split(' '));
      }
      const z=g.scenario(seed);
      for(const [width,automatic] of [[48,true],[48,false],[128,true]]){
        const win=search(z,width,{allow:automatic?(s,m)=>!(/^[A-L]/.test(m)):undefined}).examples[0];
        if(win)return certify(seed,win.plan);
      }
    }
    return prove(seed);
  }
  for(const seed of workerData)parentPort.postMessage({seed,proof:find(seed)});
} else if(process.argv[2]==='--audit'){
  const entire=['ARGUS','MIDAS'].includes(g.game);
  const seeds=entire?Array.from({length:g.catalogSize},(_,i)=>i):split().unseen;
  const n=+(process.env.AUDIT_JOBS??3);
  if(!Number.isInteger(n)||n<1||n>12)throw Error('Expected one to twelve workers');
  const results=[];
  await Promise.all(Array.from({length:n},(_,i)=>new Promise((resolve,reject)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:seeds.filter((_,j)=>(g.game==='MIDAS'?j%12:j)%n===i)});
    w.on('message',row=>results.push(row));
    w.on('error',reject);
    w.on('exit',code=>code?reject(Error('Worker failure')):resolve());
  })));
  const bySeed=new Map(results.map(x=>[x.seed,x.proof]));
  if(bySeed.size!==seeds.length)throw Error('Incomplete audit');
  const verified=[],unresolved=[];
  for(const seed of seeds){
    const proof=bySeed.get(seed);
    if(!proof){unresolved.push(seed);continue;}
    if(openProof(proof).seed!==seed)throw Error('Wrong witness');
    verified.push(proof);
  }
  const summary={game:g.game,version:g.rulesVersion,targets:g.targets,population:g.catalogSize,
    sample:entire?'entire catalog':'480 evaluation seeds',attempted:seeds.length,standard:verified.length,unresolved};
  writeFileSync(path,JSON.stringify({...summary,verified})+'\n');
  console.log(JSON.stringify(summary));
} else {
  if(process.argv.length!==3||!/^\d+$/.test(process.argv[2]))throw Error('Use npm run deal -- SEED');
  const seed=Number(process.argv[2]);
  if(!Number.isSafeInteger(seed)||seed<0||seed>=g.catalogSize)throw RangeError('Invalid seed');
  const cache=g.game!=='ATLAS'&&existsSync(path)?JSON.parse(readFileSync(path)):null;
  let cached=cache?.verified.find(p=>p.seed===seed&&p.version===g.rulesVersion);
  const file=g.game==='ATLAS'?'ATLAS-lines-'+family(g.scenario(seed)).slice(-3):g.game+'-cover';
  const cover=new URL('../../docs/balance/'+file+'.json',import.meta.url);
  if(!cached && ['ATLAS','DAEDALUS'].includes(g.game) && existsSync(cover)){
    cached=fromCover(seed,JSON.parse(readFileSync(cover)));
  }
  const result=deal(seed,cached);
  console.log(JSON.stringify(result,null,2));
  if(result.status!=='verified')process.exitCode=2;
}
