export function sidebarRect({left,top,bottom}){
  const h=bottom-top
  return {left,top,bottom,right:left+Math.ceil(Math.max(39,Math.min(65,h*.0424))+h*.01)}
}
export function nearSidebar(rect,[x,y],visible){
  return !!rect && y>=rect.top && y<rect.bottom && x>=rect.left &&
    x<(visible?rect.right+6:rect.left+6)
}
export function fitsSidebar(bounds,{x,y,width,height}){
  return x===bounds.left && y===bounds.top && width===bounds.right-bounds.left &&
    height===bounds.bottom-bounds.top && width<=100
}
