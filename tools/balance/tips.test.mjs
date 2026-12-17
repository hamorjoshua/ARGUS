import test from 'node:test';
import assert from 'node:assert/strict';
import {nextTip} from '../../tips.mjs';
import {hints} from '../../hints.mjs';

test('opening notes follow teaching order, respect dialogs and stop at settlement',()=>{
  assert.equal(hints.length,13);
  assert.equal(new Set(hints.map(t=>t.id)).size,hints.length);
  for(const t of hints){
    assert.ok(t.title.split(' ').length>=2 && t.title.split(' ').length<=4,t.title);
    assert.ok(t.text.split('.').length<=4,t.id);
  }
  const read=new Set(),state={turn:1};
  assert.equal(nextTip(hints,read,state,true),undefined);
  assert.equal(nextTip(hints,read,{...state,done:true}),undefined);
  for(const t of hints.filter(t=>t.tutorial && t.applies(state))){
    assert.equal(nextTip(hints,read,state),t);
    read.add(t.id);
  }
  assert.ok(read.size>=4);
});
