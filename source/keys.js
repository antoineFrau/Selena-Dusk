import { Widget, invoke, subscribe, SeelenCommand as C, SeelenEvent as E } from '@seelen-ui/lib'

// Start the local drag helper once and reload the stock dock metadata as needed.
const widget=Widget.self
await widget.init({useThemes:false})
let applying=false
let lastAttempt=0
const target=widget.def.metadata.path.replace(/^\\\\\?\\/,'').replaceAll('/','\\')
const validPath=/^[A-Z]:\\[^"\r\n]+\\com\.seelen\.seelen-ui\\widgets\\selena-dusk-keys$/i.test(target)
async function restoreKeys(catalog) {
  const weg=catalog.find(x=>x.id==='@seelen/weg')
  if (!weg?.metadata.bundled || applying || Date.now()-lastAttempt<3000) return
  const shortcuts=weg.shortcuts.filter(x=>/^weg-launch-\d$/.test(x.id))
  if(shortcuts.length!==10 || !shortcuts.every(x=>x.readonly)) {
    console.info('Dusk: stock dock mapping changed. No override needed or supported.')
    return
  }
  const settings=await invoke(C.StateGetSettings)
  if (settings.byWidget?.['@seelen/weg']?.enabled!==true) return
  // Only accept the bundled Windows Store executable. Never run a PATH search
  // or use an executable selected by a third-party widget.
  const source=weg.metadata.path.replace(/^\\\\\?\\/,'').replaceAll('/','\\')

  if(!/^[A-Z]:\\Program Files\\WindowsApps\\Seelen\.SeelenUI_[0-9.]+_(x64|arm64)__p6yyn03m1894e\\static\\widgets\\weg$/i.test(source)
    || !validPath) {
    console.error('Dusk: installation paths do not match the Store profile. Skipped dock load.')
    return
  }
  const program=source.slice(0,-'static\\widgets\\weg'.length)+'slu.exe'
  applying=true
  lastAttempt=Date.now()
  try {
    await invoke(C.Run,{program,args:'resource load widget "'+target+'\\Dock"',workingDir:null,elevated:false})
    console.info('Dusk: requested editable dock through the Seelen CLI')
  } catch(e) { console.warn('Dusk: dock load declined or unavailable. '+String(e)) }
  finally {applying=false}
}
await subscribe(E.StateWidgetsChanged,({payload})=>restoreKeys(payload).catch(console.error))
await widget.ready({show:false})
const program='__DUSK_PWSH__'
if(validPath && program.endsWith('\\pwsh.exe')){
  await invoke(C.Run,{program,args:'-NoProfile -NonInteractive -WindowStyle Hidden -File "'+target+'\\Drag.ps1"',workingDir:null,elevated:false})
    .catch(e=>console.warn('Dusk drag unavailable',e))
}
restoreKeys(await invoke(C.StateGetWidgets)).catch(console.error)
