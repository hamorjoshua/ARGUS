// No stored solutions. Only return the board once a full winning line
// has passed the ordinary rules a second time.
import {scenario,catalogSize} from './game.mjs';
import {search,replay} from './search.mjs';
self.onmessage=({data:seed})=>{
  if(Number.isInteger(seed)&&seed>=0&&seed<catalogSize){
    const board=scenario(seed);
    for(const width of [8,16,32,64,128,256]){
      if(search(board,width).examples.some(({plan})=>replay(plan,board).win)){
        self.postMessage({board});
        self.close();
        return;
      }
    }
  }
  self.postMessage({error:'No verified win found for this seed. Try a different seed.'});
  self.close();
};
