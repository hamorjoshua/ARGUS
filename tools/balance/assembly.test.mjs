import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as g from './game.mjs';
import {dealAssembly,mandates} from './assembly.mjs';

const catalogue=JSON.parse(readFileSync(new URL('../../docs/balance/ARGUS-assembly.json',import.meta.url)));

test('guilds require one largest settlement and co-located halls share a seat',()=>{
  const halls=g.guildHalls({n:[[2,1,0,0],[2,1,1,0],[1,2,2,0]]});
  assert.deepEqual(halls,[null,2,2,null]);
  assert.deepEqual(g.hallRows(halls),[true,false,false]);
  assert.deepEqual(g.hallRows(halls,[0,0,3]),[false,false,false]);
  assert.deepEqual(g.hallRows(halls,[1,2,0]),[true,false,false]);
});

test('the Assembly dealer rejects incompatible rules, missing boards and losing routes',()=>{
  assert.throws(()=>dealAssembly(-1,catalogue),RangeError);
  assert.throws(()=>dealAssembly(g.catalogSize,catalogue),RangeError);
  assert.throws(()=>dealAssembly(0,{...catalogue,rules:g.rulesVersion}),/Wrong Assembly/);
  assert.throws(()=>dealAssembly(0,{...catalogue,routes:[catalogue.routes[1]]}),/Missing Assembly/);
  const loss={seed:0,orders:Array(g.horizon).fill('..').join(' ')};
  assert.throws(()=>dealAssembly(0,{...catalogue,routes:[loss]}),/Invalid Assembly/);
});

test('only IJ can supply the last row on seed 195 even with every later pledge available',()=>{
  const z=dealAssembly(195,catalogue);
  const plan=catalogue.routes[195].orders.split(' ');
  let s=g.initial(z);
  for(let t=1;t<=16;t++)s=g.step(s,plan[t-1],t,z);
  const possible=g.orders(s).filter(move=>{
    const closed=g.step(s,move,17,z);
    return g.hallRows(g.guildHalls(closed)).every(Boolean);
  });
  assert.deepEqual(possible,['IJ']);
  function finish(order){
    let state=s;
    for(let t=17;t<=24;t++){
      state=g.step(state,t===17?order:plan[t-1],t,z,event=>{
        assert.equal(event.threat,t===17?-1:0);
      });
    }
    return state;
  }
  const directed=finish('IJ'),automatic=finish('..');
  assert.deepEqual(directed.score,[102,3,8]);
  assert.deepEqual(directed.score,automatic.score);
  assert.deepEqual(directed.past,automatic.past);
  assert.deepEqual(g.guildHalls(directed),[3,4,null,9]);
  assert.deepEqual(g.guildHalls(automatic),[3,4,null,null]);
  assert(g.verdict(directed).win);
  assert(!g.verdict(automatic).win);
  assert.deepEqual(g.verdict(automatic).mandates,[true,true,false]);
});

test('every Assembly layout has a legal Standard win and at least 1034 need steering',()=>{
  assert.equal(catalogue.routes.length,g.catalogSize);
  let required=0;
  for(let seed=0;seed<g.catalogSize;seed++){
    const z=dealAssembly(seed,catalogue);
    assert(!('orders' in z));
    let s=g.initial(z);
    for(let t=1;t<=17;t++)s=g.step(s,'..',t,z);
    if(!g.hallRows(g.guildHalls(s)).every(Boolean))required++;
  }
  assert.equal(required,1034);
});

test('row forecasts distinguish a reversible vacancy from a closed row without a hall',()=>{
  const z=dealAssembly(195,catalogue);
  const s=catalogue.routes[195].orders.split(' ').slice(0,16)
    .reduce((state,m,i)=>g.step(state,m,i+1,z),g.initial(z));
  const lost=g.step(s,'..',17,z);
  const possible=g.step(s,'IJ',17,z);
  assert.equal(mandates(lost)[2].status,'Impossible');
  assert.equal(mandates({...lost,edges:['IJ']})[2].status,'No hall');
  const vacant=mandates({...possible,a:[3,3,3,3]});
  assert.deepEqual(vacant[2],{row:'Bottom',status:'Unheld',locations:['J · vacant'],count:0});
  assert.equal(mandates({...possible,a:[0,0,0,0]})[2].status,'Held');
  assert.deepEqual(mandates(possible).map(r=>r.count),
    [0,4,8].map(i=>g.seats(possible).slice(i,i+4).filter(x=>x===0).length));
});

test('every new automatic win is legal under Assembly without directing a boat',()=>{
  const data=JSON.parse(readFileSync(new URL('../../docs/balance/ARGUS-pledges.json',import.meta.url)));
  assert.equal(data.rules,g.assemblyVersion);
  assert.deepEqual([data.excluded,data.wins.length,data.unresolved.length],[1034,58,60]);
  assert.equal(new Set([...data.wins.map(row=>row.seed),...data.unresolved]).size,118);
  for(const {seed,orders} of data.wins){
    const board=g.assembly(seed);
    const plan=orders.split(' ');
    assert.equal(plan.length,g.horizon);
    assert(plan.every(m=>/^(\.\.|[PQRS]{2})$/.test(m)));
    const last=plan.reduce((state,m,i)=>g.step(state,m,i+1,board),g.initial(board));
    assert(g.verdict(last).win);
  }
});
