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
  const r=search(board,12,{opening:g.orders(g.initial(board))[0]});
  assert(r.found>0);
  for (const ex of r.examples) assert.deepEqual(replay(ex.plan,board),ex.score);
});

test('rivals, reviews, conservation and closure',()=>{
  assert.deepEqual(play(Array(24).fill('..')).score,[19,21,47]);
  assert.deepEqual(play(g.lesson).score,[64,11,21]);
  let s=g.initial(z);
  for(const [i,m] of g.references[0].entries()) {
    s=g.step(s,m,i+1,z);
    assert.equal(s.edges.length,Math.max(16-i,0));
    assert.deepEqual(s.bids.map(b=>b.reduce((p,q)=>p+q)),[7,7,7]);
    assert.deepEqual([0,1,2,3].map(k=>s.n.reduce((v,row)=>v+row[k],0)),[13,11,13,12]);
  }
  assert.deepEqual(s.score,[91,4,13]);
});
test('a quiet first reply prepares the next majority',()=>{
  const events=[];
  g.step(g.initial(z),'..',1,z,e=>events.push(e));
  assert.equal(events[0].action,'PS');
  assert.deepEqual(events[0].actual,events[0].predicted);
  const before=play(['..','..']),after=play(['..','..','..']);
  assert.equal(g.seats(before).filter((x,i)=>x!==g.seats(after)[i]).length,5);
});

const opening=['QR','QR','SR','..'];
test('review preserves awards and closes every route back through the fourth reply',()=>{
  let s=play(opening);
  assert.deepEqual(s.bids[0],[3,1,3,0]);
  assert.deepEqual(s.freeze[0],{origin:'R',limit:3,through:8});
  assert.deepEqual(s.score,[4,4,0]);
  const saved=structuredClone(s);
  assert.throws(()=>g.step(s,'QR',5,z),RangeError);
  assert.throws(()=>g.step(s,'PR',5,z),RangeError);
  assert.deepEqual(saved,s);
  assert(g.transfers(s.bids[1],s.freeze[1]).includes('QR'));
  for (let t=5;t<=8;t++) {
    assert(!g.orders(s).some(m=>m.endsWith('R')));
    s=g.step(s,'..',t,z);
  }
  // The rival can actually exploit the gap before U is allowed to repair it.
  assert.equal(play([...opening,'..']).bids[1][2],3);
  assert.equal(play([...opening,'..']).a[2],0);
  assert.equal(play([...opening,'..','..','..']).a[2],1);
  assert.deepEqual(s.score,[8,9,3]);
  assert.equal(s.freeze[0],null);
  assert(g.orders(s).includes('QR'));
  assert.deepEqual(saved,play(opening));
});
test('withdrawn pledges can be replaced only up to the reduced ceiling',()=>{
  const s=play([...opening,'RP']);
  assert(g.orders(s).includes('QR'));
  const back=g.step(s,'QR',6,z);
  assert.equal(back.bids[0][2],3);
  assert(!g.orders(back).includes('PR'));
  assert.notEqual(g.key(back),g.key({...back,freeze:[null,null,null]}));
});
test('marked pledge follows a detour in unit mode and cannot return to its origin',()=>{
  const unit=g.scenario(0,'unit');
  const s=play(opening,unit);
  assert(!g.orders(s).includes('QR'));
  assert(g.orders(s).includes('PR'));
  const mark=g.step(s,'QS',5,unit);
  assert.equal(mark.freeze[0].at,'S');
  assert(!g.orders(mark).includes('SR'));
  const route=opening.concat(...Array(5).fill(['PR','..','QP','..']));
  route[5]='CB';
  assert.deepEqual(replay(route,unit).score,[72,20,9]);
  assert.equal(replay(route,z).illegal,5);
});
test('rivals respect restrictions on both evaluated moves and awards stay immutable',()=>{
  const plan=g.references[0];
  let s=g.initial(z), active=0;
  for (const [i,m] of plan.entries()) {
    const before=structuredClone(s);
    s=g.step(s,m,i+1,z,e=>{
      const p=e.actor==='V'?1:2, mark=e.before.freeze[p];
      if (!mark) return;
      active++;
      const b=e.before.bids[p].slice();
      for (const order of [e.action,e.followUp]) {
        assert(g.transfers(b,mark).includes(order));
        if (order!=='..') {
          b['PQRS'.indexOf(order[0])]--;
          b['PQRS'.indexOf(order[1])]++;
        }
        assert(b['PQRS'.indexOf(mark.origin)]<=mark.limit);
      }
    });
    if ((i+1)%4) assert.deepEqual(s.past,before.past);
  }
  assert(active>0);
  assert.deepEqual(s.freeze,[null,null,null]);
});
test('crowding uses the greatest open difference rather than the absolute largest port',()=>{
  const s=g.initial(z);
  s.n=s.n.map((_,i)=>[[8,7,1,3,7,6,4,5,3,1,2,2][i],0,0,0]);
  const after=g.step(s,'..',1,z);
  assert(!after.edges.includes('BC'));
  assert(after.edges.includes('AB'));
  assert.deepEqual([after.n[1][0],after.n[2][0]],[6,2]);
});

test('the six-order route only wins the lesson and swaps preserve populations',()=>{
  assert(!replay(g.lesson,z).win);
  assert(g.verdict(play(g.lesson),'lesson').win);
  const layouts=new Set();
  for(let i=0;i<g.catalogSize;i++){
    const board=g.scenario(i);
    layouts.add(board.rows.join(' '));
    assert.deepEqual(board.rows.slice().sort(),z.rows.slice().sort());
  }
  assert.equal(layouts.size,g.catalogSize);
});

test('the two-step aid includes a legal follow-up for every first move',()=>{
  const events=[];
  g.step(g.initial(z),'..',1,z,e=>events.push(e));
  for(const e of events){
    assert.deepEqual(e.threats.map(x=>x.first),e.legal);
    assert.equal(e.threats.find(x=>x.first===e.action).followUp,e.followUp);
    const p='UVW'.indexOf(e.actor);
    for(const {first,followUp} of e.threats){
      const row=e.before.bids[p].slice();
      if(first!=='..'){row['PQRS'.indexOf(first[0])]--;row['PQRS'.indexOf(first[1])]++;}
      assert(g.transfers(row,e.before.freeze[p]).includes(followUp));
    }
  }
});
test('no published scenario has a known winning quiet ending',async()=>{
  const {readFileSync}=await import('node:fs');
  const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url)));
  const {rows}=read('docs/balance/ARGUS-quiet.json');
  const {boards}=read('scenarios.json');
  for(const b of boards)assert.equal(rows.find(x=>x.seed===b.seed).firstVerified,null);
  for(const {seed,firstVerified:x} of rows)if(x){
    const plan=x.plan.split(' ');
    assert(x.cutoff<=17 && plan.slice(x.cutoff).every(m=>m==='..'));
    assert.deepEqual(replay(plan,g.scenario(seed)),x.score);
    assert(x.score.win);
  }
});

test('a booking moves only the named guild and public crossings stay mixed',()=>{
  const z=g.winter(0,true,false),s=g.initial(z);
  assert(!g.legal(s,'FG'));
  assert(!g.legal(s,'FGS'));
  assert(g.legal(s,'FGQ'));
  const next=g.step(s,'FGQ',1,z);
  assert.deepEqual(next.n[5],[1,1,2,0]);
  assert.deepEqual(next.n[6],[0,2,1,2]);
  assert(!g.legal(next,'GFQ'));
  assert.deepEqual(g.step(s,'..',1,z).n,g.step(g.initial(g.scenario(0)),'..',1,g.scenario(0)).n);
});
test('two moves start after the last strait and preserve pledges',()=>{
  const z=g.winter(0,true,true);
  let s=g.initial(z);
  for(let t=1;t<=24;t++){
    let seen;
    s=g.step(s,'..',t,z,e=>{seen=e;});
    assert.equal(seen.twice,t>=18);
    assert(s.bids.every(b=>b.every(n=>n>=0)&&b.reduce((a,b)=>a+b)===7));
    for(const [i,mark] of s.freeze.entries())if(mark)assert(s.bids[i]['PQRS'.indexOf(mark.origin)]<=mark.limit);
  }
});

test('automatic-only wins and quiet prefixes are actual full Standard victories',async()=>{
  const {readFileSync}=await import('node:fs');
  const {rows,summary}=JSON.parse(readFileSync(new URL('../../docs/balance/ARGUS-automatic.json',import.meta.url)));
  assert.equal(rows.length,g.catalogSize);
  assert.equal(rows.filter(x=>x.automatic).length,summary.automatic);
  assert.equal(rows.filter(x=>x.coast).length,summary.coast);
  for(const [i,row] of rows.entries()){
    assert.equal(i,row.seed);
    if(row.automatic){
      const plan=row.automatic.split(' ');
      assert(!plan.some(m=>/^[A-L]/.test(m)));
      assert(replay(plan,g.scenario(i)).win);
    }
    if(row.coast){
      const {plan,cutoff}=row.coast;
      assert(cutoff<=17);
      assert(plan.split(' ').slice(cutoff).every(m=>m==='..'));
      assert(replay(plan.split(' '),g.scenario(i)).win);
    }
  }
});
