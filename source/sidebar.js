import {watchTray} from './tray.js'
import {watchWin} from './win.js'
import {Widget,IconPackManager,SeelenCommand as C,SeelenEvent as E,invoke,subscribe} from '@seelen-ui/lib'
import {focusedRow,renderRail} from './rail.js'
import {sidebarRect,fitsSidebar} from './edge.js'

const widget=Widget.self
await widget.init({normalizeDevicePixelRatio:true,useThemes:false,hideOnFocusLoss:false,closeOnHide:false})
const monitor=widget.decoded.monitorId
let bounds,revision=0,winDown=false
async function place(displays){
  const generation=++revision
  bounds=null
  if(widget.visible)await widget.hide()
  const screen=displays.find(d=>d.id===monitor)
  if(!screen || generation!==revision)return
  const target=sidebarRect(screen.rect)
  await widget.setPosition(target)
  const frame={...await widget.window.outerPosition(),...await widget.window.outerSize()}
  if(generation!==revision)return
  if(!fitsSidebar(target,frame)){
    console.error('Dusk sidebar stayed hidden: unexpected native bounds '+JSON.stringify(frame))
    return
  }
  bounds=target
  if(winDown)await widget.show()
  console.info('Dusk sidebar verified '+JSON.stringify(frame))
}
widget.onFrameChange(frame=>{
  if(bounds && !fitsSidebar(bounds,frame)){
    bounds=null
    widget.hide()
  }
})
async function panel(name){
  const [x,y]=await invoke(C.GetMousePosition)
  await invoke(C.TriggerWidget,{payload:{id:'@seelen/'+name,desiredPosition:{x,y},alignX:'Center',alignY:'Center'}})
}
document.querySelector('[data-do=overview]').onclick=()=>invoke(C.TriggerWidget,{payload:{id:'@dusk/overview'}})
for(const b of document.querySelectorAll('[data-open]'))b.onclick=()=>panel(b.dataset.open)
function tick(){
  const time=document.getElementById('tiny')
  if(time)time.textContent=new Date().toTimeString().slice(0,5).replace(':','\n')
}
let [desks,windows,icons]=await Promise.all([
  invoke(C.StateGetVirtualDesktops),invoke(C.GetUserAppWindows),IconPackManager.create().catch(()=>null)])
function draw(){
  const d=desks.monitors[monitor]
  if(!d)return
  const row=focusedRow(d)
  const go=index=>invoke(C.SwitchWorkspace,{workspaceId:row[index].id})
  renderRail(row,d.active_workspace,windows,icons,go,panel)
  tick()
}
draw()
setInterval(tick,1000)
await subscribe(E.VirtualDesktopsChanged,({payload})=>{desks=payload;draw()})
await subscribe(E.UserAppWindowsChanged,({payload})=>{windows=payload;draw()})
await subscribe(E.SystemMonitorsChanged,({payload})=>place(payload))
await widget.ready({show:false})
watchTray().catch(e=>console.warn('Dusk tray unavailable',String(e)))
await place(await invoke(C.SystemGetMonitors))
watchWin(key=>invoke(C.GetKeyState,{key}),held=>{
  winDown=held
  const show=held && !!bounds
  if(show!==widget.visible)(show?widget.show():widget.hide()).catch(console.error)
})
