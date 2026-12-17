import * as g from './game.mjs';
import {split,pool,runInfo,measure} from './portfolio.mjs';
const {unseen}=split(process.argv.includes('--full'));
const boards=unseen.map(i=>g.scenario(i));
const stats=pool().map(plan=>({plan,
  byTarget:Object.fromEntries(Object.keys(g.targets).map(level=>[level,measure(plan,boards,false,level)])),
  ...(g.repair?{repair:measure(plan,boards,true)}:{})}));
console.log(JSON.stringify({...runInfo,unseen:unseen.length,stats},null,2));
