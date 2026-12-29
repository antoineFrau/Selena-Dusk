// Seelen stores one row of ten. The overview folds it into two visual rows.
export function navigate(index,key,count){
  const n=Math.min(10,count)
  if(!n)return -1
  const i=Math.max(0,Math.min(index,n-1))
  const row=i-i%5
  switch(key){
    case 'ArrowLeft':return Math.max(row,i-1)
    case 'ArrowRight':return Math.min(n-1,row+4,i+1)
    case 'ArrowUp':return i>=5?i-5:i
    case 'ArrowDown':return i+5<n?i+5:i
    case 'Home':return 0
    case 'End':return n-1
    default:return i
  }
}
