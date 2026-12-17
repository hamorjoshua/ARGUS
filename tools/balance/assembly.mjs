import {assembly,assemblyVersion,game,horizon,guildHalls,hallRows,seats} from './game.mjs';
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

// A vacant or opposing hall can still change hands through pledges.
// Only missing geography is permanent when the last strait closes.
export function mandates(state) {
  const halls=guildHalls(state), owners=seats(state);
  const present=hallRows(halls), held=hallRows(halls,owners);
  return ['Top','Middle','Bottom'].map((row,i)=>{
    const sites=[...new Set(halls.filter(site=>site!==null && Math.floor(site/4)===i))];
    const locations=sites.map(site=>'ABCDEFGHIJKL'[site]+' · '+['U','V','W','vacant'][owners[site]]);
    const count=owners.slice(4*i,4*i+4).filter(owner=>owner===0).length;
    const status=held[i]?'Held':present[i]?'Unheld':state.edges.length?'No hall':'Impossible';
    return {row,status,locations,count};
  });
}
