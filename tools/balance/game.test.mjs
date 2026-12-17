import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from './game.mjs';
import {replay,search} from './search.mjs';
import {opening,mandates,danger,leaders,crossing} from './halls.mjs';
import {readFileSync} from 'node:fs';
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
  const r=search(board,12,{opening:g.orders(g.initial(board))[0]});
  assert(r.found>0);
  for (const ex of r.examples) assert.deepEqual(replay(ex.plan,board),ex.score);
});

test('the final crossing changes only the hall condition for the same vote',()=>{
  const board=g.scenario(195), end=['RQ','RQ','RQ','QR','QR','QR','..'];
  const before=play(opening,board);
  assert.deepEqual(danger(before,16,board),['Bottom']);
  assert.equal(mandates(before)[2].status,'Held');
  const good=play([...opening,'IJ',...end],board),bad=play([...opening,'JI',...end],board);
  assert.deepEqual(good.score,[108,0,7]);
  assert.deepEqual(good.score,bad.score);
  assert.deepEqual(good.past,bad.past);
  assert.equal(mandates(bad)[2].status,'Impossible');
  assert.deepEqual(leaders(bad)[3].sites,[5,9,11]);
  for(const level of Object.keys(g.targets)){
    assert(g.verdict(good,level).win);
    assert(!g.verdict(bad,level).win);
  }
});
test('the map-only bound covers every layout',()=>{
  const layouts=new Set();
  let missing=0;
  for(let seed=0;seed<g.catalogSize;seed++){
    const board=g.scenario(seed);
    layouts.add(board.rows.join(' '));
    assert.deepEqual(board.rows.slice().sort(),z.rows.slice().sort());
    if(danger(g.initial(board),0,board).length)missing++;
  }
  assert.equal(layouts.size,g.catalogSize);
  assert.equal(missing,1034);
});
test('a review caps the largest bid through the next vote',()=>{
  let s=play(['QR','QR','..','..']);
  assert.deepEqual(s.freeze[0],{origin:'R',limit:3,through:8});
  const saved=structuredClone(s);
  assert.throws(()=>g.step(s,'PR',5,z),RangeError);
  const withdraw=g.step(s,'RP',5,z);
  assert(g.orders(withdraw).includes('QR'));
  assert(!g.orders(g.step(withdraw,'QR',6,z)).includes('PR'));
  assert.deepEqual(s,saved);
  for(let t=5;t<=8;t++){
    assert(!g.orders(s).some(m=>m.endsWith('R')));
    s=g.step(s,'..',t,z);
  }
  assert.equal(s.freeze[0],null);
  assert(g.orders(s).includes('QR'));
});
test('one legal rival reply per period, conservation, closure and immutable awards',()=>{
  const board=g.scenario(195);
  let s=g.initial(board);
  for(const [i,m] of [...opening,...Array(8).fill('..')].entries()){
    const before=structuredClone(s),events=[],p=i%2+1;
    const after=g.step(s,m,i+1,board,e=>events.push(e));
    assert.deepEqual(before,s);
    assert.equal(events.length,1);
    assert.equal(events[0].actor,'UVW'[p]);
    assert(g.transfers(before.bids[p],before.freeze[p]).includes(events[0].action));
    assert.equal(after.edges.length,Math.max(16-i,0));
    assert.deepEqual(after.bids.map(b=>b.reduce((p,q)=>p+q)),[9,7,7]);
    assert.deepEqual([0,1,2,3].map(k=>after.n.reduce((v,row)=>v+row[k],0)),[13,11,13,12]);
    if((i+1)%4)assert.deepEqual(after.past,before.past);
    s=after;
  }
});
test('crowding uses the greatest open difference rather than the absolute largest port',()=>{
  const s=g.initial(z);
  s.n=s.n.map((_,i)=>[[8,7,1,3,7,6,4,5,3,1,2,2][i],0,0,0]);
  const after=g.step(s,'..',1,z);
  assert(!after.edges.includes('BC'));
  assert(after.edges.includes('AB'));
  assert.deepEqual([after.n[1][0],after.n[2][0]],[6,2]);
});

test('the twelve seed fixtures match the rules and targets',()=>{
  const data=JSON.parse(readFileSync(new URL('../../scenarios.json',import.meta.url)));
  assert.equal(data.rules,g.rulesVersion);
  assert.equal(data.game,g.game);
  assert.deepEqual(data.targets,g.targets);
  assert.equal(new Set(data.boards.map(row=>row.seed)).size,12);
  for(const row of data.boards)assert.deepEqual(row.scenario,g.scenario(row.seed));
});

test('both rivals choose a different one-move reply when a hall row is at stake',()=>{
  // Without the row term V picks PQ, W picks PS.
  for(const [seed,line,actor,action] of [
    [171,'JF DH RQ RQ RS FG QR RQ IE .. KJ BC LH KL IJ PQ PR','V','QP'],
    [112,'KG RQ QS PQ LK AE QS LH HD FJ RP RQ PS GH SR PS SP PR','W','RP']
  ]){
    const board=g.scenario(seed),plan=line.split(' '),last=plan.pop();
    const state=play(plan,board),events=[];
    g.step(state,last,plan.length+1,board,e=>events.push(e));
    assert.deepEqual(events,[{actor,action}]);
  }
});

test('the marker follows the packet in either direction and clears after closure',()=>{
  const layout=g.scenario(195), before=play(opening,layout);
  const automatic=g.step(before,'..',17,layout);
  const booked=g.step(before,'IJ',17,layout);
  assert.equal(crossing(before,automatic).text,'J → I');
  assert.equal(crossing(before,booked).text,'I → J');
  assert.equal(crossing(booked,g.step(booked,'..',18,layout)),null);
});
