import {winHeld} from './win.js'
import {readDrag,draggedWindow} from './drag.js'
import {strict as assert} from 'node:assert'
import {readFileSync as read} from 'node:fs'
import {parse} from 'yaml'
import {calculate} from './math.js'
import {navigate} from './navigation.js'
import {sidebarRect,fitsSidebar} from './edge.js'
const file=path=>read(new URL('../'+path,import.meta.url),'utf8')
const windowId='ab_20_1234'
const desktops=(active,other='c')=>({monitors:{
  main:{active_workspace:active,workspaces:[[{id:'a',windows:['ab_201_1234',windowId]},{id:'b',windows:[]}]]},
  second:{active_workspace:other,workspaces:[[{id:'c',windows:[]},{id:'d',windows:[]}]]}
}})
const original=desktops('a')
assert.deepEqual(draggedWindow(original,desktops('b'),'ab_20_'),{monitor:'main',id:windowId,workspaceId:'b'})
for(const prefix of ['',undefined,'ab_','ab_2_'])assert.equal(draggedWindow(original,desktops('b'),prefix),undefined)
assert.equal(draggedWindow(original,desktops('a','d'),'ab_20_'),undefined)
assert.equal(draggedWindow(desktops('b'),original,'ab_20_'),undefined)
const heartbeat=async()=>JSON.stringify({time:1000,prefix:'ab_20_'})
assert.equal((await readDrag(heartbeat,1200)).prefix,'ab_20_')
assert.equal(await readDrag(heartbeat,2000),undefined)
assert.equal(await readDrag(async()=>'{'),undefined)
for(const [input,output] of [['1 + 2 * 3','7'],['(7-2)*3','15'],['1/0',null],['12.5 × 4','50'],['2 + (3',null],['0.1+0.2','0.3'],['5%2','1'],['-4*-3','12'],['2+3.4.5',null],['window.alert(1)',null],['2'.repeat(162)+'+1',null]])assert.equal(calculate(input),output,input)
const rect=sidebarRect({left:-1920,top:100,bottom:1180})
assert.equal(rect.right,-1863)
const frame={x:-1920,y:100,width:57,height:1080}
assert.ok(fitsSidebar(rect,frame))
assert.ok(!fitsSidebar(rect,{...frame,width:1440}))
assert.ok(!fitsSidebar(rect,{...frame,x:0}))
const opts={logLevel:'silent'}
const sidebar=parse(file('sidebar/metadata.yml'),opts)
assert.equal(sidebar.instances,'ReplicaByMonitor')
assert.equal(sidebar.preset,'Overlay')
assert.doesNotMatch(file('sidebar/sidebar.html'),/data-do="pin"|id="rail" hidden/)
for(const widget of ['overview','sidebar']){
  const html=file(widget+'/'+widget+'.html')
  assert.match(html,/id="tray" role="group"/)
  assert.doesNotMatch(html.split('</aside>')[0],/data-open="system-tray"/)
  assert.doesNotMatch(html,/id="keyboard"|data-do="keyboard"|data-do="pin"/)
}
assert.doesNotMatch(file('sidebar/sidebar.css'),/#cards/)
assert.match(file('overview/overview.html'),/id="find"[^]*?data-open="system-tray"/)
assert.match(file('overview/overview.html'),/id="rail" hidden/)
assert.match(file('overview/overview.css'),/body\{[^}]*background:transparent/)
for(const keys of [[],['LWin'],['RWin'],['LWin','RWin'],[]]){
  assert.equal(await winHeld(async key=>keys.includes(key)),keys.length>0)
}
assert.match(file('sidebar/sidebar.css'),/#levels button.current/)
const meta=parse(file('keys/metadata.yml'),opts)
for(let i=5;i<10;i++){
  const num='Digit'+((i+1)%10)
  for(const [cmd,keys] of [['switch-to',['Win',num]],['move-to',['Win','Shift',num]]]){
    const match=meta.shortcuts.filter(e=>e.command.join(' ')==='vd '+cmd+' '+i)
    assert.equal(match.length,1);assert.deepEqual(match[0].defaultKeys,keys)
  }
}
assert.deepEqual(meta.shortcuts.find(e=>e.id==='dusk-power').command,['widget','trigger','@seelen/power-menu'])
const overview=parse(file('overview/metadata.yml'),opts)
assert.deepEqual(overview.shortcuts.map(s=>s.defaultKeys),[['Win'],['Win','Tab'],['Win','O']])
for(const shortcut of overview.shortcuts)assert.deepEqual(shortcut.command,['widget','trigger',overview.id])
for(let i=0;i<10;i++){
  assert.equal(navigate(i,'ArrowDown',10),i<5?i+5:i)
  assert.equal(navigate(i,'ArrowUp',10),i>=5?i-5:i)
  assert.equal(navigate(i,'ArrowLeft',10),i%5===0?i:i-1)
  assert.equal(navigate(i,'ArrowRight',10),i%5===4?i:i+1)
  assert.equal(navigate(i,'Home',10),0)
  assert.equal(navigate(i,'End',10),9)
}
assert.equal(navigate(3,'ArrowDown',8),3)
assert.equal(navigate(1,'ArrowLeft',0),-1)
assert.equal(parse(file('desktop/metadata.yml'),opts).preset,'Desktop')
assert.equal(parse(file('wallpaper/metadata.yml'),opts).id,'@dusk/ribbons')
assert.equal(file('desktop/desktop.html').trim(),file('overview/overview.html').match(/<button id="timepiece"[\s\S]*?<\/button>/)[0])
const css=parse(file('theme/metadata.yml'),opts).styles
for(const name of new Set(Object.values(css)))assert.ok(file('theme/'+name).length>20)
for (const name of ['power','star','clock','sound','network','bluetooth']){
  const plugin=parse(file('plugins/'+name+'/metadata.yml')).plugin
  assert.ok(plugin.render.includes('canvas.width/256'))
  assert.match(plugin.onClick,/^trigger\("/)
  const targets={power:'@seelen/power-menu',star:'@dusk/overview',clock:'@seelen/calendar-popup',sound:'@seelen/media-popup',network:'@seelen/network-popup',bluetooth:'@seelen/bluetooth-popup'}
  const triggers=[]
  new Function('trigger',plugin.onClick)(id=>triggers.push(id))
  assert.deepEqual(triggers,[targets[name]])
  for(const online of [true,false]){
    const canvas={width:256,height:256,getContext:()=>new Proxy({},{get:()=>()=>{}})}
    const vars={canvas,date:'Tue 29 Dec, 13:15',devices:online?[{connected:true}]:[],volume:.78,isMuted:!online,online,usingInterface:null,workspaces:[Array.from({length:10},(_,i)=>({id:String(i)}))],activeWorkspace:'9'}
    if(plugin.badge)assert.equal(new Function(...Object.keys(vars),plugin.badge)(...Object.values(vars)),'10')
    for(const src of [plugin.render,plugin.tooltip]){
      const result=new Function(...Object.keys(vars),src)(...Object.values(vars))
      if(src===plugin.tooltip)assert.ok(result)
    }
  }
}
console.log('PASS   Workspace dragging, grid navigation, Win shortcuts, desktop, calculator, theme and all six dock controls')
