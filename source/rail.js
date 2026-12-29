const el=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
const button=(text,title,action,cls='')=>{
  const b=el('button',cls,text);b.title=title;b.setAttribute('aria-label',title);b.onclick=action;return b
}
const img=(src,cls='')=>{const x=el('img',cls);x.alt='';x.src=src;x.draggable=false;return x}
const glyphs={
 star:'M12 2Q14 10 22 12Q14 14 12 22Q10 14 2 12Q10 10 12 2Z',
 search:'M16 10A6 6 0 1 1 4 10A6 6 0 1 1 16 10M14.4 14.4L21 21',
 photo:'M3 5H11M3 5V20H21V15M4 17L9 12L13 16L16 13L20 17M20 6A3 3 0 1 1 14 6A3 3 0 1 1 20 6M19 8L22 11',
 music:'M19 15V4L10 6V17M10 17A3 3 0 1 1 4 17A3 3 0 1 1 10 17M19 15A3 3 0 1 1 13 15A3 3 0 1 1 19 15',
 power:'M12 2V11M6 5A9 9 0 1 0 18 5',
 board:'M2 5H22V19H2ZM5 9H5.1M9 9H9.1M13 9H13.1M17 9H17.1M6 12H6.1M10 12H10.1M14 12H14.1M18 12H18.1M8 15H16',
 pin:'M8 3H16L15 10L18 14H6L9 10ZM12 14V21',
 wifi:'M2 8Q12 0 22 8M5 12Q12 6 19 12M8 16Q12 12 16 16M12 20H12.1',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 blue:'M6 7L17 17L12 22V2L17 7L6 17',
}
for(const b of document.querySelectorAll('[data-icon]')){
  const name=b.dataset.icon
  b.setAttribute('aria-label',b.title)
  b.innerHTML='<svg viewBox="0 0 24 24" fill="'+(name==='star'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>'
}
const focusedRow=d=>d.workspaces.find(r=>r.some(w=>w.id===d.active_workspace))||d.workspaces[0]
function iconFor(icons,app){
  if(!app || !icons)return null
  const i=icons.getIcon({umid:app.umid||null,path:app.relaunch?.icon||app.process?.path||app.path||null})
  return i?.base||i?.dark||i?.light
}

export {el,button,img,focusedRow,iconFor}
export function renderRail(workspaces,current,windows,icons,go,panel){
  const levels=document.getElementById("levels")
  levels.replaceChildren()
  const rows=[]
  const byId=new Map(windows.map(w=>[w.id,w]))
  for(const [index,ws] of workspaces.slice(0,10).entries()){
    const n=index+1
    const entries=ws.windows.map(id=>byId.get(id)||{id,appName:'Window'})
    const label=(ws.name || 'Workspace '+n)+'  ·  Win + '+n%10+(entries.length?'  ·  '+entries.map(a=>a.appName).join(', '):'')
    const node=button('',label,()=>go(index))
    if(ws.id===current){node.classList.add('current');node.setAttribute('aria-current','true')}
    const ico=iconFor(icons,entries[0])
    if(ico)node.append(img(ico))
    else if(entries.length)node.textContent=n
    levels.append(node)
    rows.push({index,n,entries,label,ws})
  }
  const time=button('','Calendar',()=>panel('calendar-popup'));time.id='tiny';levels.append(time)
  return rows
}
