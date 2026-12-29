import {SeelenCommand as C,SeelenEvent as E,invoke,subscribe} from '@seelen-ui/lib'
import {core} from '@seelen-ui/lib/tauri'

// Windows controls already represented by dedicated buttons in the rail.
const controls=new Set([
  '7820ae73-23e3-4229-82c1-e41cb67d5b9c',
  '7820ae74-23e3-4229-82c1-e41cb67d5b9c',
  '7820ae75-23e3-4229-82c1-e41cb67d5b9c'
])

export async function watchTray(dismiss){
  const tray=document.getElementById('tray')
  const buttons=new Map()
  let updated=false,closeTimer
  function send(id,action){
    clearTimeout(closeTimer)
    if(dismiss){
      // Keep the overview alive long enough to receive a second click.
      if(action==='LeftClick')closeTimer=setTimeout(dismiss,500)
      else dismiss()
    }
    invoke(C.SendSystemTrayIconAction,{id,action}).catch(e=>console.warn('Dusk tray action',String(e)))
  }
  function create(id){
    const b=document.createElement('button')
    b.onclick=e=>send(id,e.detail===2?'LeftDoubleClick':'LeftClick')
    b.oncontextmenu=e=>{e.preventDefault();send(id,'RightClick')}
    const icon=document.createElement('img')
    icon.alt=''
    icon.draggable=false
    icon.onerror=()=>{icon.hidden=true}
    b.append(icon,document.createElement('span'))
    return b
  }
  function render(items){
    const visible=items.filter(i=>i.isVisible && !controls.has(i.guid?.toLowerCase()))
    const ids=new Set(visible.map(i=>i.sessionId))
    for(const [id,b] of buttons)if(!ids.has(id)){b.remove();buttons.delete(id)}
    visible.forEach((item,index)=>{
      const id=item.sessionId
      const b=buttons.get(id)||create(id)
      buttons.set(id,b)
      const name=item.executablePath?.split(/[\\/]/).pop().replace(/\.exe$/i,'') || 'App'
      b.setAttribute('aria-label',item.tooltip||name)
      const icon=b.firstChild
      b.lastChild.textContent=name[0].toUpperCase()
      icon.classList.toggle('glyph',item.isGlyph)
      const src=item.iconPath?core.convertFileSrc(item.iconPath)+'?v='+encodeURIComponent(item.iconImageHash||''):''
      if(icon.dataset.src!==src){
        icon.dataset.src=src
        icon.hidden=!src
        if(src)icon.src=src
      }
      if(tray.children[index]!==b)tray.insertBefore(b,tray.children[index]||null)
    })
    tray.hidden=!visible.length
  }
  await subscribe(E.SystemTrayChanged,({payload})=>{updated=true;render(payload)})
  const initial=await invoke(C.GetSystemTrayIcons)
  if(!updated)render(initial)
  console.info('Dusk tray loaded '+buttons.size+' icons')
}
