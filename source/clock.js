const $=id=>document.getElementById(id)
const pad=n=>String(n).padStart(2,'0')
let path=''
for(let j=0;j<600;j++){
  const a=j*Math.PI/300,r=113+3.45*Math.cos(14*a)
  path+=(j?'L':'M')+(120+r*Math.cos(a)).toFixed(2)+' '+(120+r*Math.sin(a)).toFixed(2)
}
$('petals').setAttribute('d',path+'Z')
for(let j=0;j<60;j++){
  const tick=document.createElementNS('http://www.w3.org/2000/svg','path')
  tick.setAttribute('d',j%5?'M120 23V29':'M120 21V36')
  tick.setAttribute('stroke-width',j%5?2.8:4)
  tick.setAttribute('transform','rotate('+(j*6)+' 120 120)')
  $('ticks').append(tick)
}
export function updateClock(){
  const d=new Date(),h=d.getHours(),m=d.getMinutes()
  $('hr').textContent=pad(h);$('min').textContent=pad(m)
  $('day').textContent=pad(d.getDate());$('month').textContent=pad(d.getMonth()+1)
  $('hourHand').setAttribute('transform','rotate('+(h*30+m/2)+')')
  $('minuteHand').setAttribute('transform','rotate('+(m*6)+')')
  if($('tiny'))$('tiny').textContent=pad(h)+'\n'+pad(m)
}
