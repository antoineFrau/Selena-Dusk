import {updateClock} from './clock.js'
import {Widget,IconPackManager,SeelenCommand as C,SeelenEvent as E,invoke,subscribe} from '@seelen-ui/lib'
import {core} from '@seelen-ui/lib/tauri'
import {calculate} from './math.js'
import {navigate} from './navigation.js'

const widget=Widget.self
await widget.init({normalizeDevicePixelRatio:true,hideOnFocusLoss:false,useThemes:false,closeOnHide:false})
// Overlay windows start non-focusable in Seelen. Take input only when shown.
await widget.window.setFocusable(true).catch(e=>console.warn('Dusk keyboard focus',String(e)))
const $=id=>document.getElementById(id)
const query=$('query')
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
$('sky').style.backgroundImage='url("'+core.convertFileSrc(widget.def.metadata.path+'\\dusk.png')+'")'
$('sky').classList.toggle('plain',localStorage.getItem('dusk-plain')==='1')
let noticeTimer
function notice(s){clearTimeout(noticeTimer);$('notice').hidden=false;$('notice').textContent=s;noticeTimer=setTimeout(()=>$('notice').hidden=true,2400)}
const close=()=>widget.hide()
async function panel(name){
  const [x,y]=await invoke(C.GetMousePosition)
  await close()
  await invoke(C.TriggerWidget,{payload:{id:'@seelen/'+name,desiredPosition:{x,y},alignX:'Center',alignY:'Center'}})
}
let current,monitor,workspaces=[],windows=[],previews={},apps=[],icons,clock,opening=false
let cursor=0,navigating=false
function markWorkspace(){
  const cells=$('cards').children
  for(let i=0;i<cells.length;i++)cells[i].classList.toggle('chosen',i===cursor)
  $('navigate').hidden=!navigating||!!query.value
  const name='Workspace '+(cursor+1)
  if($('destination').textContent!==name)$('destination').textContent=name
}
function move(key){
  cursor=navigate(cursor,key,workspaces.length)
  navigating=cursor>=0
  query.focus({preventScroll:true})
  markWorkspace()
}
const focusedRow=d=>d.workspaces.find(r=>r.some(w=>w.id===d.active_workspace))||d.workspaces[0]
function appIcon(app){
  if(!app || !icons)return null
  const i=icons.getIcon({umid:app.umid||null,path:app.relaunch?.icon||app.process?.path||app.path||null})
  return i?.base||i?.dark||i?.light
}
async function go(index){
  if(!workspaces[index])return notice('Workspace unavailable on this display')
  const workspaceId=workspaces[index].id
  await close()
  if(workspaceId!==current)await invoke(C.SwitchWorkspace,{workspaceId})
}
function draw(){
  const cards=$('cards'),levels=$('levels')
  cards.replaceChildren();levels.replaceChildren()
  const byId=new Map(windows.map(w=>[w.id,w]))
  for(const [index,ws] of workspaces.slice(0,10).entries()){
    const n=index+1
    const entries=ws.windows.map(id=>byId.get(id)||{id,appName:'Window'})
    const label=(ws.name || 'Workspace '+n)+'  ·  Win + '+n%10+(entries.length?'  ·  '+entries.map(a=>a.appName).join(', '):'')
    const card=button('',label,()=>go(index),'slot')
    const node=button('',label,()=>go(index))
    if(ws.id===current){card.classList.add('active');node.classList.add('current');card.setAttribute('aria-current','true')}
    const ico=appIcon(entries[0])
    if(ico)node.append(img(ico))
    else if(entries.length)node.textContent=n
    levels.append(node)
    if(!entries.length) card.append(el('span','number',ws.name||n))
    else {
      if(entries.length>=4)card.classList.add('many')
      for(const win of entries.slice(0,6)){
        const shot=el('span','shot')
        const snap=previews[win.id]?.data
        if(snap)shot.append(img('data:image/webp;base64,'+snap,'preview'))
        else shot.append(el('span','caption',win.appName))
        const logo=el('span','app')
        const src=appIcon(win)
        if(src)logo.append(img(src));else logo.textContent=win.appName?.[0]||'◇'
        shot.append(logo);card.append(shot)
      }
      card.append(el('span','index',String(n)+(entries.length>6?'  +'+(entries.length-6):'')))
    }
    cards.append(card)
  }
  const time=button('','Calendar',()=>panel('calendar-popup'));time.id='tiny';levels.append(time)
  markWorkspace()
  updateClock()
}
let options=[],selected=0
function highlight(){
  Array.from($('matches').children).forEach((b,i)=>b.classList.toggle('picked',i===selected))
}
const setQuery=s=>{query.value=s;query.focus();search()}
function search(){
  const q=query.value.trim().toLowerCase(),menu=$('matches')
  menu.replaceChildren();selected=0;menu.hidden=!q;options=[]
  $('navigate').hidden=!navigating||!!query.value
  if(!q)return
  const result=calculate(q)
  if(result!=null)options.push({name:'= '+result,kind:'Use result',action:()=>setQuery(result)})
  if(/^(10|[0-9])$/.test(q)){
    const idx=Number(q||0)||10
    options.push({name:'Workspace '+idx,kind:'Switch',action:()=>go(idx-1)})
  }
  for(const win of windows){
    if(options.length>=4)break
    if(![win.appName,win.title].some(t=>t?.toLowerCase().includes(q)))continue
    const idx=workspaces.findIndex(ws=>ws.windows.includes(win.id))
    if(idx<0)continue
    options.push({name:win.title||win.appName,kind:'Workspace '+(idx+1),icon:appIcon(win),action:async()=>{
      await go(idx)
      await invoke(C.WegToggleWindowState,{id:win.id,wasFocused:false})
    }})
  }
  const matches=apps.filter(a=>a.display_name?.toLowerCase().includes(q))
  matches.sort((a,b)=>a.display_name.toLowerCase().indexOf(q)-b.display_name.toLowerCase().indexOf(q)||a.display_name.length-b.display_name.length)
  for(const a of matches){
    if(options.length>=7)break
    if(options.some(o=>o.name===a.display_name))continue
    options.push({name:a.display_name,kind:'Open app',icon:appIcon(a),action:async()=>{
      await close()
      await invoke(C.OpenFile,{path:a.umid?'shell:AppsFolder\\'+a.umid:a.path})
    }})
  }
  if(!options.length)menu.append(el('div','empty','No matching app or window'))
  options.forEach((v,i)=>{
    const b=button('',v.name,()=>run(i))
    if(v.icon)b.append(img(v.icon))
    b.append(el('span','name',v.name),el('small','',v.kind));menu.append(b)
  })
  highlight()
}
async function run(i=selected){try{await options[i]?.action()}catch(e){console.warn('Action unavailable',String(e))}}
query.oninput=search
function escape(){if(query.value)setQuery('');else close()}
function advance(delta){if(options.length){selected=(selected+delta+options.length)%options.length;highlight()}}
document.addEventListener('keydown',e=>{
  if(e.isComposing || e.metaKey || e.ctrlKey || e.altKey)return
  if(e.key==='Escape'){e.preventDefault();escape();return}
  if(!query.value && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
    e.preventDefault();move(e.key);return
  }
  if(e.target!==query)return
  if(e.key==='Enter'){e.preventDefault();if(!e.repeat)query.value?run():go(cursor)}
  if(['ArrowUp','ArrowDown'].includes(e.key) && options.length){e.preventDefault();advance(e.key==='ArrowDown'?1:-1)}
})
const rows=[
  ['Esc',...Array.from({length:12},(_,i)=>'F'+(i+1)),'⌫','Del'],
  ['\x60',...'1234567890-=','⌫'],
  ['Tab',...'qwertyuiop[]','\\'],
  ['Caps',..."asdfghjkl;'",'↵'],
  ['Shift',...'zxcvbnm,./','Shift'],
  ['Ctrl','Alt','Space','←','→','Menu']
]
const units={Tab:1.55,'\\':1.45,'⌫':2,Caps:1.8,'↵':2.2,Shift:2.5,Ctrl:1.3,Alt:1.25,Space:8.2,Menu:1.5}
const functions=['Workspace 1','Workspace 2','Workspace 3','Workspace 4','Workspace 5','Workspace 6','Workspace 7','Workspace 8','Workspace 9','Workspace 10','Calendar','Power menu']
let shift=false,caps=false,ctrl=false,alt=false
const keys=[]
function label(key){
  if(key.length!==1)return key
  if(/[a-z]/.test(key))return shift!==caps?key.toUpperCase():key
  const k='\x601234567890-=[]\\;\' ,./',v='~!@#$%^&*()_+{}|:" <>?'
  return shift && k.includes(key)?v[k.indexOf(key)]:key
}
function syncKeys(){
  for(const [b,key] of keys){
    b.textContent=label(key)
    b.classList.toggle('lit',!!({Shift:shift,Caps:caps,Ctrl:ctrl,Alt:alt})[key])
  }
}
function keypress(key){
  query.focus()
  if(/^F\d+$/.test(key)){
    const n=Number(key.slice(1));return n<=10?go(n-1):panel(n===11?'calendar-popup':'power-menu')
  }
  let a=query.selectionStart,b=query.selectionEnd
  switch(key){
    case 'Shift':shift=!shift;break
    case 'Caps':caps=!caps;break
    case 'Ctrl':ctrl=!ctrl;break
    case 'Alt':alt=!alt;break
    case 'Menu':return panel('quick-settings')
    case 'Esc':return escape()
    case 'Tab':advance(shift?-1:1);break
    case '↵':return query.value?run():go(cursor)
    case '←':case '→':{if(!query.value)return move(key==='←'?'ArrowLeft':'ArrowRight');let p=key==='←'?Math.max(0,a-1):b+1;query.setSelectionRange(p,p);break}
    default:{
      if(alt && /^[0-9]$/.test(key))return go((+key+9)%10)
      if(ctrl && key==='a')query.select()
      else if(ctrl && (key==='l'||key==='u'))setQuery('')
      else{
        const erase=key==='⌫'||key==='Del'
        if(a===b && erase){if(key==='⌫')a=Math.max(0,a-1);else b++}
        if(erase || query.value.length<160)query.setRangeText(erase?'':key==='Space'?' ':label(key),a,b,'end')
        search()
      }
      ctrl=alt=shift=false
    }
  }
  syncKeys()
}
rows.forEach((list,j)=>{
  const row=el('div','row')
  list.forEach((k,i)=>{
    const label=j===0 && i>=1 && i<=12?functions[i-1]:k==='Alt'?'Alt + digit switches workspace':k==='Ctrl'?'Ctrl + A selects all. Ctrl + U clears.':k
    const b=button(k,label,()=>keypress(k))
    b.style.setProperty('--w',j===0?1:units[k]||1)
    b.tabIndex=-1;b.onmousedown=e=>e.preventDefault()
    row.append(b);keys.push([b,k])
  })
  $('keys').append(row)
})
const pin=document.querySelector('[data-do=pin]')
function keyboardVisible(show){$('keyboard').hidden=!show;localStorage.setItem('dusk-board',show?'1':'0')}
pin.classList.toggle('lit',localStorage.getItem('dusk-pin')==='1')
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b){if(e.target.matches('main,#sky'))close();return}
  if(b.dataset.open)return panel(b.dataset.open)
  switch(b.dataset.do){
    case 'search':query.focus();if(options.length)run();break
    case 'pin':localStorage.setItem('dusk-pin',pin.classList.toggle('lit')?'1':'0');break
    case 'keyboard':keyboardVisible($('keyboard').hidden);query.focus();break
    case 'background':localStorage.setItem('dusk-plain',$('sky').classList.toggle('plain')?'1':'0');break
    case 'close':close();break
  }
})
async function show(){
  if(widget.visible)return close()
  if(opening)return
  opening=true
  try {
    const [displays,[x,y],desks,wins,shots,items,pack]=await Promise.all([
      invoke(C.SystemGetMonitors),invoke(C.GetMousePosition),invoke(C.StateGetVirtualDesktops),
      invoke(C.GetUserAppWindows),invoke(C.GetUserAppWindowsPreviews).catch(()=>({})),
      invoke(C.GetStartMenuItems).catch(()=>[]),IconPackManager.create().catch(()=>null)])
    monitor=displays.find(({rect:r})=>x>=r.left && x<r.right && y>=r.top && y<r.bottom)||displays.find(d=>d.isPrimary)||displays[0]
    const d=desks.monitors[monitor.id]
    workspaces=focusedRow(d);current=d.active_workspace;windows=wins;previews=shots;icons=pack
    cursor=navigate(workspaces.findIndex(ws=>ws.id===current),'',workspaces.length)
    navigating=false
    apps=items.filter(a=>a.umid||/\.(lnk|exe)$/i.test(a.path))
    await widget.setPosition(monitor.rect)
    query.value='';search();draw();shift=caps=ctrl=alt=false;syncKeys()
    $('keyboard').hidden=!pin.classList.contains('lit')
    await widget.show();await widget.focus();query.focus()
    clearInterval(clock);clock=setInterval(updateClock,1000)
    console.info('Dusk overview '+innerWidth+'x'+innerHeight+' with '+workspaces.length+' workspaces, '+document.querySelectorAll('img.preview').length+' previews')
  }finally{opening=false}
}
widget.onVisibilityChange(visible=>{if(!visible){clearInterval(clock);$('matches').replaceChildren();$('cards').replaceChildren();$('levels').replaceChildren();apps=[];windows=[];previews={};options=[];query.value=''}})
await subscribe(E.VirtualDesktopsChanged,({payload})=>{
  if(!widget.visible || opening)return
  const d=payload.monitors[monitor.id]
  if(!d || d.active_workspace!==current){close();return}
  workspaces=focusedRow(d);draw()
})
await subscribe(E.UserAppWindowsPreviewsChanged,({payload})=>{if(widget.visible){previews=payload;draw()}})
await subscribe(E.UserAppWindowsChanged,({payload})=>{if(widget.visible){windows=payload;draw()}})
widget.onTrigger(()=>show().catch(e=>console.error('Dusk overview: '+String(e))))
await widget.ready({show:false})
