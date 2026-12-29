// Limited calculator grammar. User text is never evaluated as code or a shell command.
export function calculate(text){
  const s=text.replace(/\s+/g,'').replace(/×/g,'*').replace(/÷/g,'/')
  if(!s || s.length>160 || !/^[0-9.()+*/%-]+$/.test(s) || !/[-+*/%]/.test(s)) return null
  let i=0
  function atom(){
    if(s[i]==='-'){i++;return -atom()}
    if(s[i]==='+'){i++;return atom()}
    if(s[i]==='('){i++;const v=plus();if(s[i++]!==')')throw Error();return v}
    const m=/^(?:\d+\.?\d*|\.\d+)/.exec(s.slice(i))
    if(!m)throw Error()
    i+=m[0].length; return Number(m[0])
  }
  function times(){
    let x=atom()
    while(['*','/','%'].includes(s[i])){const op=s[i++],y=atom();x=op==='*'?x*y:op==='/'?x/y:x%y}
    return x
  }
  function plus(){
    let x=times()
    while(['+','-'].includes(s[i])){const op=s[i++],y=times();x=op==='+'?x+y:x-y}
    return x
  }
  try{
    const x=plus()
    return i===s.length && Number.isFinite(x) ? String(+x.toPrecision(14)) : null
  }catch{return null}
}
