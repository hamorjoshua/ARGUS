import {guildHalls,hallRows,seats,step} from './game.mjs';

// A teaching position, stopped before the final boat. No answer is supplied.
export const opening='HL QR QS DC PR CB RQ HD QR JK RS FB IE QR CG ..'.split(' ');

export function leaders(s){
  return [...'PQRS'].map((guild,i)=>{
    const high=Math.max(...s.n.map(row=>row[i]));
    const sites=s.n.flatMap((row,j)=>row[i]===high?[j]:[]);
    return {guild,sites,high};
  });
}

export function danger(state,t,z){
  let end=state;
  while(end.edges.length)end=step(end,'..',++t,z);
  return mandates(end).filter(row=>!row.locations.length).map(row=>row.row);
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

// Compare both endpoints so the marker also follows the automatic packet.
export function crossing(before,after){
  const sites='ABCDEFGHIJKL';
  const edge=before.edges.find(e=>!after.edges.includes(e));
  if(!edge)return null;
  const origin=[...edge].find(site=>{
    const i=sites.indexOf(site);
    return before.n[i].some((n,j)=>n>after.n[i][j]);
  });
  const dest=origin&&(origin===edge[0]?edge[1]:edge[0]);
  return {edge,origin,dest,text:origin?origin+' → '+dest:edge+' closes empty'};
}
