import {watch} from './watch.js?v=20261227'
import {loadData,recall,save} from './feed.js'
import {basis} from './basis.js'
import {mountCalculator} from './calculator.js'
import {mountChart} from './chart.js?v=20261227'
import {header,footer,quotes,chartView,history as tableView,rank,monthly,sourceName,chartTitle,esc,tool} from './views.js?v=20261227'

const root=document.getElementById('root')
const modal=document.getElementById('dialog')
const qs=sel=>document.querySelector(sel)
let feed,chart,v,busy=false,timer
const calculatorState={}
const defaults={p:0,g:0,m:0,day:0,part:0,idx:0,area:0,variant:0,yi:0,styleMode:0,
  hist:0,range:1,same:0,from:'',to:'',hidden:[],limit:30,full:false}
const s={...defaults,light:recall('light')===true}
function theme(){document.documentElement.dataset.theme=s.light?'light':'dark'}
theme()
function toast(msg){
 clearTimeout(timer)
 qs('#toast').textContent=msg
 timer=setTimeout(()=>qs('#toast').textContent='',2600)
}
function dialog(title,html){
 modal.innerHTML=`<div class="row-between"><h2 id="dialog-title">${title}</h2>${tool('close','关闭')}</div>${html}`
 modal.showModal();modal.scrollTop=0
}
function resetDates(){Object.assign(s,{from:'',to:'',limit:30})}
function readLocation(){
 const query=new URLSearchParams(location.hash.slice(1))
 const menu=feed.model.menu
 Object.assign(s,defaults)
 const pref=recall('options')||{}
 function read(k,n,fallback=0){
    const val=query.has(k)?Number(query.get(k)):fallback
    s[k]=Number.isInteger(val)&&val>=0&&val<n?val:0
 }
 read('p',4)
 if(s.p===3){watch.read(query);return}
 read('day',4,pref.day??0)
 read('styleMode',2,pref.styleMode??0)
 if(s.p!==2){
   read('g',6)
   read('m',menu.modes[s.g].length)
   read('part',menu.parts.length);read('idx',menu.months.length)
   read('same',2)
   if(s.p&&s.g===5){
     if(!feed.supply)return
     read('variant',[3,2,4,2][s.m])
     const {supply:f}=feed.model.view(s,feed.supply)
     read('area',f.options.length)
     read('yi',f.periods.length)
   }
   const test=feed.model.view(s,feed.supply)
   read('range',test.periods.length,pref['range'+test.periods[0]]??1)
   read('hist',test.filter.length)
   const from=query.get('from'),to=query.get('to')
   if(test.all.includes(from)&&test.all.includes(to)&&from<=to)Object.assign(s,{from,to})
   s.hidden=test.series.map((_,i)=>i).filter(i=>query.get('hide')?.split(',').includes(String(i)))
   if(s.hidden.length===test.series.length)s.hidden=[]
 }
}
function linkForState(){
 const q=new URLSearchParams({p:s.p})
 if(s.p===3) watch.write(q)
 if(s.p!==2 && s.p!==3){
    const keys=['styleMode','hist','range','from','to']
    if(s.p===0)keys.push('day')
    else{
      keys.push('g','m')
      if(s.g===3)keys.push('part','idx')
      if(s.g===5)keys.push('area','variant','yi')
      if(v?.cum)keys.push('same')
    }
    for(const k of keys)if(s[k]!=='')q.set(k,s[k])
    if(s.hidden.length)q.set('hide',s.hidden.join(','))
 }
 return location.href.split('#')[0]+'#'+q
}
function remember(){
 const opts=recall('options')||{}
 if(v&&!s.from)opts['range'+v.periods[0]]=s.range
 save('options',{...opts,styleMode:s.styleMode,day:s.day})
 save('light',s.light)
}
const measure=()=>{
 const pin=qs('.pin'),sub=qs('.subfilter')
 if(pin)document.documentElement.style.setProperty('--pin-height',pin.offsetHeight+'px')
 document.documentElement.style.setProperty('--sub-height',(sub?.offsetHeight||0)+'px')
}
const observer=new ResizeObserver(measure)
function draw(opts={}){
 const scroll=qs('.scroll')?.scrollTop||0
 observer.disconnect()
 chart?.destroy();chart=null
 theme()
 const {model,supply,warning}=feed
 const noSupply=s.p===1&&s.g===5&&!supply
 watch.stop()
 v=s.p===2||s.p===3||noSupply?null:model.view(s,supply)
 let main=''
 if(noSupply)main='<div class="error">全球供给数据暂不可用<button class="primary" data-action="refresh">重新加载</button></div>'
 if(v)main=(s.p===0?quotes(model,s):monthly(s,v,model.menu))+
   `<div class="board ${s.p?'report':''}">${chartView(s,v,model.quotes[s.day])}${tableView(s,v)}</div>`+rank(s,v)
 root.innerHTML=header(model.menu,s)+
   `<main class="wrap">${warning?`<div role="alert" class="warning">${esc(warning)}<button class="link" data-action="refresh">重试</button></div>`:''}<div class="section">${main}</div></main>`+footer(feed,s.p===3?watch.asOf:null)
 document.title=(s.p===2?'成本测算':v?chartTitle(s,v):'全球供给')+' · 铝业资料集'
 measure()
 observer.observe(qs('.pin'))
 if(qs('.subfilter'))observer.observe(qs('.subfilter'))
 if(s.p===3){
   document.title='未来供给跟踪 · 铝业资料集'
   watch.start(qs('.section'),{light:s.light,modal,dialog,toast,linkForState,month:supply?.month})
 }
 if(s.p===2)mountCalculator(qs('.section'),model.quotes,calculatorState)
 if(v) {
    chart=mountChart(qs('.canvas-wrap'),{title:chartTitle(s,v),source:sourceName(s),unit:v.unit,
      light:s.light,labels:v.labels,series:v.series.filter((_,i)=>!s.hidden.includes(i))})
    if(opts.keep)qs('.scroll').scrollTop=scroll
 }
 if(s.full) {
   qs('.pin').inert=true
   for(const el of document.querySelectorAll('.section>:not(.board),.history,.foot'))el.inert=true
 }
 if(opts.top)scrollTo(0,0)
 if(opts.plot) {
   const pos=qs('.board').getBoundingClientRect().top+scrollY-qs('.pin').offsetHeight-(qs('.subfilter')?.offsetHeight||0)-9
   scrollTo({top:pos})
 }
 if(opts.focus)qs(opts.focus)?.focus({preventScroll:true})
 if(opts.url){
   try{history[opts.push?'pushState':'replaceState'](null,'',linkForState())}catch{}
   remember()
 }
}
function update(k,n,focus,fromSelect=false){
 if(k==='more'){s.limit+=60}
 else if(k==='legend'){
   if(s.hidden.includes(n))s.hidden=s.hidden.filter(i=>i!==n)
   else if(s.hidden.length<v.series.length-1)s.hidden=s.hidden.concat(n)
   else return toast('请至少保留一条曲线')
 }else{
   if(k!=='range'&&s[k]===n)return
   if(['p','g','m','day','part','same','area','nation','variant'].includes(k))Object.assign(s,{hist:0,hidden:[],limit:30})
   if(['p','m','g','same','variant','day','area','nation','part','range'].includes(k))resetDates()
   if(k==='g')s.m=0
   if(k==='g'||k==='m')Object.assign(s,{area:0,variant:0,yi:0})
   if(k==='variant'){
     s.yi=0
     if(s.m&&n===1&&!s.area)s.area=v.supply.options.indexOf('中国')
   }
   if(k==='hist')s.limit=30
   if(['g','p','m','variant'].includes(k))Object.assign(s,{range:1,same:0})
   s[k==='nation'?'area':k]=n
 }
 draw({url:true,focus,top:['p','g','m','day'].includes(k),keep:['more','styleMode','legend','idx','yi'].includes(k),plot:k==='nation'||k==='part'&&!fromSelect||(['area','variant','same','part'].includes(k)&&qs('.board').getBoundingClientRect().top<qs('.pin').offsetHeight),push:['p','g','m'].includes(k)})
}
function custom(){
 const [min,max]=v.bounds
 function field(label,key,initial){
    const value=s[key]||initial
    if(min.length===10)return `<label>${label}<input name="${key}" type="date" min="${min}" max="${max}" value="${value}" required></label>`
    return `<label>${label}<select name="${key}">${v.all.map((d,i)=>`<option value="${d}" ${value===d?'selected':''}>${v.dates[i]}</option>`).join('')}</select></label>`
 }
 dialog('自定义时间区间',`<form>${field('开始', 'from',v.ds[0]||min)}${field('结束','to',v.ds.at(-1)||max)}<div role="alert" class="up"></div><button type="submit" class="primary">应用到图表和历史明细</button></form>`)
 modal.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const fields=new FormData(e.target)
   const from=fields.get('from'),to=fields.get('to')
   const included=v.all.filter(t=>t>=from&&t<=to)
   if(!included.length){
     modal.querySelector('[role=alert]').textContent=from>to?'开始时间不能晚于结束时间':'区间内没有记录，请扩大范围'
     return
   }
   Object.assign(s,{from:included[0],to:included.at(-1),limit:30})
   modal.close();draw({url:true,focus:'.picker-btn'})
 }
}
async function action(k){
 if(k==='close')return watch.closePlant()||modal.close()
 if(k==='refresh')return load()
 if(k==='date')return custom()
 if(k==='basis')return dialog('统计说明',basis[+!!s.m]+'<p>数据经同花顺 iFinD 获取，历史值可能修订。缺失及不可比数据用 — 表示。</p>')
 if(k==='theme'){s.light=!s.light;remember();draw({keep:true,focus:'.theme'});return}
 if(k==='full'){s.full=!s.full;draw({keep:true,focus:'[data-action=full]'});return}
 if(k==='download'){
   try{toast(await chart.download()?'高清图已生成':'当前没有可导出的数据')}catch{toast('导出失败，请重试')}
 }
 if(k==='link'){
   const link=linkForState()
   try{await navigator.clipboard.writeText(link);toast(feed.preview?'已复制本地预览链接':'已复制当前页面链接')}
   catch{
     dialog('复制当前页面链接','<p>请选中并复制下方链接</p><input aria-label="链接" readonly style="width:100%;margin-top:14px">')
     const input=modal.querySelector('input');input.value=link;input.select()
   }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-k],button[data-action]')
 if(!b)return
 const {action:a,k,i}=b.dataset
 if(a)action(a)
 else if(feed)update(k,Number(i),i==null?'.more':`${b.closest('.history')?'.history ':''}button[data-k="${k}"][data-i="${i}"]`)
})
root.addEventListener('change',e=>{
 const t=e.target
 if(t.matches('select[data-k]'))update(t.dataset.k,+t.value,`select[data-k="${t.dataset.k}"]`,true)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&s.full&&!modal.open)action('full')
})
window.addEventListener('popstate',()=>{if(feed&&!watch.plantHistory()){readLocation();draw({top:true})}})
async function load(){
 if(busy)return
 busy=true
 const refresh=qs('[data-action=refresh]')
 if(refresh){refresh.disabled=true;refresh.textContent='刷新中…'}
 try{
   const fresh=await loadData()
   const first=!feed
   feed=fresh
   if(first)readLocation()
   draw({keep:true})
   if(!first&&!fresh.warning)toast('已刷新')
 }catch(err){
   if(!feed)root.innerHTML='<div class="error" role="alert">暂时无法读取行业数据，请检查网络后重试。<button class="primary" data-action="refresh">重试</button></div>'
   else{
     console.error(err)
     if(refresh){refresh.disabled=false;refresh.textContent='刷新'}
     toast('刷新失败，保留上次数据')
   }
 }finally{busy=false}
}
load()
