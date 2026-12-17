import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
const z=g.scenario(0);
function play(plan,scenario=z) {
  let s=g.initial(scenario);
  for(const [i,m] of plan.entries()) {
    assert(g.orders(s,i+1,scenario).includes(m));
    s=g.step(s,m,i+1,scenario);
    if(s.lost) break;
  }
  return s;
}

test('all reference solutions replay as wins',()=>{
  for (const plan of g.references) assert(replay(plan,z).win);
});
test('distinct layouts and deterministic step without input mutation',()=>{
  const layouts=new Set();
  for(let i=0;i<192;i++) layouts.add(JSON.stringify(g.scenario(i)));
  assert.equal(layouts.size,192);
  for(let i=0;i<8;i++) {
    const board=g.scenario(i),s=g.initial(board);
    const before=JSON.stringify([board,s]),m=g.orders(s,1,board).at(-1);
    const first=g.step(s,m,1,board);
    assert.deepEqual(g.step(s,m,1,board),first);
    assert.equal(JSON.stringify([board,s]),before);
  }
});
test('search discovers a winning route on a generated board and reproduces it',()=>{
  const board=g.scenario(2);
  const r=search(board,48);
  assert(r.found>0);
  for (const ex of r.examples) assert.deepEqual(replay(ex.plan,board),ex.score);
});

test('rivals, reviews, conservation and closure',()=>{
  assert.deepEqual(play(Array(24).fill('..')).score,[19,21,51]);
  assert.deepEqual(play(g.references[1]).score,[69,12,9]);
  let s=g.initial(z);
  for(const [i,m] of g.references[0].entries()) {
    s=g.step(s,m,i+1,z);
    assert.equal(s.edges.length,Math.max(16-i,0));
    assert.deepEqual(s.bids.map(b=>b.reduce((p,q)=>p+q)),[7,7,7]);
    assert.deepEqual([0,1,2,3].map(k=>s.n.reduce((v,row)=>v+row[k],0)),[13,11,13,12]);
  }
  assert.deepEqual(s.score,[71,17,11]);
});
test('a quiet first reply prepares the next majority',()=>{
  const events=[];
  g.step(g.initial(z),'..',1,z,e=>events.push(e));
  assert.equal(events[0].action,'PS');
  assert.deepEqual(events[0].actual,events[0].predicted);
  const before=play(['..','..']),after=play(['..','..','..']);
  assert.equal(g.seats(before).filter((x,i)=>x!==g.seats(after)[i]).length,5);
});
