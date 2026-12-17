import {tip,opening} from './tips.mjs';
import {targets,transfers,step,seats} from './tools/balance/game.mjs';

// Compare to waiting with the same automatic packet and rival reply rules.
function swing({state,turn,board,wait}){
  for(const move of transfers(state.bids[0],state.freeze[0])){
    if(move==='..')continue;
    const after=step(state,move,turn,board);
    const guild=after.a.findIndex((a,i)=>a!==wait.a[i] && move.includes('PQRS'[i]));
    if(guild!==-1)return 'PQRS'[guild];
  }
}
function losesSeat({state,wait,auto}){
  if(!auto?.origin)return false;
  // Keep the original allegiance to isolate the boat from pledge changes.
  const moved=seats(wait,state.a);
  return seats(state).some((p,i)=>p===0 && moved[i]!==0);
}
// Teaching order: the goal first, then one idea per tip. Three opening tips
// run before the first move; after that the game shows at most one a turn.
export const hints=[
  opening('goal','Your goal',`Win seats in Parliament. By period 24, score ${targets.standard} points, beat both rivals, and hold two seats in every row, one of them a hall.`,'#stakes'),
  opening('seats','How seats work','Each figure belongs to a guild, and each guild sides with the party holding most of its pledges. An island’s seat goes to the biggest side.','#map'),
  opening('sail','Your move','Drag between two islands to send a boat. It carries one member of each guild on board, then ice closes that crossing. Or wait.','#commit'),
  tip('reply','Rivals answer','After each of your moves, a rival moves one pledge. Civic moves in odd periods, League in even ones.',
    '.guilds .party1',s=>s.turn===2),
  tip('packet','The packet','If you don’t sail, this packet sails for you, from a crowded island to an emptier one. Sail first to stop it.',
    '.phantom',s=>s.turn>1 && losesSeat(s)),
  tip('pledge','Move a pledge','Instead of sailing, drag a knot to another rope. One pledge can swing a whole guild to your side.',
    s=>'[data-token="'+swing(s)+'"]',s=>s.turn>=2 && !!swing(s)),
  tip('halls','Guild halls','A guild’s hall is on its most populated island. Win that island’s seat to hold the hall.',
    '.island:has(.banner)',s=>s.turn>=2 && s.hall),
  tip('rows','Parliament rows','Each bench is one row of islands. You need two seats in every row, one of them a hall seat.',
    '#mandates',s=>s.turn>=2),
  tip('vote','The vote','Parliament votes every fourth period. Each seat you hold scores 1, plus 1 more if you held it at the last vote.',
    '#points',s=>s.turn>=3),
  tip('caps','Pledge caps','After a vote, a party with over 3 pledges in one guild moves one to its weakest guild. It can’t add to that guild until the next vote.',
    '.clamp',s=>s.turn>4 && s.state.freeze.some(Boolean)),
  tip('last','Last crossing','The last strait freezes in period 17. After that, only pledges can change the vote.',
    ()=>document.querySelector('.lane:not(.ice)')||'.phantom',s=>s.turn>=16 && s.state.edges.length>0),
  tip('final','The finish',`At period 24 you need ${targets.standard} points, a lead over both rivals, and two seats in every row including a hall seat.`,
    '#points',s=>s.turn>=21)
];
