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
