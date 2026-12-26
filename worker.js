importScripts('lib/all.min.js')
onmessage=({data:{s,k,a,b,variable}})=>{
 try{
  let q=s.replace(/log10\(([^()]*)\)/g,'(log($1)/log(10))')
  if(k===1){
   if(!q.includes('x')||nerdamer(q.replace('=','-(')+(q.includes('=')?')':'')).toString()==='0')throw Error()
   q='solve('+q+',x)'
  }
  if(k===2)q='diff('+q+',x)'
  if(k===3)q=a?'defint('+q+','+a+','+b+',x)':'integrate('+q+',x)'
  if(k===4)q='simplify('+q+')'
  if(k===5)q='factor('+q+')'
  const expr=nerdamer(q)
  if(/integrate|defint|NaN|Infinity|undefined/.test(expr.toString()))throw Error()
  const t=k===1?expr.toTeX().replace(/^\[/,'\\{').replace(/\]$/,'\\}'):expr.toTeX()
  const n=Number(expr.evaluate().text())
  const approx=Number.isFinite(n)&&expr.toString()!==String(n)?Number(n.toPrecision(11)).toString().replace('.',','):''
  postMessage({raw:(k===1?variable+' ∈ {' + expr.toString().slice(1,-1).split(',').join('; ') + '}':expr.toString())+(k===3&&!a?' + C':''),t:(k===1?variable+' \\in ':'')+t+(k===3&&!a?' + C':''),approx,empty:expr.toString()==='[]'})
 }catch{postMessage({error:true})}
}
