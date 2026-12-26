const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
all('[data-i]').forEach(b=>{b.innerHTML=icons[b.dataset.i]+b.innerHTML;if(b.title)b.setAttribute('aria-label',b.title)})
const names='fghpqr',colors=['#3859ed','#f06a34','#05966b','#a440cf','#c9980e','#d0347a']
const defaults=()=>[{i:0,s:'0.5x^2-2'},{i:1,s:'0.5x+1'}]
let rows=defaults(),precision=3,showGrid=true,showTags=true,tab='graph',unit=1,ox=0,oy=0,W,H,S,selected,focusInput,points=[],timer
try{const saved=JSON.parse(localStorage.kaari);if(saved?.length)rows=saved}catch{}
const format=(v,d=precision)=>Number.isFinite(v)?(Math.abs(v)>1e8?v.toExponential(3):String(+v.toFixed(d))).replace('.',',').replace('-','−'):'–'
const pair=p=>'('+format(p.x)+'; '+format(p.y)+')'
const tex=s=>katex.renderToString(s,{throwOnError:false,output:'html'})
const norm=s=>s.trim().replaceAll('−','-').replaceAll('π','pi').replace(/[·×]/g,'*').replace(/÷/g,'/').replace(/²/g,'^2').replace(/(\d),(?=\d)/g,'$1.').replace(/√\(/g,'sqrt(').replace(/\bln\(/g,'log(')
function parse(s){
 const tree=math.parse(norm(s))
 tree.traverse(n=>{
  if(!['SymbolNode','ConstantNode','OperatorNode','FunctionNode','ParenthesisNode'].includes(n.type))throw Error()
  if(n.isFunctionNode&&!/^(sin|cos|tan|asin|acos|atan|log|log10|exp|sqrt|abs)$/.test(n.name))throw Error()
  if(n.isSymbolNode&&!/^(x|pi|e|sin|cos|tan|asin|acos|atan|log|log10|exp|sqrt|abs)$/.test(n.name))throw Error()
  if(n.isOperatorNode&&!['+','-','*','/','^'].includes(n.op))throw Error()
 })
 return tree
}
function compile(r){
 r.fn=null;r.tex=''
 try{
  const tree=parse(r.s)
  const code=tree.compile()
  r.fn=x=>{try{const a=code.evaluate({x});return Number.isFinite(a)?a:NaN}catch{return NaN}}
  r.tex=tree.toTex({parenthesis:'auto',implicit:'hide'}).replace(/(\d)\.(?=\d)/g,'$1{,}')
 }catch{}
}
const active=()=>rows.filter(r=>!r.off&&r.fn)
const canvas=$('canvas'),ctx=canvas.getContext('2d')
function update(){
 try{localStorage.kaari=JSON.stringify(rows.map(({s,i,off})=>({s,i,off})))}catch{}
 if(tab==='table')table()
 if(tab==='graph')draw()
}
function render(edit){
 $('#functions').replaceChildren()
 for(const r of rows){
  compile(r)
  const el=document.createElement('div')
  el.innerHTML='<div class="row"><button class="color"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12 Q6 1 10 10 T18 8"/></svg></button><div class="edit"><span>'+tex(names[r.i]+'(x)=')+'</span><span></span><input maxlength="100" placeholder="Lauseke" autocomplete="off"></div><button title="Poista funktio">'+icons.x+'</button></div><div class="warning" hidden>Tarkista lauseke ja sulkeet.</div>'
  $('#functions').append(el)
  const line=el.firstChild,toggle=line.firstChild,input=line.querySelector('input'),view=input.previousSibling
  line.style.setProperty('--c',colors[r.i]);line.classList.toggle('off',!!r.off)
  toggle.setAttribute('aria-label',(r.off?'Näytä ':'Piilota ')+names[r.i])
  toggle.onclick=()=>{r.off=!r.off;render()}
  input.hidden=false;line.lastChild.onclick=()=>{rows=rows.filter(a=>a!==r);if(!rows.length)rows=[{i:0,s:''}];render()}
  input.value=r.s;input.setAttribute('aria-label','Funktio '+names[r.i])
  function show(on){
   view.hidden=on;input.hidden=!on
   view.innerHTML=r.tex?tex(r.tex):''
   if(!r.tex)view.textContent=r.s||'Lauseke'
   const err=!!r.s&&!r.fn
   el.lastChild.hidden=!err;line.classList.toggle('error',err)
  }
  input.parentNode.onclick=()=>{if(input.hidden){show(true);input.focus()}}
  input.onfocus=()=>focusInput=input
  input.oninput=()=>{r.s=input.value;compile(r);show(true);clearTimeout(timer);timer=setTimeout(update,100)}
  input.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')input.blur()}
  input.onblur=()=>{show(false);update()}
  show(edit===r)
  if(edit===r)input.focus()
 }
 $('#add').disabled=rows.length===names.length
 update()
}
$('#add').onclick=()=>{const r={i:[...names].findIndex((_,i)=>!rows.some(r=>r.i===i)),s:''};rows.push(r);render(r)}
const X=x=>W/2+(x-ox)*S,Y=y=>H/2-(y-oy)*S,xVal=x=>ox+(x-W/2)/S,yVal=y=>oy-(y-H/2)/S
function line(x,y,a,b,color,width=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
function draw(){
 if(tab!=='graph'||!canvas.clientWidth)return
 W=canvas.clientWidth;H=canvas.clientHeight
 const ratio=Math.min(3,window.devicePixelRatio||1)
 canvas.width=W*ratio;canvas.height=H*ratio
 S=Math.min(W/11,H/9)*unit
 ctx.scale(ratio,ratio);ctx.fillStyle='white';ctx.fillRect(0,0,W,H)
 const raw=57/S,pow=10**Math.floor(Math.log10(raw)),step=pow*[1,2,5,10].find(n=>n*pow>=raw)
 const snap=n=>Math.round(n)+.5
 if(showGrid)for(const d of [step/5,step]){
  const c=d===step?'#dce1ec':'#f0f2f7'
  for(let i=0,x=Math.floor(xVal(0)/d)*d;i<600&&x<xVal(W);i++,x+=d)line(snap(X(x)),0,snap(X(x)),H,c)
  for(let i=0,y=Math.floor(yVal(H)/d)*d;i<600&&y<yVal(0);i++,y+=d)line(0,snap(Y(y)),W,snap(Y(y)),c)
 }
 const ax=snap(X(0)),ay=snap(Y(0)),ink='#7d869c'
 line(0,ay,W,ay,ink,1.3);line(ax,0,ax,H,ink,1.3)
 for(const i of [-1,1]){line(W-8,ay+i*4,W-1,ay,ink,1.5);line(ax+i*4,8,ax,1,ink,1.5)}
 ctx.fillStyle='#515c73';ctx.font='13px DM, sans-serif'
 const clamp=(n,max)=>Math.min(max-25,Math.max(20,n))
 ctx.textAlign='center'
 for(let i=0,x=Math.ceil(xVal(0)/step)*step;i<150&&x<xVal(W);i++,x+=step)if(Math.abs(x)>step/2&&X(x)<W-20)ctx.fillText(format(x,6),X(x),clamp(ay,H)+20)
 ctx.textAlign='right'
 for(let i=0,y=Math.ceil(yVal(H)/step)*step;i<150&&y<yVal(0);i++,y+=step)if(Y(y)>18)ctx.fillText(format(y,6),clamp(ax,W)-11,Y(y)+(Math.abs(y)<step/2?19:5))
 ctx.font='italic 19px Georgia';ctx.fillText('x',W-12,ay-12);ctx.fillText('y',ax-12,18)
 const fs=active()
 for(const r of fs){
  ctx.beginPath();ctx.strokeStyle=colors[r.i];ctx.lineWidth=3.1;ctx.lineJoin='round'
  let prev=NaN
  for(let i=0;i<=W;i++){
   const y=Y(r.fn(xVal(i)))
   if(Number.isFinite(y)&&Math.abs(y)<1e6){
    if(!Number.isFinite(prev)||Math.abs(prev-y)>H)ctx.moveTo(i,y);else ctx.lineTo(i,y)
    prev=y
   }else prev=NaN
  }
  ctx.stroke()
 }
 analyze(fs)
 for(const p of points){
  const x=X(p.x),y=Y(p.y)
  ctx.beginPath();ctx.arc(x,y,6,0,2*Math.PI);ctx.fillStyle='#202743';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke()
  if(!showTags)continue
  ctx.font='550 14px DM, sans-serif';ctx.textAlign='center'
  const t=pair(p),w=ctx.measureText(t).width+22,a=x+w+14<W-(y<265?72:0)?x+12:x-12-w,b=y<54?y+14:y-47
  ctx.beginPath();ctx.roundRect(a,b,w,33,8);ctx.fillStyle='white';ctx.shadowColor='#18244320';ctx.shadowBlur=9;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#d9dfeb';ctx.lineWidth=1;ctx.stroke()
  ctx.fillStyle='#202743';ctx.fillText(t,a+w/2,b+21)
 }
}
function analyze(fs){
 points=[]
 const mode=$('#mode').selectedIndex
 function search(f,g){
  const h=0.15/S
  const test=mode===2?x=>(f(x+h)-f(x-h))/(2*h):x=>f(x)-(g?g(x):0)
  let a=xVal(0),v=test(a)
  for(let i=2;i<=W+1&&points.length<20;i+=2){
   const b=xVal(i),u=test(b)
   if(Number.isFinite(u)&&Number.isFinite(v)&&v*u<=0&&u!==v){
    let l=a,r=b
    for(let n=0;n<45;n++){const m=(l+r)/2;if(test(m)*v<=0)r=m;else l=m}
    const x=(l+r)/2,y=f(x)
    if(Math.abs(test(x))<1e-5&&Y(y)>0&&Y(y)<H&&!points.some(p=>Math.hypot(x-p.x,y-p.y)*S<2))points.push({x,y})
   }
   a=b;v=u
  }
 }
 fs.forEach((f,i)=>{if(mode)search(f.fn);else fs.slice(i+1).forEach(g=>search(f.fn,g.fn))})
 points.sort((a,b)=>a.x-b.x)
 $('#points').innerHTML=points.map((p,i)=>'<button><b>'+String.fromCharCode(65+i)+'</b>'+pair(p)+icons.crosshair+'</button>').join('')||'<p>'+(mode===0&&fs.length<2?'Näytä vähintään kaksi funktiota.':'Ei havaittuja pisteitä tässä näkymässä.')+'</p>'
 all('#points button').forEach((b,i)=>b.onclick=()=>{ox=points[i].x;oy=points[i].y;tabTo('graph');draw()})
}
$('#mode').onchange=()=>{if(tab==='table')tabTo('graph');draw()}
new ResizeObserver(draw).observe(canvas)
document.fonts.ready.then(draw)
function zoom(f,x=W/2,y=H/2){
 const a=xVal(x),b=yVal(y),next=Math.max(.02,Math.min(150,unit*f))
 ox=a-(a-ox)*unit/next;oy=b-(b-oy)*unit/next;unit=next;draw()
}
$('#zoomIn').onclick=()=>zoom(1.35);$('#zoomOut').onclick=()=>zoom(1/1.35)
$('#home').onclick=()=>{unit=1;ox=oy=0;draw()}
$('#fit').onclick=()=>{const big=document.body.classList.toggle('big');$('#fit').innerHTML=icons[big?'minimize':'maximize'];$('#keys').hidden=true}
$('#grid').onclick=()=>{showGrid=!showGrid;$('#grid').classList.toggle('on',!showGrid);draw()}
canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12,e.offsetX,e.offsetY)}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,ox,oy]}
canvas.onpointermove=e=>{
 if(drag){ox=drag[2]-(e.clientX-drag[0])/S;oy=drag[3]+(e.clientY-drag[1])/S;draw()}
 $('#coords').textContent='x = '+format(xVal(e.offsetX))+'    y = '+format(yVal(e.offsetY))
}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
canvas.onpointerleave=()=>$('#coords').textContent=''
canvas.onkeydown=e=>{
 if(e.key==='+'||e.key==='-')zoom(e.key==='+'?1.25:.8)
 if(e.key.startsWith('Arrow')){e.preventDefault();ox+=({'ArrowRight':1,'ArrowLeft':-1}[e.key]||0)*50/S;oy+=({'ArrowUp':1,'ArrowDown':-1}[e.key]||0)*50/S;draw()}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('big')})
function table(){
 const [a,b,d]=all('.range input').map(el=>el.value.trim()?Number(norm(el.value)):NaN)
 const n=Math.floor((b-a)/d+1e-10)
 if(!(n>=0&&n<=999&&d>0&&Number.isFinite(d))){$('#values').textContent='Tarkista rajat ja positiivinen askel. Enintään 1 000 riviä.';return}
 const fs=active()
 let html='<table><thead><tr><th>x</th>'+fs.map(r=>'<th style="color:'+colors[r.i]+'">'+names[r.i]+'(x)</th>').join('')+'</tr></thead><tbody>'
 for(let i=0;i<=n;i++){
  const x=a+i*d
  html+='<tr><td>'+format(x,9)+'</td>'+fs.map(r=>'<td>'+format(r.fn(x))+'</td>').join('')+'</tr>'
 }
 $('#values').innerHTML=html+'</tbody></table>'
}
all('.range input').forEach(el=>el.oninput=table)
function tabTo(t){
 tab=t
 all('[data-tab]').forEach(b=>{const on=b.dataset.tab===t;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);$('#'+b.dataset.tab).hidden=!on})
 $('aside').hidden=t==='calc'||t==='notes';if(t==='notes')resizeNotes();$('.analysis').hidden=t!=='graph'
 $('#export').hidden=t==='calc';$('#export span').textContent=t==='graph'?'Vie kuva':t==='notes'?'Vie TXT':'Vie CSV'
 $('#keys').hidden=true;$('#keyboard').classList.remove('on')
 update()
}
all('[data-tab]').forEach(b=>b.onclick=()=>tabTo(b.dataset.tab))
$('#export').onclick=()=>{
 if(tab==='notes')return downloadNotes()
 const link=document.createElement('a')
 if(tab==='graph'){link.href=canvas.toDataURL();link.download='kaari.png'}
 else{if(!$('table'))return;link.href='data:text/csv;charset=utf-8,'+encodeURIComponent('\ufeff'+all('tr').map(tr=>[...tr.cells].map(c=>c.textContent.replace('−','-')).join(';')).join('\n'));link.download='kaari.csv'}
 link.click()
}
render()
const formula=$('#formula'),action=$('#action')
const samples=['sqrt(72) + sqrt(8)','x^2-5x+6=0','x^3-4x+2','x^2','(x^2-1)/(x-1)','x^2-9']
function preview(){
 try{
  const {s,variable}=problem(formula.value)
  const parts=s.split('=').map(s=>parse(s).toTex({parenthesis:'auto'}))
  $('#expr').innerHTML=tex(parts.join('=').replace(/x(?![a-z])/g,variable))
 }catch{$('#expr').textContent=formula.value}
}
formula.oninput=preview
action.onchange=()=>{
 const k=action.selectedIndex
 if(!formula.value||samples.includes(formula.value))formula.value=samples[k]
 $('#limits').hidden=k!==3
 $('#info').textContent=['Kulmat radiaaneina. Käytä desimaalipilkkua tai -pistettä.','Ratkaistava muuttuja on x. Tarkista juuret alkuperäisestä yhtälöstä.','Derivoidaan muuttujan x suhteen.','Jätä molemmat rajat tyhjiksi, jos haluat integraalifunktion.','Huomioi alkuperäisen lausekkeen määrittelyehdot.','Polynomin jako tekijöihin.'][k]
 preview()
}
action.onchange()
const keys=['sin','cos','tan','7','8','9','÷','ln','log','√','4','5','6','×','x','x²','^','1','2','3','−','π','(',')','0',',','⌫','+']
for(const pad of [$('#pad'),$('#keys')]){
 for(const key of keys){
  const btn=document.createElement('button');btn.textContent=key==='x²'?'□²':key
  btn.onpointerdown=e=>e.preventDefault()
  btn.onclick=()=>{
   if(tab!=='calc'&&(!focusInput?.isConnected||focusInput.hidden))$('.edit')?.click()
   const el=tab==='calc'?formula:focusInput
   if(!el)return
   el.focus()
   const start=el.selectionStart,end=el.selectionEnd
   const add=({'x²':'^2','√':'sqrt(','⌫':'',sin:'sin(',cos:'cos(',tan:'tan(',ln:'ln(',log:'log10(',π:'pi','×':'*','÷':'/','−':'-'})[key]??key
   el.setRangeText(add,key==='⌫'&&start===end?Math.max(0,start-1):start,end,'end')
   el.dispatchEvent(new Event('input'))
  }
  pad.append(btn)
 }
}
$('#keyboard').onpointerdown=e=>e.preventDefault()
$('#keyboard').onclick=()=>{$('#keys').hidden=!$('#keys').hidden;$('#keyboard').classList.toggle('on',!$('#keys').hidden)}
const hist=$('#history')
$('#reset').onclick=()=>hist.innerHTML='<p>Laskusi näkyvät tässä istunnon ajan.</p>'
$('#reset').click()
function problem(input,k=0,a='',b=''){
 let s=norm(input),variable='x'
 const solve=s.match(/^solve\s*\((.*)\)$/i)
 if(solve){
  k=1
  s=solve[1].trim()
  const arg=s.match(/[,;]\s*([a-z])\s*$/i)
  if(arg){variable=arg[1];s=s.slice(0,arg.index).trim()}
 }else if(s.includes('='))k=1
 if(!s||s.length>160||s.split('=').length>2||s.split('=').some(v=>!v.trim()))throw Error()
 if(k===1){
  if(/[ei]/.test(variable))throw Error()
  const tokens=s.match(/[a-zA-Z]+/g)||[]
  if(!tokens.includes(variable)||variable!=='x'&&tokens.includes('x'))throw Error()
  s=s.replace(/[a-zA-Z]+/g,t=>t===variable?'x':t)
 }
 s.split('=').forEach(parse)
 if(k===3&&(a||b)){
  if(!a||!b||[a,b].some(x=>!Number.isFinite(parse(x).compile().evaluate())))throw Error()
 }
 return {s,k,a,b,variable}
}
function solveTemplate(el){
 const val=el.value.trim()
 if(!/^solve\s*\(/i.test(val)){
  const body=val&&!samples.includes(val)?val:'x^2-5x+6=0'
  el.value='solve('+body+',x)'
 }
 el.focus()
 el.setSelectionRange(el.value.indexOf('(')+1,el.value.lastIndexOf(',')>0?el.value.lastIndexOf(','):el.value.length-1)
 el.dispatchEvent(new Event('input'))
}
$('#solve').onclick=()=>{
 const previous=formula.value
 action.selectedIndex=0
 action.onchange()
 formula.value=previous
 solveTemplate(formula)
}
const workerSource='worker.js'
const jobs=new Map()
function cancel(out){
 jobs.get(out)?.()
 jobs.delete(out)
}
function compute(text,out,k=0,a='',b='',done=()=>{}){
 cancel(out)
 let data
 try{data=problem(text,k,a,b)}
 catch{out.textContent='Tarkista lauseke. Esim. solve(x^2-4=0,x)';return}
 out.textContent='Lasketaan…'
 const w=new Worker(workerSource)
 const timeout=setTimeout(()=>{cancel(out);out.textContent='Lasku kesti liian kauan.'},4500)
 jobs.set(out,()=>{w.terminate();clearTimeout(timeout)})
 w.onerror=()=>{cancel(out);out.textContent='Laskentaa ei voitu käynnistää.'}
 w.onmessage=({data:r})=>{
  cancel(out)
  if(r.error||r.empty){out.textContent='Ratkaisua ei löytynyt. Tarkista lauseke ja määrittelyehdot.';return}
  const html=tex(r.t)+(r.approx?' ≈ '+r.approx:'')
  out.innerHTML=html+(data.k===1?' <small> Tarkista juuret sijoittamalla.</small>':'')
  done(html,r.raw,data.k)
 }
 w.postMessage(data)
}
$('#calculate').onsubmit=e=>{
 e.preventDefault()
 const k=action.selectedIndex,original=formula.value,a=norm($('#lo').value),b=norm($('#hi').value)
 compute(original,$('#info'),k,a,b,(html,raw,mode)=>{
  const el=document.createElement('div');el.className='entry'
  el.innerHTML='<div><p></p>'+html+'</div><button>Käytä uudelleen</button>'
  el.querySelector('p').textContent=action.options[mode].text+' · '+original+(mode===3&&a?'  ['+a+'; '+b+']':'')
  el.querySelector('button').onclick=()=>{action.selectedIndex=mode;action.onchange();formula.value=original;$('#lo').value=a;$('#hi').value=b;preview();formula.focus()}
  hist.querySelector(':scope > p')?.remove();hist.prepend(el)
 })
}
formula.addEventListener('input',()=>{cancel($('#info'));$('#info').textContent=''})
action.addEventListener('change',()=>cancel($('#info')))

const paper=$('#paper'),titleField=$('#noteTitle')
function saveNotes(){
 const lines=[...paper.children].map(el=>({type:el.dataset.type,text:el.querySelector('input,textarea').value,result:el.dataset.result||''}))
 try{
  localStorage.setItem('kaari.notes',JSON.stringify({title:titleField.value,lines}))
  $('#saved').textContent='Tallennettu tähän selaimeen'
 }catch{$('#saved').textContent='Tallennus ei onnistunut. Vie tekstitiedosto.'}
}
function resizeNote(t){t.style.height='auto';t.style.height=t.scrollHeight+'px'}
function note(type='math',text='',after=null,focus=true,result=''){
 const el=document.createElement('div')
 el.dataset.type=type
 const mathLine=type==='math'
 el.className='note'
 el.innerHTML='<span class="num"></span>'+(mathLine?'<input aria-label="Laskurivi" autocomplete="off" placeholder="Kirjoita lasku tai solve(x²−4=0,x)" maxlength="160"><button class="run" title="Laske">'+icons.equal+'</button>':'<textarea rows="1" aria-label="Tekstirivi" placeholder="Kirjoita muistiinpano…"></textarea>')+'<button class="remove" title="Poista rivi">'+icons.x+'</button><output></output>'
 const field=el.querySelector('input,textarea'),out=el.querySelector('output')
 field.value=text
 if(after)after.after(el);else paper.append(el)
 if(!mathLine)resizeNote(field)
 const run=()=>{
  if(!field.value.trim())return
  compute(field.value,out,0,'','',(_,raw)=>{el.dataset.result=raw;saveNotes()})
 }
 if(mathLine){
  el.querySelector('.run').onclick=run
  if(result){el.dataset.result=result;out.textContent=result}
 }
 field.oninput=()=>{
  cancel(out);out.textContent='';el.dataset.result=''
  if(!mathLine)resizeNote(field)
  saveNotes()
 }
 field.onkeydown=e=>{
  if(e.key==='Enter'&&(!e.shiftKey||mathLine)){
   e.preventDefault()
   if(mathLine)run()
   if(!e.shiftKey){
    const next=el.nextElementSibling
    if(next)next.querySelector('input,textarea').focus()
    else note('math','',el)
   }
  }
 }
 el.querySelector('.remove').onclick=()=>{
  cancel(out);el.remove()
  if(!paper.children.length)note()
  saveNotes()
 }
 if(focus){field.focus();saveNotes()}
 return field
}
titleField.oninput=saveNotes
$('#addText').onclick=()=>note('text')
$('#addMath').onclick=()=>note()
$('#addSolve').onclick=()=>solveTemplate(note())
$('#clearNote').onclick=()=>{
 if(!confirm('Tyhjennetäänkö muistikirja? Voit viedä siitä ensin tekstitiedoston.'))return
 all('.note output').forEach(cancel)
 paper.replaceChildren();titleField.value='';note()
}
function downloadNotes(){
 const text=[titleField.value,...[...paper.children].map(el=>el.querySelector('input,textarea').value+(el.dataset.result?'  →  '+el.dataset.result:''))].join('\n')
 const link=document.createElement('a')
 link.href='data:text/plain;charset=utf-8,'+encodeURIComponent(text)
 link.download='Kaari-muistiinpanot.txt';link.click()
}
let savedNotes
try{savedNotes=JSON.parse(localStorage.getItem('kaari.notes'))}catch{}
if(savedNotes?.lines?.length){
 titleField.value=savedNotes.title
 savedNotes.lines.forEach(row=>note(row.type,row.text,null,false,row.result))
 $('#saved').textContent='Tallennettu tähän selaimeen'
}else{
 note('text','',null,false)
 note('math','',null,false)
}
function resizeNotes(){all('.note textarea').forEach(resizeNote)}
window.addEventListener('resize',resizeNotes)
const dialog=$('dialog')
function modal(t,html){$('dialog h2').textContent=t;$('#body').innerHTML=html;dialog.showModal()}
$('#close').onclick=()=>dialog.close()
$('#settings').onclick=()=>{
 modal('Asetukset','<label>Desimaalien enimmäismäärä<select id="dec">'+[1,2,3,4,5,6,7,8].map(i=>'<option>'+i+'</option>').join('')+'</select></label><label><input id="tags" type="checkbox">Näytä pisteiden koordinaatit</label><p>Kulmayksikkö on radiaani.</p><button id="sample">Palauta esimerkkifunktiot</button>')
 $('#dec').value=precision;$('#dec').onchange=e=>{precision=+e.target.value;update()}
 $('#tags').checked=showTags;$('#tags').onchange=e=>{showTags=e.target.checked;update()}
 $('#sample').onclick=()=>{if(confirm('Korvataanko funktiot esimerkeillä?')){rows=defaults();render();dialog.close();tabTo('graph');$('#home').click()}}
}
$('#help').onclick=()=>modal('Kaari · käyttöohje','<p><b>Muistikirja</b> — Lisää tekstiä ja laskuja omille riveille. Voit kirjoittaa esimerkiksi solve(2x+3=11,x) tai solve(y^2=9,y). Käytä yhtä tuntematonta kerrallaan. Vie TXT tallentaa kopion.</p><p><b>Kuvaaja</b> — Muokkaa lauseketta napauttamalla. Syötä esimerkiksi 2x^2−4 tai sin(x). Väripainike piilottaa käyrän. Vedä kuvaa tai zoomaa rullalla. Talo palauttaa näkymän.</p><p><b>Analyysi</b> etsii näkyvältä alueelta enintään 20 pistettä numeerisesti. Sivuamiset, epäjatkuvuudet ja lähekkäiset juuret voivat jäädä löytymättä. Tarkista tulokset laskimella.</p><p><b>Laskin</b> — Valitse toiminto ja muokkaa esimerkkiä. Käytä muuttujaa x. ln on luonnollinen logaritmi, log10 kymmenkantainen. Trigonometria käyttää radiaaneja. Symbolinen ratkaisu ei aina ole täydellinen. Tarkista määrittelyehdot, juuret ja integraalin jatkuvuus.</p><p><b>Taulukko</b> käyttää näkyviä funktioita. Pilkku ja piste käyvät desimaalierottimiksi.</p><p>Funktiot tallentuvat tähän selaimeen. Laskuhistoria tyhjenee sivun latauksessa. Harjoitusversio, ei virallinen koesovellus.</p>')
