// A stale heartbeat means the helper exited mid-gesture.
export async function readDrag(read,now=Date.now()){
  try{
    const state=JSON.parse(await read())
    if(Math.abs(now-state.time)<750)return state
  }catch{} // No file until the first gesture.
}

export function draggedWindow(before,after,prefix){
  if(!/^[a-f0-9]+_[a-f0-9]+_$/.test(prefix))return
  for(const [monitor,d] of Object.entries(after.monitors)){
    const old=before.monitors[monitor]
    if(!old || old.active_workspace===d.active_workspace)continue
    // During fast repeated switches the first move may still be in flight.
    for(const ws of d.workspaces.flat()){
      if(ws.id===d.active_workspace)continue
      const id=ws.windows.find(id=>String(id).startsWith(prefix))
      if(id)return {id,workspaceId:d.active_workspace,monitor}
    }
  }
}
