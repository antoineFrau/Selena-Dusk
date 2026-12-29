import { Widget, invoke, SeelenCommand as C } from '@seelen-ui/lib'

// This one-shot widget is loaded by the installer, never by the normal overview.
// Use Seelen's workspace API, without replacing the live window layout.
const widget = Widget.self
await widget.init({ useThemes:false })
await widget.ready({ show:false })
const desk = () => invoke(C.StateGetVirtualDesktops)
const sleep = n => new Promise(resolve => setTimeout(resolve, n))
try {
  const connected = await invoke(C.SystemGetMonitors)
  for (const {id:monitorId} of connected) {
    const current = (await desk()).monitors[monitorId]
    if (!current) throw Error('Display is missing from Seelen')
    const workspaceId = current.active_workspace
    const columns = current.workspaces[0].length
    if (columns >= 10) continue
    try {
      for (let i=columns; i<10; i++) {
        const before = (await desk()).monitors[monitorId]
        if (before.workspaces[0].length !== i) throw Error('Workspace list changed during setup')
        await invoke(C.CreateWorkspace,{monitorId})
        await sleep(95)
      }
    } finally {
      await invoke(C.SwitchWorkspace,{workspaceId})
    }
  }
  console.info('Dusk provisioned ' + connected.length + ' displays')
} catch(error) {
  console.error('Dusk setup: ' + String(error))
}
