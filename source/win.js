export async function winHeld(read){
  const [left,right]=await Promise.all([read('LWin'),read('RWin')])
  return left || right
}

// Seelen intercepts Win outside the webview. Sample both keys without taking focus.
export function watchWin(read,update){
  let stopped=false,timer,previous,failed=false
  async function check(){
    let held=false
    try{
      held=await winHeld(read)
      failed=false
    }
    catch(error){
      if(!failed)console.warn('Dusk Windows key unavailable',error)
      failed=true
    }
    if(stopped)return
    if(held!==previous)update(held)
    previous=held
    timer=setTimeout(check,failed?2000:held?32:80)
  }
  check()
  return ()=>{stopped=true;clearTimeout(timer)}
}
