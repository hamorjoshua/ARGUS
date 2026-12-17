import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as g from './game.mjs';
import {replay} from './search.mjs';
import {split} from './portfolio.mjs';
const read=name=>readFileSync(new URL(name,import.meta.url));
const json=name=>JSON.parse(read(name));
const data=name=>json('../../docs/balance/'+g.game+'-'+name+'.json');

test('shared tools match the installed kit',()=>{
  const {files}=json('./kit-lock.json');
  for(const file of ['balance.mjs','search.mjs','stress.mjs','transfer.mjs','suite.test.mjs'])assert(files[file]);
  for(const [file,{sha256,source}] of Object.entries(files)){
    assert.equal(createHash('sha256').update(read('./'+file)).digest('hex'),sha256,
      'Shared module drift in '+file+'. Refresh from '+source);
  }
});

test('evaluation seeds are distinct, in range and separate from training',()=>{
  const {training,unseen}=split();
  const seeds=[...training,...unseen,g.catalogSize-1];
  const unique=[...new Set(seeds)];
  assert.equal(new Set([...training,...unseen]).size,48+480);
  assert(unique.every(i=>i>=0&&i<g.catalogSize));
  assert.equal(new Set(unique.map(i=>JSON.stringify(g.scenario(i)))).size,unique.length);
  assert.throws(()=>g.verdict(g.initial(g.scenario(0)),'unknown'),RangeError);
});

test('each published board has two verified, materially different starts',()=>{
  const catalog=json('../../scenarios.json'),evidence=data('routes');
  for(const d of [catalog,evidence]){
    assert.equal(d.game,g.game);
    assert.equal(d.rules,g.rulesVersion);
    assert.deepEqual(d.targets,g.targets);
  }
  assert.equal(new Set(catalog.boards.map(x=>x.seed)).size,12);
  assert.equal(catalog.boards.length,12);
  assert.equal(evidence.proofs.length,12);
  for(const {seed,scenario:z,distinctionVerified} of catalog.boards){
    assert.deepEqual(z,g.scenario(seed));
    const {routes}=evidence.proofs.find(x=>x.seed===seed);
    const first=new Set(),positions=new Set();
    let medal=false;
    for(const {plan,score} of routes){
      const steps=plan.split(' ');
      first.add(steps[0].split(':')[0]);
      assert.equal(steps.length,g.horizon);
      assert.deepEqual(replay(steps,z),score);
      assert(score.win);
      let s=g.initial(z);
      for(let t=1;t<=steps.length;t++){
        s=g.step(s,steps[t-1],t,z);
        if(t===g.checkpoint) positions.add(g.key(s,t));
      }
      assert(g.verdict(s,'lesson').win);
      if(g.verdict(s,'distinction').win)medal=true;
      if(g.game==='ARGUS') assert(!replay(steps.map((m,i)=>i<17?m:'..'),z).win);
    }
    assert.equal(first.size,2);
    assert.equal(positions.size,2);
    assert.equal(distinctionVerified,medal);
  }
});

test('holdout checks include replays of independent solutions',()=>{
  const sample=data('validation');
  assert.equal(sample.version,g.rulesVersion);
  assert.deepEqual(sample.targets,g.targets);
  assert.deepEqual(sample.rows.map(r=>r.seed),split().unseen.slice(0,24));
  for(const row of sample.rows)if(row.independent)assert(replay(row.independent.split(' '),g.scenario(row.seed)).win);
  assert.equal(sample.verified,sample.rows.filter(x=>x.independent).length);
  assert.equal(sample.verified,sample.wins+sample.illegal+sample.legalLosses);
});

test('the runbook and target labels agree with the checked evidence',async()=>{
  const {render}=await import('./report.mjs');
  const unit=x=>Array.isArray(x)?x[0]+' service days per town and '+x[1]+' funds':String(x);
  const goals=Object.entries(g.targets).map(([k,v])=>k.charAt(0).toUpperCase()+k.slice(1)+' '+unit(v)).join(' · ');
  assert(read('../../DESIGN.md').toString().includes(goals));
  assert.equal(read('../../BALANCE.md').toString(),render());
  for(const doc of ['stress','transfer','validation']){
    assert.deepEqual(data(doc).targets,g.targets);
    assert.equal(data(doc).size,g.catalogSize);
    assert.equal(data(doc).version,g.rulesVersion);
  }
});

import {deal,openProof,certify,fromCover,family} from './deal.mjs';
test('every audit entry replays against the requested seed and objective',()=>{
  const sample=data('certified');
  assert.equal(sample.version,g.rulesVersion);
  assert.deepEqual(sample.targets,g.targets);
  assert.equal(sample.population,g.catalogSize);
  const expected=['MIDAS','ARGUS'].includes(g.game)?Array.from({length:g.catalogSize},(_,i)=>i):split().unseen;
  assert.deepEqual(sample.verified.map(p=>p.seed),expected);
  assert.equal(sample.standard,expected.length);
  assert.equal(sample.attempted,expected.length);
  assert.deepEqual(sample.unresolved,[]);
  for(const p of sample.verified){
    const result=deal(p.seed,p);
    assert.equal(result.status,'verified');
    assert(result.board.standardVerified);
    assert.equal(result.board.seed,p.seed);
    assert(!('orders' in result.board));
    assert.deepEqual(result.board.scenario,g.scenario(p.seed));
  }
});
test('fail closed on wrong, stale or illegal evidence',()=>{
  const p=data('certified').verified[0];
  for(const seed of [-1,g.catalogSize,0.5])assert.throws(()=>deal(seed));
  assert.throws(()=>deal(p.seed+1,p));
  assert.throws(()=>openProof({...p,version:0}));
  assert.throws(()=>openProof({...p,game:'OTHER'}));
  assert.throws(()=>certify(p.seed,[]));
  assert.throws(()=>certify(p.seed,Array(g.horizon).fill('!')));
});
if(['ATLAS','DAEDALUS','THEMIS'].includes(g.game)){
  test('full catalogue coverage and reconstruction beyond the shelf',()=>{
    const summary=data('cover');
    assert.equal(summary.rules,g.rulesVersion);
    assert.equal(summary.verified??summary.replayed,g.catalogSize);
    assert.equal(summary.misses??summary.unresolved??0,0);
    const loaded=new Map();
    for(const seed of [0,1,g.catalogSize-1,...split().unseen.slice(0,36)]){
      if(g.game==='THEMIS'){
        assert(deal(seed).board.standardVerified);
        continue;
      }
      let part=summary;
      if(g.game==='ATLAS'){
        assert.equal(summary.withAge,0);
        const id='lines-'+family(g.scenario(seed)).slice(-3);
        if(!loaded.has(id))loaded.set(id,data(id));
        part=loaded.get(id);
      }
      const proof=fromCover(seed,part);
      assert(proof);
      assert(deal(seed,proof).board.standardVerified);
    }
  });
}
if(['MIDAS','ARGUS','THEMIS'].includes(g.game)){
  test('each rival keeps a single motive for three matched comparisons',async()=>{
    const {generate,render,page}=await import('./reading.mjs');
    const packet=generate();
    assert.deepEqual(packet,data('reading'));
    assert.equal(page([packet]),read('../../rival.html').toString());
    assert.equal(render(packet),read('../../READING.md').toString());
    for(const x of packet.deck){
      assert.equal(x.events.length,3);
      for(const e of x.events)assert.notEqual(e.options[0].label,e.options[1].label);
    }
  });
}

if(['MIDAS','ARGUS','THEMIS'].includes(g.game)){
  test('both motive trials keep the answer hidden until the forecast',async()=>{
    const {runInNewContext}=await import('node:vm');
    const html=read('../../rival.html').toString();
    const elems={};
    const el=id=>elems[id]??={focus(){},setAttribute(){}};
    el('decks').textContent=html.match(/id="decks" type="application\/json">([\s\S]+?)<\/script>/)[1];
    const code=html.match(/<script>([\s\S]+?)<\/script>/)[1];
    const c={document:{getElementById:el,body:{style:{setProperty(){},removeProperty(){}}}},window:{scrollTo(){}}};
    runInNewContext(code,c);
    for(const i of [0,1]){
      runInNewContext('start(0,'+i+')',c);
      assert(!el('page').innerHTML.includes('Motive ·'));
      el('p00').onclick();
      el('p11').onclick();
      assert(el('reveal').disabled);
      el('p23').onclick();
      assert(!el('reveal').disabled);
      el('reveal').onclick();
      assert(el('page').innerHTML.includes('Confidence 4/5'));
      assert(el('page').innerHTML.includes('Case '+(i+1)+' ·'));
      el('menu').onclick();
    }
  });
}
