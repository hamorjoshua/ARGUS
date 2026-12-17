// Vendored identically in the five standalone games. Times are in normal-speed ms.
const speedKey='board-motion';
const speed=document.createElement('label');
speed.className='pace';
speed.innerHTML='Playback <select aria-label="Playback speed"><option value="1">Normal</option><option value="2">Half speed</option><option value="0">Instant</option></select>';
const picker=speed.querySelector('select');
document.querySelector('#intro .primary').before(speed);
function readPace(){
  try { picker.value=localStorage.getItem(speedKey)??'1' } catch { /* Session only. */ }
  if(!picker.value)picker.value='1';
}
readPace();
window.addEventListener('storage',readPace);
picker.onchange=()=>{try{localStorage.setItem(speedKey,picker.value)}catch{/* Session only. */}};

// Each callback may schedule further cues relative to its own start.
// Resolve even on interruption. The authoritative game state is committed only here.
export function play(board,stage,resolve,duration=1000){
  const main=document.querySelector('main'),skip=document.querySelector('#skip');
  if(main.inert)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pace=Number(picker.value);
  if(!pace||reduced.matches||!Element.prototype.animate)return resolve();

  const actors=[],animations=[],timers=[];
  const events=new AbortController(),options={capture:true,signal:events.signal};
  const focus=document.activeElement,width=innerWidth;
  let done=false;
  function finish(){
    if(done)return;
    done=true;
    events.abort();
    timers.forEach(clearTimeout);
    animations.forEach(a=>a.cancel());
    actors.forEach(n=>n.remove());
    skip.hidden=true;
    main.inert=false;
    board.classList.remove('playing');
    resolve();
    if(document.activeElement===document.body&&focus?.isConnected)focus.focus({preventScroll:true});
  }
  function at(time,fn){
    timers.push(setTimeout(()=>{
      if(done)return;
      try{fn()}catch(error){finish();throw error}
    },time*pace));
  }
  function animate(node,frames,duration,delay=0,fill='forwards'){
    if(!node)return;
    animations.push(node.animate(frames,{duration:duration*pace,delay:delay*pace,fill,easing:'ease-in-out'}));
  }
  function fly(start,target,html,delay,duration){
    if(!start||!target)return;
    const a=start.getBoundingClientRect(),b=target.getBoundingClientRect();
    const piece=document.createElement('div');
    piece.className='flying';
    piece.innerHTML=html;
    piece.setAttribute('aria-hidden','true');
    document.body.append(piece);
    actors.push(piece);
    piece.style.left=a.x+(a.width-piece.offsetWidth)/2+'px';
    piece.style.top=a.y+(a.height-piece.offsetHeight)/2+'px';
    const x=b.x-a.x+(b.width-a.width)/2,y=b.y-a.y+(b.height-a.height)/2;
    const to='translate('+x+'px,'+y+'px)';
    animate(piece,[{opacity:0,transform:'translate(0,0)'},{opacity:1,offset:.12},
      {opacity:1,transform:to,offset:.92},{opacity:0,transform:to}],duration,delay,'both');
  }
  board.scrollIntoView({block:'nearest',behavior:'instant'});
  board.classList.add('playing');
  main.inert=true;
  skip.hidden=false;
  skip.focus({preventScroll:true});
  document.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();finish()},options);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')finish()},options);
  reduced.addEventListener('change',finish,options);
  window.addEventListener('resize',()=>{if(innerWidth!==width)finish()},options);
  try{
    stage({fly,animate,at});
    timers.push(setTimeout(finish,duration*pace));
  }catch(error){finish();throw error}
}
