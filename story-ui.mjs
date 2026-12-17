// Vendored identically in the five standalone games.
// Draws a report from tools/balance/story.mjs: {title, lines:[{text, tone}]}.
export function tell(node,report,fresh=false){
  node.hidden=!report;
  if(!report)return;
  node.innerHTML='<h2></h2><ul></ul>';
  node.querySelector('h2').textContent=report.title;
  node.querySelector('ul').replaceChildren(...report.lines.map(({text,tone})=>{
    const li=document.createElement('li');
    if(tone)li.className=tone;
    li.textContent=text;
    return li;
  }));
  if(fresh){
    node.classList.remove('fresh');
    void node.offsetWidth;
    node.classList.add('fresh');
  }
}
// The outlook is one sentence that starts with a bold lead, such as "If you file:".
export function foresee(node,lead,text){
  node.replaceChildren();
  if(!text)return;
  const b=document.createElement('b');
  b.textContent=lead+' ';
  node.append(b,text);
}
