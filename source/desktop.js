import {Widget,SeelenCommand as C,SeelenEvent as E,invoke,subscribe} from '@seelen-ui/lib'
import {updateClock} from './clock.js'

const widget=Widget.self
await widget.init({normalizeDevicePixelRatio:true,useThemes:false,saveAndRestoreLastRect:false})
async function place(displays){
  const screen=displays.find(d=>d.id===widget.decoded.monitorId)
  if(!screen)return false
  const r=screen.rect,w=r.right-r.left,h=r.bottom-r.top
  // Match the dial on the overview without putting a full-screen window over desktop icons.
  const rail=Math.max(39,Math.min(65,h*.0424))+h*.01
  const side=Math.round(Math.min(h*.213,w*.2))
  const right=Math.round(r.right-(w-rail)*(w/h<=1.3?.08:.145))
  const top=Math.round(r.top+h*.4755)
  await widget.setPosition({left:right-side,top,right,bottom:top+side})
  console.info('Dusk desktop dial '+w+'x'+h+' at '+(right-side)+','+top)
  return true
}
function tick(){
  updateClock()
  setTimeout(tick,60050-Date.now()%60000)
}
tick()
document.getElementById('timepiece').onclick=async()=>{
  const [x,y]=await invoke(C.GetMousePosition)
  await invoke(C.TriggerWidget,{payload:{id:'@seelen/calendar-popup',desiredPosition:{x,y},alignX:'Center',alignY:'Center'}})
}
await subscribe(E.SystemMonitorsChanged,async({payload})=>{
  if(await place(payload) && !widget.visible)await widget.show()
})
await widget.ready({show:await place(await invoke(C.SystemGetMonitors))})
