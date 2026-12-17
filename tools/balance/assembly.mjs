import {assembly,assemblyVersion,game,horizon} from './game.mjs';
import {replay} from './search.mjs';

// Assembly has a different victory test and rival. Check its own witness
// against the requested board before returning the scenario to a player.
export function dealAssembly(seed,catalogue){
  const z=assembly(seed);
  if(catalogue.game!==game || catalogue.rules!==assemblyVersion)throw Error('Wrong Assembly catalogue');
  const route=catalogue.routes[seed];
  if(route?.seed!==seed || typeof route.orders!=='string')throw Error('Missing Assembly proof for '+seed);
  const plan=route.orders.split(' ');
  if(plan.length!==horizon || !replay(plan,z).win)throw Error('Invalid Assembly proof for '+seed);
  return z;
}
