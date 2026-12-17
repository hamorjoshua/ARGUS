import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from './game.mjs';
import {report,outlook,pace} from './story.mjs';

function* periods(seed){
  const z=g.scenario(seed);
  let s=g.initial(z);
  for(let t=1;t<=g.horizon;t++){
    const legal=g.orders(s);
    const m=legal[(seed*13+t*5)%legal.length];
    let reply;
    const next=g.step(s,m,t,z,e=>{reply=e});
    yield {s,next,m,t,reply};
    s=next;
  }
}

test('turn reports match the engine period by period',()=>{
  for(const seed of [0,1,195,777,1151]){
    for(const {s,next,m,t,reply} of periods(seed)){
      const {title,lines}=report(s,next,m,t,reply);
      const text=lines.map(l=>l.text).join(' ');
      assert.ok(title.startsWith('Period '+t));
      assert.doesNotMatch(text,/undefined|NaN|null/);
      const vote=/Vote: you \+(\d+), Civic \+(\d+), League \+(\d+)/.exec(text);
      if(t%4===0)assert.deepEqual(vote.slice(1).map(Number),next.score.map((n,i)=>n-s.score[i]));
      else assert.equal(vote,null);
      if(!'ABCDEFGHIJKL'.includes(m[0])&&m!=='..')assert.match(text,/^You moved a pledge from/);
      for(const l of lines)assert.ok(l.text.split(/\s+/).length<=30,l.text);
      assert.match(outlook(s,next,reply,t),/You then hold \d+ seats?/);
    }
  }
});

test('pace names points, lead and rows',()=>{
  const s=g.initial(g.scenario(195));
  assert.match(pace(s,1),/^Points 0 \/ 72, not leading, 6 votes left\. Your seats by row: Top \d/);
});
