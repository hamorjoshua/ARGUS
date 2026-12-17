const intro=document.querySelector('#intro');
// Load motion-only tokens before the first turn, with a flat fallback.
for(const asset of ['isles',...'banner floe packet rosette'.split(' ').map(name=>'pieces/'+name)]){
  const art=new Image();
  art.onerror=()=>document.documentElement.classList.add('plain');
  art.src='./'+asset+'.webp';
}
const home=document.querySelector('#cover');
home.onclick=()=>intro.showModal();
intro.querySelector('.primary').onclick=()=>intro.close();
const visited=location.pathname+'-entered';
try {
  if(!sessionStorage.getItem(visited)) intro.showModal();
  intro.onclose=()=>{try{sessionStorage.setItem(visited,'yes')}catch{ /* Storage is optional. */ }};
} catch { intro.showModal(); }


// Every draggable object also has a keyboard and tap action.
export function drag(source,target,label,drop) {
  document.addEventListener('pointerdown',e=>{
    const from=e.target.closest(source);
    if(!from||from.disabled||!e.isPrimary||e.button!==0)return;
    let token,to;
    function move(p){
      if(p.pointerId!==e.pointerId)return;
      if(!token){
        if(Math.hypot(p.clientX-e.clientX,p.clientY-e.clientY)<8)return;
        token=document.createElement('span');
        token.className='dragging';
        token.textContent=label(from);
        document.body.append(token);
      }
      token.style.left=p.clientX+'px'; token.style.top=p.clientY+'px';
      to?.classList.remove('drop');
      to=document.elementFromPoint(p.clientX,p.clientY)?.closest(target);
      to?.classList.add('drop');
    }
    function end(p){
      if(p.pointerId!==e.pointerId)return;
      document.removeEventListener('pointermove',move);
      document.removeEventListener('pointerup',end);
      document.removeEventListener('pointercancel',end);
      if(!token)return;
      token.remove(); to?.classList.remove('drop');
      if(p.type==='pointercancel')return;
      const suppress=c=>{c.preventDefault();c.stopImmediatePropagation()};
      document.addEventListener('click',suppress,{capture:true,once:true});
      setTimeout(()=>document.removeEventListener('click',suppress,true),80);
      if(to&&!to.disabled)drop(from,to,p);
    }
    document.addEventListener('pointermove',move);
    document.addEventListener('pointerup',end);
    document.addEventListener('pointercancel',end);
  });
}

const wide=matchMedia('(min-width:910px)');
const expand=()=>document.querySelector('[data-wide]').open=wide.matches;
wide.addEventListener('change',expand);
expand();

export {play} from './steps.mjs';
