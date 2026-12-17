// This module is shared by the five standalone boards. Only the ordered
// teaching list and the state snapshot come from the game.
// Pacing follows FORD: the opening tips (turn 1 only) run back to back and
// hold the board until read. From turn 2 on, at most one tip appears per
// turn, as a note that leaves the board usable and clears when the turn ends.
export function tip(id,title,text,anchor,applies,tutorial=false){
  return {id,title,text,anchor,applies,tutorial};
}
export function opening(id,title,text,anchor){
  return tip(id,title,text,anchor,s=>s.turn===1,true);
}
export function nextTip(list,read,state,blocked){
  if(!state || state.done || blocked)return;
  return list.find(t=>!read.has(t.id) && t.applies(state));
}

export function createTips(game,list){
  const key='board.tips.'+game+'.2';
  let saved;
  try { saved=JSON.parse(localStorage.getItem(key)) } catch { /* Private browsing. */ }
  const read=new Set(Array.isArray(saved?.read)?saved.read:[]);
  let enabled=saved?.enabled!==false, lastSave=saved?.lastSave;
  let current,active,activeTurn,anchor,highest=0,shown=0,frame,timer;
  const intro=document.querySelector('#intro');
  intro.querySelector('.pace').insertAdjacentHTML('afterend',`
    <div class="tip-settings">
      <label>Tips <select aria-label="Tips"><option value="on">On</option><option value="off">Off</option></select></label>
      <button type="button">Show every tip again</button>
    </div>`);
  const toggle=intro.querySelector('.tip-settings select');
  const reset=intro.querySelector('.tip-settings button');
  const log=document.createElement('details');
  log.className='tip-log';
  document.querySelector('main').append(log);
  const note=document.createElement('dialog');
  note.id='tip-note';
  note.setAttribute('aria-labelledby','tip-title');
  note.setAttribute('aria-describedby','tip-text');
  note.innerHTML=`<section><small>Tip</small><h2 id="tip-title"></h2>
    <p id="tip-text"></p><div><button class="ack" autofocus>Got it</button>
    <button class="off">Turn off tips</button></div></section>`;
  const notice=document.createElement('div');
  notice.className='tip-notice';
  notice.setAttribute('role','status');
  document.body.append(note,notice);

  function record(){
    toggle.value=enabled?'on':'off';
    const filed=list.filter(t=>read.has(t.id));
    log.innerHTML='<summary>Rules · Tips ('+filed.length+')</summary>';
    if(!filed.length)log.insertAdjacentHTML('beforeend','<p>Tips you read will appear here.</p>');
    for(const t of filed){
      const item=document.createElement('details');
      const title=document.createElement('summary'),text=document.createElement('p');
      title.textContent=t.title;
      text.textContent=t.text;
      item.append(title,text);
      log.append(item);
    }
  }
  function save(){
    try { localStorage.setItem(key,JSON.stringify({enabled,read:[...read],lastSave})) }
    catch { /* The in-memory set still lasts for this tab. */ }
    record();
  }

  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function position(reveal=false){
    if(!note.open)return;
    const gap=16,margin=12,width=innerWidth;
    const safe=parseFloat(getComputedStyle(document.body,'::before').height)||0;
    const height=innerHeight-(parseFloat(getComputedStyle(note).getPropertyValue('--bottom'))||0);
    const w=note.offsetWidth,h=note.offsetHeight;
    let box=anchor?.getBoundingClientRect();
    if(box && reveal===true){
      // Make room below large boards, even when they start at the very top
      // of the document. Prefer the side that needs less scrolling.
      const need=h+gap+margin;
      const down=need-(height-box.bottom),up=need-(box.top-safe);
      if(down>0 && up>0){
        const canRise=scrollY>=up;
        const canDrop=scrollY+innerHeight+down<=document.documentElement.scrollHeight;
        window.scrollBy({top:canRise && (!canDrop || up<down)?-Math.ceil(up):Math.ceil(down),behavior:'instant'});
        box=anchor.getBoundingClientRect();
      }
    }
    const x=box?clamp(box.left+box.width/2,margin,width-margin):width/2;
    const left=clamp(x-w/2,margin,width-w-margin);
    let top=height-h-gap;
    delete note.dataset.arrow;
    if(box && box.bottom>safe && box.top<height && box.right>0 && box.left<width){
      const below=height-box.bottom,above=box.top-safe;
      const down=below>=h+gap+margin || below>=above;
      top=down?box.bottom+gap:box.top-h-gap;
      note.dataset.arrow=down?'up':'down';
      note.style.setProperty('--pin',clamp(x-left,16,w-16)+'px');
    }
    note.style.left=left+'px';
    note.style.top=clamp(top,safe+margin,height-h-margin)+'px';
  }
  function present(tip){
    active=tip;
    activeTurn=current.turn;
    note.dataset.tip=tip.id;
    if(current.turn>1){
      shown=current.turn;
      lastSave=current.saveId;
    }
    note.querySelector('h2').textContent=tip.title;
    note.querySelector('p').textContent=tip.text;
    const target=typeof tip.anchor==='function'?tip.anchor(current):tip.anchor;
    anchor=typeof target==='string'?document.querySelector(target):target;
    if(!anchor?.getClientRects().length)anchor=null;
    if(anchor){
      anchor.classList.add('tip-focus');
      anchor.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    }
    if(tip.tutorial)note.showModal();
    else note.show();
    note.querySelector('section').scrollTop=0;
    position(true);
  }
  function schedule(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      if(!enabled||active||!current||document.querySelector('dialog[open],.playing,[inert]'))return;
      const blocked=current.turn<highest || shown===current.turn ||
        (current.saveId && current.saveId===lastSave);
      const tip=nextTip(list,read,current,blocked);
      if(tip)present(tip);
    });
  }
  function dismiss(disable){
    if(!active)return;
    read.add(active.id);
    active=null;
    anchor?.classList.remove('tip-focus');
    anchor=null;
    note.close();
    if(disable){
      enabled=false;
      notice.textContent='Tips off. Tap the game title and choose Tips → On.';
      clearTimeout(timer);
      timer=setTimeout(()=>notice.textContent='',4400);
    }
    save();
    schedule();
  }
  note.querySelector('.ack').onclick=()=>dismiss(false);
  note.querySelector('.off').onclick=()=>dismiss(true);
  note.oncancel=e=>{e.preventDefault();dismiss(false)};
  toggle.onchange=()=>{enabled=toggle.value==='on';notice.textContent='';save()};
  reset.onclick=()=>{
    read.clear();enabled=true;shown=0;highest=current?.turn??0;lastSave=null;
    save();
    intro.close();
  };
  for(const dialog of document.querySelectorAll('dialog:not(#tip-note)')){
    dialog.addEventListener('close',schedule);
  }
  window.addEventListener('resize',()=>position(true));
  window.addEventListener('scroll',position,true);
  record();
  return {
    restart(){highest=shown=0;current=null;lastSave=null},
    update(state){
      current=state;
      highest=Math.max(highest,state.turn);
      // A later tip never blocks play. Signing the turn files it as read.
      if(active && !active.tutorial && state.turn!==activeTurn)dismiss(false);
      else if(active)position();
      // Only MIDAS restores a signed campaign. Migrate once, independently
      // of that campaign's save. Never edit orders or the board itself.
      if(!saved && state.legacy){
        for(const t of list)if(t.tutorial || (!state.done && t.applies(state)))read.add(t.id);
        lastSave=state.saveId;
        shown=state.turn;
        save();
      }
      saved=true;
      schedule();
    }
  };
}
