// Vendored identically in the five standalone games.
// Keywords in on-screen text get a dotted underline. Tap one for a short note anchored to it.
// Press and hold a button to read the note for the first keyword on it; a normal tap still plays.
// glossary: [{id, words:['Levy','levies'], title, text}]. Matching is case-sensitive. Longer phrases should come first.
const skip='button,select,option,input,textarea,summary,svg,script,style,dialog,.term,.termed,#term-note,[data-no-terms]';

export function createTerms(glossary,root=document.querySelector('main')){
  const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const pattern=new RegExp('(?<![\\w’\'])('+glossary.flatMap(t=>t.words).map(escape).join('|')+')(?![\\w’])','g');
  const find=word=>glossary.find(t=>t.words.includes(word));

  const note=document.createElement('div');
  note.id='term-note';
  note.setAttribute('role','tooltip');
  note.hidden=true;
  note.innerHTML='<b></b><p></p><i aria-hidden="true"></i>';
  document.body.append(note);
  let anchor=null;

  function open(term,target){
    note.querySelector('b').textContent=term.title;
    note.querySelector('p').textContent=term.text;
    note.hidden=false;
    anchor=target;
    place();
  }
  function close(){note.hidden=true;anchor=null;}
  // Prefer the space below the word. Keep the bubble on screen and point the arrow at the word.
  function place(){
    if(!anchor?.isConnected)return close();
    const a=anchor.getBoundingClientRect(), w=Math.min(300,innerWidth-16);
    note.style.width=w+'px';
    const h=note.offsetHeight, below=a.bottom+10+h<innerHeight||a.top-10-h<0;
    const left=Math.max(8,Math.min(innerWidth-w-8,a.left+a.width/2-w/2));
    note.style.left=left+'px';
    note.style.top=(below?a.bottom+10:a.top-10-h)+'px';
    note.dataset.side=below?'below':'above';
    note.style.setProperty('--arrow',Math.max(14,Math.min(w-14,a.left+a.width/2-left))+'px');
  }

  // Wrap each text node once. A single inline wrapper keeps flex layouts intact.
  function mark(node){
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT,{acceptNode:t=>
      !t.parentElement||t.parentElement.closest(skip)||!t.data.trim()?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    const found=[];
    for(let t=walker.nextNode();t;t=walker.nextNode()){pattern.lastIndex=0;if(pattern.test(t.data))found.push(t);}
    for(const t of found){
      const wrap=document.createElement('span');
      wrap.className='termed';
      let last=0;
      pattern.lastIndex=0;
      // Underline a keyword once per block, so repeated words stay plain.
      const block=t.parentElement.closest('p,li,td,th,h2,h3,article,section,div')??t.parentElement;
      for(const m of t.data.matchAll(pattern)){
        const term=find(m[0]);
        if(block.querySelector('.term[data-term="'+term.id+'"]')||wrap.querySelector('.term[data-term="'+term.id+'"]'))continue;
        wrap.append(t.data.slice(last,m.index));
        const span=document.createElement('span');
        span.className='term';
        span.dataset.term=term.id;
        span.tabIndex=0;
        span.setAttribute('role','button');
        span.setAttribute('aria-label',m[0]+', what this means');
        span.textContent=m[0];
        wrap.append(span);
        last=m.index+m[0].length;
      }
      wrap.append(t.data.slice(last));
      t.replaceWith(wrap);
    }
  }
  let queued=false;
  const observer=new MutationObserver(()=>{
    if(queued)return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;observer.disconnect();mark(root);watch();if(anchor)place();});
  });
  const watch=()=>observer.observe(root,{childList:true,subtree:true,characterData:true});
  mark(root);
  watch();

  document.addEventListener('click',e=>{
    const span=e.target.closest?.('.term');
    if(span){
      e.preventDefault();
      const term=glossary.find(t=>t.id===span.dataset.term);
      if(anchor===span)close();else open(term,span);
      return;
    }
    if(!note.contains(e.target))close();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')close();
    if((e.key==='Enter'||e.key===' ')&&e.target.classList?.contains('term')){e.preventDefault();e.target.click();}
  });
  addEventListener('resize',()=>anchor&&place());
  addEventListener('scroll',()=>anchor&&place(),true);

  // Press and hold a button for its keyword. The click that ends the hold is swallowed.
  let timer=null,start=null,swallow=false;
  document.addEventListener('pointerdown',e=>{
    const button=e.target.closest?.('button');
    clearTimeout(timer);
    swallow=false;
    if(!button||button.closest('#term-note,#tip-note,dialog'))return;
    // Join text nodes with spaces: a label split across elements must not run words together.
    const words=[],walk=document.createTreeWalker(button,NodeFilter.SHOW_TEXT);
    for(let t=walk.nextNode();t;t=walk.nextNode())words.push(t.data);
    pattern.lastIndex=0;
    const m=pattern.exec(words.join(' '));
    if(!m)return;
    start=[e.clientX,e.clientY];
    timer=setTimeout(()=>{swallow=true;open(find(m[0]),button);},480);
  },true);
  const cancel=()=>clearTimeout(timer);
  document.addEventListener('pointerup',cancel,true);
  document.addEventListener('pointercancel',cancel,true);
  document.addEventListener('pointermove',e=>{
    if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>8)cancel();
  },true);
  document.addEventListener('click',e=>{
    if(!swallow)return;
    swallow=false;
    e.preventDefault();
    e.stopImmediatePropagation();
  },true);
  document.addEventListener('contextmenu',e=>{if(e.target.closest?.('button'))e.preventDefault();});
  return {close};
}
