import {scenario} from './game.mjs';
import {replay,search} from './search.mjs';

const old=['QR','QR','SR','..',...Array(5).fill(['QR','..','..','..']).flat()];
old[5]='CB';
const detour=old.slice();
for(let i=4;i<24;i+=4) {
  detour[i]='PR';
  detour[i+2]='QP';
}
const results=[];
for(const policy of ['unit','cap']) {
  const z=scenario(0,policy);
  const {found,firstOrders,checkpointStates,examples}=search(z,48);
  results.push({policy,original:replay(old,z),detour:replay(detour,z),
    found,firstOrders,checkpointStates,examples});
}
console.log(JSON.stringify({old,detour,results},null,2));
