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
export const hints=[
  opening('islands','The islands','Each figure is a guild member. The largest bloc wins the island’s seat. A tie leaves it vacant.','#map'),
  opening('guilds','Guild ropes','Each guild backs the party with the most pledges on its rope. Its members count for that party. A tied leader keeps the guild.','.guilds'),
  opening('freeze','The freeze','One strait freezes each period through 17. A boat carries one member of every guild present and the strait closes behind it.','.lane:not(.ice)'),
  opening('sail','Set sail','Drag between islands and choose Set sail, move a pledge or wait. If you don’t sail, the packet takes the most lopsided crossing for you.','#commit'),
  tip('reply','Rival replies','Civic replies in odd periods and League in even ones. Watch their knots to see which pledge moves.',
    '.guilds .party1',s=>s.turn===2,true),
  tip('halls','Guild halls','A guild’s hall is its largest settlement. A tie leaves it without a hall. Win the island’s seat to hold the hall.',
    '.island:has(.banner)',s=>s.turn>=2 && s.hall,true),
  tip('rows','Parliament rows','Win two seats in every row, including one hall seat marked with a peak. You must also beat both rivals.',
    '#mandates',s=>s.turn>=2,true),
  tip('pledge','Moving a pledge','Drag a knot between ropes to move a pledge instead of sailing. Check which guild changes sides in the preview.',
    s=>'[data-token="'+swing(s)+'"]',s=>s.turn>=2 && !!swing(s)),
  tip('vote','The vote','Parliament votes in periods 4, 8, 12, 16, 20 and 24. Earn one point per seat, plus one for each seat kept from the last vote.',
    '#points',s=>s.turn>=3),
  tip('caps','Pledge caps','After a vote, a party’s strongest bid above three gives one pledge to its weakest guild. The clamp caps that bid at its new level through the next vote.',
    '.clamp',s=>s.turn>4 && s.state.freeze.some(Boolean)),
  tip('packet','The packet’s aim','The faint packet sails toward the biggest population gap. Sail first to prevent it costing you a seat.',
    '.phantom',s=>s.turn>1 && losesSeat(s)),
  tip('last','Last crossing','The sea closes after period 17. Choose your crossing now, before only pledges can move the vote.',
    ()=>document.querySelector('.lane:not(.ice)')||'.phantom',s=>s.turn>=16 && s.state.edges.length>0),
  tip('final','The final vote',`Finish period 24 with ${targets.standard} points or more and a lead over both rivals. Take two seats in every row, including a hall seat.`,
    '#points',s=>s.turn>=21)
];
