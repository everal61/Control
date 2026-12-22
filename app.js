const $=id=>document.getElementById(id)
const today=()=>{
  const d=new Date()
  return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
const shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
const fmt=d=>new Date(d+'T12:00').toLocaleDateString('ru',{day:'numeric',month:'short'})
const labels=['Не курил','Вайбовый эпизод','Бытовое курение']
const date=$('date'), urge=$('urge'), start=$('start'), dialog=document.querySelector('dialog')
let now=today()
const data=JSON.parse(localStorage.getItem('control-v1')||'null')||{start:now<'2026-12-22'?now:'2026-12-22',log:{}}
let log=data.log
const dates=()=>Object.keys(log).sort().reverse()
function persist(next){
  try{localStorage.setItem('control-v1',JSON.stringify(next))}
  catch{alert('Не удалось сохранить данные. Проверь свободное место и доступ к хранилищу.');return false}
  Object.assign(data,next)
  return true
}
function week(d){
  const first=shift(d,-((new Date(d).getUTCDay()+6)%7))
  return dates().filter(k=>k>=first&&k<shift(first,7)&&log[k].type===1)
}
function select(d){
  date.value=d
  $('title').textContent=d===now?'Сегодня':fmt(d)
  $('after').textContent=log[shift(d,-1)]?.type===1?'Вчера был вайбовый эпизод. Насколько сильно тянуло сегодня?':''
  urge.value=log[d]?.urge??0
  urge.oninput()
  $('choices').innerHTML=labels.map((s,i)=>'<label><input required type="radio" name="kind" value="'+i+'" '+(log[d]?.type===i?'checked':'')+'>'+s+'</label>').join('')
  $('save').textContent=log[d]?'Сохранить изменения':'Зафиксировать день'
  $('erase').hidden=!log[d]
}
function render(d=now){
  now=today()
  date.min=data.start
  date.max=now
  const keys=dates().filter(k=>k<=now&&k>=data.start)
  const last=keys.find(k=>log[k].type===2)
  const from=last?shift(last,1):data.start
  const count=1+(Date.parse(now)-Date.parse(from))/86400000
  $('since').textContent=count?'С '+new Date(from+'T12:00').toLocaleDateString('ru',{day:'numeric',month:'long',year:'numeric'}):'Новая серия начнётся завтра'
  $('days').textContent=count
  $('unit').textContent=count%100>=11&&count%100<=14?'дней':count%10===1?'день':[2,3,4].includes(count%10)?'дня':'дней'
  let n=0
  for(let k=log[now]?now:shift(now,-1);log[k]?.type===0;k=shift(k,-1))n++
  $('clean').textContent=n
  $('vibes').textContent=week(now).length+' / 1'
  $('warning').textContent=week(now).length>1?'На этой неделе больше одного вайбового дня.':''
  $('history').innerHTML=keys.map(k=>'<button class="row" data-day="'+k+'">'+fmt(k)+' · '+labels[log[k].type]+'<b>'+log[k].urge+'/10 ›</b></button>').join('')||'<p>Здесь появятся твои отметки.</p>'
  let svg='<svg viewBox="0 0 310 140">'
  for(const v of [0,5,10]){
    const y=112-v*10
    svg+='<text y="'+(y+4)+'">'+v+'</text><path d="M22 '+y+'H300" stroke="#394547"/>'
  }
  let prev
  for(let i=0;i<14;i++){
    const k=shift(now,i-13),x=28+i*20.8
    if([0,4,8,13].includes(i))svg+='<text x="'+x+'" y="134" text-anchor="middle">'+k.slice(8)+'.'+k.slice(5,7)+'</text>'
    if(!log[k]){prev=null;continue}
    const y=112-log[k].urge*10
    if(prev)svg+='<path d="M'+prev+'L'+x+' '+y+'" stroke="#9ef2ce" stroke-width="2"/>'
    svg+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+(log[shift(k,-1)]?.type===1?'#ffc18d':'#9ef2ce')+'"/>'
    prev=x+' '+y
  }
  $('chart').innerHTML=svg+'</svg>'
  select(d)
}
urge.oninput=()=>$('score').value=urge.value
date.onchange=()=>{if(date.validity.valid)select(date.value)}
$('history').onclick=e=>{
  const k=e.target.closest('button')?.dataset.day
  if(k){select(k);date.scrollIntoView({block:'center'})}
}
function update(entry){
  const k=date.value
  const next={...log}
  if(entry)next[k]=entry
  else delete next[k]
  if(persist({...data,log:next})){
    log=data.log
    render()
    $('save').textContent='Сохранено ✓'
    window.scrollTo(0,0)
  }
}
document.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const type=Number(new FormData(e.target).get('kind'))
  if(type===1&&week(date.value).some(k=>k!==date.value)&&!confirm('На этой неделе уже есть вайбовый день. Записать ещё один?'))return
  update({type,urge:+urge.value})
}
$('erase').onclick=()=>{if(confirm('Удалить отметку за '+fmt(date.value)+'?'))update(null)}
$('settings').onclick=()=>{
  start.value=data.start
  start.max=dates().at(-1)||now
  dialog.showModal()
}
$('close').onclick=()=>{
  if(!start.value||!start.validity.valid)return alert('Выбери дату не позднее '+start.max)
  if(persist({...data,start:start.value})){dialog.close();render()}
}
$('backup').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  a.download='Control-'+now+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==now)render(today())})
render()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
$('restore').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  const valid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='1900-01-01'&&d<=today()&&shift(d,0)===d
  let next
  try{
    const obj=JSON.parse(await file.text())
    if(!valid(obj.start)||!obj.log||typeof obj.log!=='object'||Array.isArray(obj.log))throw Error()
    next={start:obj.start,log:{}}
    for(const [k,{type,urge}] of Object.entries(obj.log)){
      if(!valid(k)||k<obj.start||![0,1,2].includes(type)||!Number.isInteger(urge)||urge<0||urge>10)throw Error()
      next.log[k]={type,urge}
    }
  }catch{return alert('Не удалось прочитать копию Control.')}
  if(confirm('Заменить текущую историю записями из копии? Записей в копии — '+Object.keys(next.log).length)&&persist(next)){
    log=data.log
    dialog.close()
    render()
  }
}
