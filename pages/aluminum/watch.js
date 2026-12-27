import {mountChart} from './chart.js?v=20261227'
import {esc,icon} from './views.js?v=20261227'
import {pack,fallbackMonth} from './watchData.js?v=20261227'
const {gulf,mozal,indonesia}=pack
const plants=[...gulf,mozal,...indonesia],sum=a=>a.reduce((s,x)=>s+x,0)
const cap=sum(gulf.map(p=>p.capacity)),fmt=(x,n=1)=>Number.isFinite(x)?x.toLocaleString('zh-CN',{minimumFractionDigits:n,maximumFractionDigits:n}):'—'
const pct=x=>Number.isFinite(x)?fmt(x)+'%':'—', sign=(x,n=1)=>Number.isFinite(x)?(x>0?'+':'')+fmt(x,n):'—'
const urlIAI='https://international-aluminium.org/statistics/primary-aluminium-production/'
const urlKP='https://www.kpler.com/blog/aluminium-value-chain-tracking-gulf-alumina-trade-rebuilds-as-smelter-capacity-restarts'
const anchor=(text,url)=>`<a class="external" href="${esc(url)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(text)}<svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></a>`
const ico=(p,w=17)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`
const arrow=ico('M9 5l7 7-7 7',15), info=ico('M12 3a9 9 0 1 0 .1 0 M12 11v5 M12 7.8v.3',16)
function allRows(raw,area){
 const dates=raw.dates
 const v=raw['原铝:产量:'+area+':当月值'],global=raw['原铝:产量:全球:当月值'],china=raw['原铝:产量:中国:当月值']
 const a=dates.map((d,i)=>{
    if(!Number.isFinite(v[i]))return
    const days=new Date(Date.UTC(+d.slice(0,4),+d.slice(5),0)).getUTCDate()
    return {d,days,amt:v[i]/10,day:v[i]*1000/days,other:Number.isFinite(global[i])&&Number.isFinite(china[i])?(global[i]-china[i]-v[i])*1000/days:null}
 }).filter(Boolean)
 let total=0
 const base=a.find(x=>x.d==='2026-01')
 a.forEach(x=>{
    x.annual=x.day*365/10000
    x.recovery=x.day/base.day*100
    x.index2=x.other==null?null:x.other/base.other*100
    x.util=x.annual/cap*100
    x.gap=(base.day-x.day)*365/10000
    x.loss=(base.day-x.day)*x.days/10000
    if(x.d>='2026-03'){total+=x.loss;x.cum=total}
 })
 return a
}
let rows,africa,latest,jan,prev,monthEnd,overview,monthlyNote,usingFallback
const pctdiff=(a,b)=>b===0||!Number.isFinite(b)||!Number.isFinite(a)?NaN:(a/b-1)*100
const since=pack.asOf
const checkDate=pack.checkedOn||since
const stamp=s=>Date.parse(s+'T00:00:00Z')
function periodEnd(str){
 if(!str)return ''
 const e=String(str).trim().replace(/\s/g,'')
 const day=e.match(/(20\d\d)[年-](\d{1,2})[月-](\d{1,2})日?/)
 if(day)return day[1]+'-'+('0'+day[2]).slice(-2)+'-'+('0'+day[3]).slice(-2)
 const parts=e.match(/(20\d\d)(?:-?Q([1-4])|年?第?([一二三四1-4])季度|[年-](\d{1,2})(?:月|$)|年(上|下)半年)?/)
 if(!parts)return ''
 const q=Number(parts[2]||parts[3])||('一二三四'.indexOf(parts[3])+1)
 const mo=q?q*3:Number(parts[4])||(parts[5]==='上'?6:12)
 return new Date(Date.UTC(+parts[1],mo,0)).toISOString().slice(0,10)
}
function plantLoad(p){
 const order=e=>Math.min(stamp(periodEnd(e.utilization.period||e.date)),stamp(periodEnd(e.date)),stamp(periodEnd(e.published||e.date)))
 const event=p.events.filter(e=>e.utilization).sort((a,b)=>order(b)-order(a)||(b.published||b.date).localeCompare(a.published||a.date))[0]
 const u=event&&event.utilization
 const date=event&&(event.published||event.date)
 const cited=!!(event&&event.source&&/^https:\/\//.test(event.url)&&/^\d{4}-\d{2}-\d{2}$/.test(date))
 const rate=u&&u.rate
 const numeric=Number.isFinite(rate)&&rate>=0
 const known=cited&&['企业披露','机构估算','数据测算'].includes(u.kind)&&(numeric||rate==='full'||rate==='above')
 const above=known&&(rate==='above'||rate>100)
 const kind=known?u.kind:'未披露'
 const style=({'企业披露':'reported','机构估算':'estimated','数据测算':'calculated'})[kind]||'missing'
 const period=known&&u.period?u.period:''
 const prefix=period.includes('Q')?period.slice(5)+' ':period?Number(period.slice(5,7))+'月':''
 const value=numeric?(u.approx?'约':'')+Number(rate.toFixed(1))+'%':rate==='full'?'满负荷':'超设计值'
 const age=known?(stamp(checkDate)-order(event))/86400000:0
 const ageText=age>60?(kind==='企业披露'?'最近披露值':'历史参考值'):age>30?'数据较早':''
 const formula=kind==='数据测算'&&!String(u.note||'').includes('÷')?' 全厂同期原铝产量 ÷ 同期天数 × 365 ÷ 同期年产能 × 100%。':''
 return {known,above,kind,style,width:known?(numeric?Math.min(100,rate):100):null,
   label:known?prefix+value:'—',date:cited?date:'',source:cited?event.source:'',period,ageText,
   url:cited?event.url:'',note:cited?(period?'数据期 '+period+'。':'')+(u.note||'')+formula:'暂无可核实的单厂生产负荷资料。'}
}
function dailyNote(){
 const diff=x=>Math.sign(rows[x].day-rows[x-1].day)
 let i=rows.length-1,n=0
 const dir=diff(i)
 while(i>0&&diff(i)===dir){n++;i--}
 return Number(latest.d.slice(5))+' 月日均产量'+(n>1?'连续 '+n+' 个月':'较上月')+(dir>0?'回升':dir<0?'下降':'持平')+'。'
}

function notesForChart(list){
 const marks={}
 for(const p of list)for(const e of p.events){
  if(!['已确认','企业披露'].includes(e.kind)||e.date.length<7||e.date<jan.d)continue
  const key=e.date.slice(0,7), note=p.name+' '+e.label
  marks[key]=marks[key]?marks[key]+'；'+note:note
 }
 return marks
}
const mozalInfo=(()=>{
 const confirmed=mozal.events.filter(e=>['已确认','企业披露'].includes(e.kind)).sort((a,b)=>b.date.localeCompare(a.date))
 const recent=confirmed[0]
 const stop=confirmed.find(e=>e.label==='停产维护')
 const restart=mozal.restartDate||''
 const steps=['电力供应谈判','签署长期供电协议','正式决定复产','电解槽重新通电','首批出铝','全面复产'].map((name,i)=>{
   const e=confirmed.find(v=>v.step===name||v.label===name)
   const status=e?'已确认 · '+e.date:i===0&&confirmed.some(v=>/协商|谈判/.test(v.label))?'进行中':'待确认'
   return {name,status}
 })
 const facts=[['所在地',mozal.region],['停产日期',stop?stop.date:'待核实'],...mozal.facts.filter(pair=>mozal.stage==='停产维护'||pair[0]!=='当前生产负荷'),['复产日期',restart||'未确认']]
 return {stage:mozal.stage,title:restart?'复产日期 '+restart:mozal.stage==='停产维护'?'复产时间待定':mozal.stage,
  summary:recent?recent.date+' · '+recent.text:mozal.summary,latest:recent,steps,facts}
})()
function planFor(p){
 const events=p.events.slice().sort((a,b)=>b.date.localeCompare(a.date))
 const goal=events.find(e=>e.targetDate||e.target&&/投产|出铝|通电|投运/.test(e.label+e.target))||events.find(e=>e.target)
 const cutoff=periodEnd(p.targetDate||(goal&&(goal.targetDate||goal.target)))
 const overdue=!!(cutoff&&cutoff<checkDate&&['建设中','筹备中','规划中'].includes(p.stage)&&
  (p.targetDate||goal.targetDate||/投产|通电|出铝|投运/.test(goal.label+goal.target)))
 const launch=events.find(e=>e.kind==='已确认'&&/全厂投产|出铝|商业化|投运|达产/.test(e.label)&&!/预计|计划|目标/.test(e.label))
 return {overdue,goal:(goal&&(goal.target||goal.targetDate))||p.targetDate||p.next,
   launch:launch?launch.date+' '+launch.label:'未披露'}
}
function workItems(p){
 return (p.works||[]).map(w=>({...w,asOf:w.asOf||p.asOf||'日期待核实'}))
}
function progressFor(p){
 const phases=['筹备','开工','建设','投产','达产']
 const pos=phases.indexOf(p.milestone)
 return phases.map((name,i)=>({name,state:i<pos?'passed':i===pos?'current':'future'}))
}
function supplyOverview(mozal,indonesia){
 const live=['已投产','已达产','爬坡中']
 const groups=[indonesia.filter(p=>live.includes(p.stage)),indonesia.filter(p=>p.stage==='建设中'),indonesia.filter(p=>['筹备中','规划中'].includes(p.stage))]
 const sizes=groups.map(items=>items.reduce((n,p)=>n+p.capacity,0))
 const gulfUnused=Math.max(0,cap-latest.annual)
 const mozalUnused=mozal.stage==='停产维护'?mozal.capacity:null
 const amount=v=>Number.isFinite(v)?v.toFixed(Number.isInteger(v)?0:1):'—'
 const cards=[
  {name:'海湾复产',items:[['未利用产能',amount(gulfUnused)]],status:'日均为1月的'+latest.recovery.toFixed(1)+'%'},
  {name:'Mozal 复产',items:[['未利用产能',amount(mozalUnused)]],status:mozal.stage},
  {name:'印尼新项目',items:[['在建',amount(sizes[1])],['规划',amount(sizes[2])]],status:indonesia.length+' 个项目'}
 ]
 for(const c of cards)c.aria=[c.name,c.status,...c.items.map(([k,v])=>k+' '+v+' 万吨/年')].join('，')
 const tonnes=v=>String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g,',')
 const period=latest.d.slice(0,4)+' 年 '+Number(latest.d.slice(5))+' 月'
 const notes=[
  ['海湾复产进度',period+'日均产量约 '+tonnes(latest.day)+' 吨，为 2026 年 1 月日均产量（约 '+tonnes(jan.day)+' 吨）的 '+latest.recovery.toFixed(1)+'%。若以六厂参考年产能为基准，当月产能利用率为 '+latest.util.toFixed(1)+'%。'],
  ['海湾年化产量','按当月日均产量乘以 365 天折算，约 '+tonnes(latest.annual*10000)+' 吨/年（'+amount(latest.annual)+' 万吨/年）。这反映当月生产速度，全年实际产量取决于各月产量。'],
  ['海湾未利用产能','六厂参考产能 '+cap.toFixed(1)+' 万吨/年减去年化产量 '+amount(latest.annual)+' 万吨/年，未利用产能约 '+amount(gulfUnused)+' 万吨/年。另以 1 月日均产量为基准，年化减量为 '+latest.gap.toFixed(1)+' 万吨/年。'],
  ['Mozal 未利用产能',mozalUnused===null?'暂无可比的年化产量。':'停产维护期间产量按零计算，未利用产能为全厂名义产能 '+amount(mozalUnused)+' 万吨/年。正常生产时的年产量另见铝厂资料。'],
  ['单厂产能利用率','蓝色实线表示企业或股东披露，斜纹表示机构估算，绿色表示按同期产量和产能测算，虚线表示未披露。满负荷按 100% 展示，超过设计产能用箭头标记。日期为资料发布日期。未披露时仅列参考资料，不按零计算。单厂负荷可能是某一时点的水平，海湾月度利用率另按 IAI 产量测算。'],
  ['印尼项目进度','进度条显示最近有依据的阶段。开工以开工仪式或实际开工为准，建设阶段需有具体施工进展。投产后还需要产量或负荷资料来确认达产。分项百分比只对应各自工程。'],
  ['印尼项目','在建只计建设中的项目。规划只计尚未开工的筹备或规划项目。按分期名义产能分别汇总，均不含已投产部分。园区目标不计入项目产能或新增供给。']
 ]
 return {cards,live,groups,sizes,notes}
}
// Monthly series use the same validated feed as 行业月报.
function prepareMonth(month){
 const baseline=month?.dates.indexOf('2026-01')??-1
 usingFallback=baseline<0||month.dates.at(-1)<fallbackMonth.dates.at(-1)||
   !['海湾地区','非洲','全球','中国'].every(k=>month['原铝:产量:'+k+':当月值'][baseline]>0)
 const source=usingFallback?fallbackMonth:month
 rows=allRows(source,'海湾地区')
 africa=allRows(source,'非洲')
 latest=rows.at(-1)
 jan=rows.find(r=>r.d==='2026-01')
 prev=rows.at(-2)
 monthEnd=latest.d
 monthlyNote='月产量受月份天数影响。2026 年 1 月为 '+jan.days+' 天，本期为 '+latest.days+' 天。'
 overview=supplyOverview(mozal,indonesia)
}
const titles=['海湾复产','Mozal 复产','印尼新项目']
const tabs=[['产量走势','产能利用率','供应缺口','主要铝厂','复产动态'],['复产进度','非洲产量','事件记录'],['项目概览','投产时间表','最新动态']]
const init={r:0,t:0,m:0,range:0,mode:1,limit:12,project:'',year:'',kind:'',stage:'',country:'',order:0}
let s={...init},target,ctx,plot,cfg,events,fullscreen=false
const $=sel=>target?.querySelector(sel)
const tabsBtn=(key,arr,x,cl='')=>`<div class="segments ${cl}">${arr.map((name,i)=>btn(key,i,esc(name),i===x)).join('')}</div>`
const btn=(k,v,html,checked,c='',extra='')=>`<button type="button" class="${c} ${checked?'active':''}" data-w="${k}" data-v="${esc(v)}" ${checked==null?'':'aria-pressed="'+checked+'"'} ${extra}>${html}</button>`
const tool=(k,label,ic)=>btn(k,0,ic,null,'icon-btn',`aria-label="${label}" title="${label}"`)
const smallLink=(key,v,title)=>btn(key,v,esc(title)+arrow,null,'wlink')
const src=(name,url)=>anchor(name,url)
const facts=a=>`<dl class="wfacts">${a.map(([key,value])=>`<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`
const flag=(str,color='blue')=>`<span class="wflag ${color}">${esc(str)}</span>`
const filters=(key,name,pairs)=>`<select aria-label="${name}" data-wselect="${key}">${[['',name],...pairs].map(([k,v])=>`<option value="${esc(k)}" ${s[key]===k?'selected':''}>${esc(v)}</option>`).join('')}</select>`
const choices=(k,n,vs)=>filters(k,n,[...new Set(vs)].map(a=>[a,a]))
const panel=(name,html,tools='',cl='')=>`<section class="panel wp ${cl}"><div class="wh"><h2>${name}</h2>${tools}</div>${html}</section>`
const metric=(name,value,unit='',hint='',cl='')=>`<div class="wnum"><span>${name}</span><div><b class="${cl}">${value}</b>${unit?`<small>${unit}</small>`:''}</div>${hint?`<small>${hint}</small>`:''}</div>`
const diff=(v,n=1,u='%')=>Number.isFinite(v)?`<b class="${v>0?'up':v<0?'down':''}">${sign(v,n)}${u}</b>`:'—'
const tint=()=>ctx.light?['#a3650d','#236fcb','#008474','#865dc4','#c55747','#447991']:['#f3c680','#81b9ff','#55d5bd','#b5a1fa','#ffa285','#9acadd']
function ill(i){
 const a=[
 'M3 78h137M12 76V56l21-9v9l21-9v9l22-9v29M19 63h8v6h-8zm18 0h8v6h-8zm18 0h8v6h-8zM27 48l2-25h8l1 30m-10-22h9m10 20 2-34h8l2 36M49 26h8M80 76V42l12-8 12 8v34M80 46h24M80 70h24M92 34V24h20v13M109 76V51h19v25M112 51V32h10v19M109 57h19M8 82h110',
 'M5 78h132M37 78l12-19 8-33 5-17 5 17 8 33 12 19M52 45 72 60H51l20-15M50 60l30 18M75 60 44 78M52 44l17-15M72 44 55 29M40 29h44L65 20h-6zM33 45h58L70 36M33 45l20-9M39 29v6m45-6v6M33 45v6m58-6v6M7 30q14 12 32 5M84 34q23 12 52-2M4 47q15 8 29 4M91 51q23 7 46-3M97 78V64l10-5 11 5v14m-16-9h10m-4-9V43M20 82h102',
 'M5 78h134M22 78V41H13v-7h42v7H12M33 41v37M25 43l8 9-11 10 10 10-7 6M13 34 28 19v14M28 19l27 15M50 41v13M78 78V25H55v-6h76l-5 6H77M88 25v53M78 25l10 9-10 10M56 19 83 6v13m0-13 43 13M117 25v18m-4-1 4 5 4-5M45 78V61h25v17M51 66h6m4 0h5m32 12V55h28v23M103 61h18m-18 6h18M24 82h106'
 ][i]
 return `<svg class="will" viewBox="0 0 144 88" aria-hidden="true"><path d="${a}" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55"/></svg>`
}
function top(){
 const tiles=overview.cards.map(({name,items,status,aria},i)=>{
  const values=items.map(([label,value])=>`<span class="wcmetric"><span>${label}</span><b>${value}</b></span>`).join('')
  const head=`<span class="wcname">${name}<span class="wtag">${esc(status)}</span></span>`
  const unit=`<small class="wcunit">万吨/年</small>`
  const foot=`<span class="wcmob">${i===2?'万吨/年 · ':''}${esc(status)}</span>`
  return btn('r',i,head+'<span class="wcmain">'+values+unit+'</span>'+foot+ill(i),s.r===i,'wcard wc'+i,'aria-label="'+esc(aria)+'"')
 })
 return `<div class="wintro"><h2>未来供给跟踪</h2><span>项目资料 ${since}</span>${btn('method',0,info+'统计说明',null,'wlink')}</div>
 ${usingFallback?'<div role="status" class="warning">月度数据暂未同步，显示截至 '+monthEnd+' 的已核验数据。</div>':''}
 <div class="wcards">${tiles.join('')}</div>`
}
function legend(name,color,dashed=false){return `<span class="wkey ${dashed?'dash':''}" style="--lk:${color}">${name}</span>`}
function sortDates(a,b){return b.date.localeCompare(a.date)}
function eventList(list,which=false){
 if(!list.length)return `<div class="wempty">没有符合条件的记录。${btn('reset',0,'清除筛选',null,'wlink')}</div>`
 return `<div class="wtimeline">${list.map(e=>`<article><div><time>${e.date}</time>${e.published&&e.published!==e.date?`<small>发布 ${esc(e.published)}</small>`:""}${e.kind==='已确认'?'':flag(e.kind,e.kind==='计划'?'blue':'amber')}${which?btn('plant',e.id,esc(e.name),null,'wtaglink'):''}</div>
 <h3>${esc(e.label)}${e.target?`<span> · ${esc(e.target)}</span>`:''}</h3>
 <p>${esc(e.text)} ${src(e.source,e.url)}</p></article>`).join('')}</div>`
}
function eventPane(list,chron=false){
 const items=list.flatMap(p=>p.events.map(e=>({...e,name:p.name,id:p.id}))).sort(sortDates)
 const show=items.filter(e=>(!s.project||s.project===e.id)&&(!s.year||e.date.startsWith(s.year))&&(!s.kind||s.kind===e.kind))
 if(chron!==!!s.order)show.reverse()
 const tools=`<div class="wfilters">${list.length<2?'':filters('project',s.r?'全部项目':'全部铝厂',list.map(p=>[p.id,p.name]))}${choices('year','全部年份',items.map(x=>x.date.slice(0,4)))}${choices('kind','全部类型',items.map(x=>x.kind))}${btn('order',+!s.order,chron!==!!s.order?'最早在前 ↑':'最新在前 ↓',null,'wlink')}</div>`
 const plan=chron?`<div class="wtablebox wplan"><table><thead><tr><th>项目</th><th>最早记录</th><th>出铝或投产披露</th><th>后续计划或关注事项</th></tr></thead><tbody>${list.filter(p=>!s.project||s.project===p.id).map(p=>`<tr><td>${btn('plant',p.id,esc(p.name),null,'wlink')}</td><td>${p.events.map(e=>e.date).sort()[0]}</td><td>${esc(planFor(p).launch)}</td><td>${esc(planFor(p).goal)}${planFor(p).overdue?flag("投产待核实","amber"):""}</td></tr>`).join('')}</tbody></table></div>`:''
 return panel(chron?'印尼项目时间表':'事件记录',tools+(chron&&!s.kind&&!s.year?plan:'')+eventList(show,list.length>1),`<small>${show.length} 条记录</small>`)
}
// A profile adds one same-URL history entry. Returning to the list leaves its chart and filters mounted.
let openPlant=null
function closePlant(){
 if(!openPlant)return false
 if(!openPlant.closing){
  try{history.back();openPlant.closing=true}catch{openPlant=null;return false}
 }
 return true
}
function plantHistory(){
 if(!target)return false
 const next=history.state?.watchPlant
 if(openPlant){
  const {href,y}=openPlant
  openPlant=null
  ctx.modal.close()
  if(!next&&location.href===href){scrollTo(0,y);return true}
 }
 if(next?.href!==location.href||next.view!==ctx.linkForState())return false
 const p=plants.find(row=>row.id===next.id)
 if(!p)return false
 if(s.limit!==next.limit){s.limit=next.limit;render()}
 detail(p,next)
 requestAnimationFrame(()=>{if(openPlant===next)scrollTo(0,next.y)})
 return true
}
function loadBlock(p,detail=false){
 const u=plantLoad(p)
 const track=`<span aria-hidden="true" class="wmeter ${u.style}${u.above?' over':''}">${u.known?`<i style="width:${u.width}%"></i>`:''}</span>`
 const ref=u.url?`<span class="wbyline">${u.known?'':'参考 '}${esc(u.source)} · <time datetime="${u.date}">${u.date}</time></span>`:''
 return `<div class="wload ${u.style}">
   <div class="wloadline"><span class="wloadtitle">产能利用率</span>${track}<span class="wloadvalue">${esc(u.label)}</span></div>
   <div class="wloadmeta"><span class="wkind">${u.kind}</span>${ref}${u.ageText?`<span class="wstale">${u.ageText}</span>`:""}${detail&&u.url?src('查看原文',u.url):''}</div>
   ${detail?`<p>${esc(u.note)}</p>`:''}</div>`
}
function detail(p,entry){
 if(!entry){
  entry={id:p.id,href:location.href,view:ctx.linkForState(),y:scrollY,limit:s.limit}
  try{history.pushState({watchPlant:entry},'')}catch{entry=null}
 }
 openPlant=entry
 ctx.dialog(esc(p.name),`<div class="wdetail"><p>${esc(p.full)} · ${esc(p.region)}</p>
 <div class="wfocal">${flag(p.stage)}<b>${p.capacity} 万吨/年</b>${gulf.includes(p)?'<small>Kpler 产能参考</small>':'<small>名义规模</small>'}</div>
 <p>${esc(p.summary)}</p>${p.projectNote?'<p class="wprojectnote">'+esc(p.projectNote)+'</p>':''}${gulf.includes(p)?loadBlock(p,true):''}${facts([...(gulf.includes(p)?[['按满产折算月产量',fmt(p.capacity/12,2)+' 万吨']]:[]),...p.facts,['下一步关注',p.next]])}<h3>进展与来源</h3>${eventList([...p.events].sort(sortDates))}</div>`)
}
function method(){
 ctx.dialog('统计说明与数据来源',`<div class="wdetail">
 <h3>项目资料截至 ${since}</h3><p>月度产量截至 ${monthEnd}。铝厂及项目资料来自各条事件的公开原文。打开来源需要联网。资料按披露日或实际节点标注，时间精度以原文为准。</p>
 ${overview.notes.map(([name,note])=>`<h3>${esc(name)}</h3><p>${esc(note)}</p>`).join('')}
 <h3>海湾地区</h3>
 <p>按 ${src('国际铝业协会 IAI',urlIAI)} 的 GCC 原铝定义，覆盖阿联酋、巴林、沙特、卡塔尔及阿曼。科威特无原铝电解厂，伊朗不在本组。原铝指电解槽产出的铝液，不含再生铝及合金添加量。${src('六厂名录','https://gac.ae/products/')}</p>
 <p>日均产量 = 当月产量 ÷ 当月天数。2026 年 1 月日均 ${fmt(jan.day,0)} 吨为固定基准。恢复水平 = 当月日均 ÷ 1 月日均，反映产量相对水平。</p>
 <p>年化产量 = 日均产量 × 365。产能利用率 = 年化产量 ÷ ${fmt(cap)} 万吨，按 ${src('Kpler 2026-11-24',urlKP)} 六厂产能估算。基准期为 2026 年 1 月。电解槽重启比例与实际产能利用率分开记录。</p>
 <p>月度减量 =（1 月日均 − 当月日均）× 当月天数。累计减量从 2026 年 3 月起逐月相加。年化减量按日均差额乘 365，负值表示超过基准。差额不作全年预测或因果归因。</p>
 <p>海外对比将海湾和海外其余地区的日均产量分别以 2026 年 1 月为 100。海外其余地区 = 全球 − 中国 − 海湾。</p>
 <h3>Mozal 与印尼</h3><p>非洲月度产量仅作地区参考。Mozal 全厂正常产量按 2025 财年权益产量折算。印尼只统计收录的原铝项目，分期去重，建设与投运规模分列，项目产能不代表新增产量。</p>
 <p>环比对照上月，同比对照上年同月。缺数、无可比基期或分母为零时显示 —。环比、同比按未舍入数据计算。供应缺口上期为零或负数时不显示比例变化。</p></div>`)
}
function plantTable(){
 const list=gulf.filter(p=>!s.country||p.region===s.country)
 const total=sum(list.map(p=>p.capacity))
 const rows=list.map(p=>{
  return btn('plant',p.id,`<div class="wpname"><b>${esc(p.name)}</b><small>${esc(p.region)}</small></div>
   <div class="wcap">${fmt(p.capacity)} <small>万吨/年</small></div>
   ${loadBlock(p)}
   <div class="wresume">${flag(p.stage,p.stage==='复产中'?'amber':'teal')}<span>${esc(p.summary)}</span></div>${arrow}`,null,'wprow')
 }).join('')
 const content=`<div class="wtotal">${list.length} 家铝厂 · 产能合计 ${fmt(total)} 万吨/年</div>
  <div class="wplants"><div class="wprow wlabel"><span>铝厂 / 地区</span><span>产能（万吨/年）</span><span>产能利用率</span><span>复产情况</span></div>${rows}</div>
  <p class="wfoot">日期为资料发布日期。虚线表示未披露，仅列参考资料。产能采用 ${src('Kpler',urlKP)} 口径。点击铝厂查看原文。</p>`
 return panel('海湾六厂',content,choices('country','全部国家',gulf.map(p=>p.region)))
}
const metricGroups=[['day','amt','recovery'],['util','recovery','annual'],['gap','loss','cum'],['amt','day']]
const meta={day:['日均产量','吨/日',0],amt:['月产量','万吨',1],recovery:['恢复水平','%',1],index2:['海外其余地区','%',1],util:['产能利用率','%',1],annual:['年化产量','万吨/年',1],gap:['年化减量','万吨/年',1],loss:['月度减量','万吨',2],cum:['累计减量','万吨',2]}
function report(){
 const africaView=s.r===1,idx=africaView?3:s.t, keys=metricGroups[idx], key=keys[s.m]||keys[0]
 const [label,u,n]=meta[key],all=africaView?africa:rows,current=all.at(-1),pm=all.at(-2),ly=all.at(-13)
 const base=africaView?africa.find(x=>x.d===jan.d):jan
 const comp=!idx&&s.m===2
 const available=idx===1||idx===2||comp?[0]:[0,1,2,3]
 const range=available.includes(s.range)?s.range:0
 const visible=all.filter(x=>x.d>=(range===0?(available.length>1?current.d.slice(0,4)+'-01':key==='cum'?'2026-03':jan.d):'')&&Number.isFinite(x[key])).slice(available.length===1?0:-[12,12,36,5000][range])
 const vals=visible.map(x=>x[key])
 const series=[{name:comp?'海湾地区':label,values:vals,type:['amt','gap','loss'].includes(key)?'bar':'line',color:tint()[africaView?2:0]}]
 if(comp)series.push({name:'海外其余地区',values:visible.map(x=>x.index2),color:tint()[1]})
 const title=(africaView?'非洲原铝':'海湾原铝')+(comp?'日均指数':label)
 const guide=comp?100:idx===2?null:key==='amt'?null:key==='util'?100:base[key]
 const notches=visible.length<=12&&!comp&&!['amt','gap','loss'].includes(key)?[...new Set([vals.indexOf(Math.min(...vals)),vals.length-1])].filter(i=>i===vals.length-1||vals.length-i>2).map(i=>[i,fmt(vals[i],n)+(u==='%'?'%':'')]):[]
 const marks=idx===0&&!comp?notesForChart(gulf):africaView?notesForChart([mozal]):{}
 cfg={marks,title,source:idx===1?'IAI · iFinD / Kpler · 测算':'国际铝业协会 IAI · iFinD',unit:comp?'指数':u,labels:visible.map(x=>x.d),series,guide,notches,showDots:true}
 const ranges=available.length>1?tabsBtn('range',['当年','1 年','3 年','全部'],range):''
 let stats,note
 const basic=(k,desc)=>metric(desc,fmt(current[k],meta[k][2]),meta[k][1],`<span>环比 ${diff(pctdiff(current[k],pm[k]))}</span> <span>同比 ${diff(pctdiff(current[k],ly[k]))}</span>`,key===k?'gold':'')
 if(africaView){
    stats=basic('amt','非洲月产量')+basic('day','日均产量')
    note='非洲合计包含多家铝厂，无法据此单独判断 Mozal 是否复产。'
 }else if(idx===0){
   const delta=(latest.day-prev.day)/(latest.day+latest.other-prev.day-prev.other)*100
   stats=comp?metric('海湾日均增量',sign(latest.day-prev.day,0),'吨','较上月')+metric('海外其余地区',sign(latest.other-prev.other,0),'吨','日均增量')+metric('海湾贡献',pct(delta),'','占海外日均净增量'):basic('amt','当月产量')+basic('day','日均产量')+metric(key==='amt'?'月量较 1 月减少':'日均较 1 月减少',key==='amt'?pct(-pctdiff(latest.amt,jan.amt)):pct(100-latest.recovery),'',key==='amt'?fmt(jan.amt-latest.amt)+' 万吨':fmt(jan.day-latest.day,0)+' 吨/日')
   note=comp?'2026 年 1 月日均产量设为 100。海外其余地区为全球扣除中国和海湾。':key==='day'?dailyNote()+'点选蓝色标记查看当月事件。':monthlyNote
 }else if(idx===1){
   stats=metric('产能利用率',pct(current.util),'','按六厂总产能测算',key==='util'?'gold':'')+metric('相对 1 月水平',pct(current.recovery),'','按日均产量计算',key==='recovery'?'gold':'')+metric('年化产量',fmt(current.annual),'万吨/年','未利用产能 <span>'+fmt(Math.max(0,cap-current.annual))+' 万吨/年</span>',key==='annual'?'gold':'')
   note='利用率以六厂年产能为分母。恢复水平以 2026 年 1 月日均产量为分母。'
 }else{
   stats=metric('年化减量',fmt(latest.gap),'万吨','按日均差额 × 365',key==='gap'?'gold':'')+metric('当月减量',fmt(latest.loss,2),'万吨','按当月天数折算',key==='loss'?'gold':'')+metric('累计减量',fmt(latest.cum,2),'万吨','自 2026 年 3 月起',key==='cum'?'gold':'')
   note='以 2026 年 1 月日均产量为基准。负数表示超过基准，年化值仅反映当月速度。'
 }
 const opts=`<div class="flex">${tool('download','保存高清图表',icon('download'))}${tool('expand','全屏查看',icon('expand'))}</div>`
 const controls=tabsBtn('m',keys.map((k,i)=>!idx&&i===2?'海外对比':meta[k][0]),s.m,'wtype')
 const markers=legend(series[0].name,series[0].color)+(comp?legend(series[1].name,series[1].color):guide!=null?legend((key==='util'?'满产 ':'1 月基准 ')+fmt(guide,n)+(u==='%'?'%':''),'var(--muted)',true):'')
 const chart=panel(`${africaView?'非洲':'海湾'}原铝 <small>${current.d}</small>`,`<div class="wstats">${stats}</div><div class="wcontrols">${controls}${ranges}</div><div class="wlegend">${markers}</div><div class="canvas-wrap wcanvas"></div><div class="wfoot">${note}</div>`,opts,'wplot')
 const hkeys=comp?['recovery','index2']:africaView?['amt','day']:idx===2?['gap','loss','cum']:idx===1?['annual','util','recovery']:['amt','day']
 const change=(a,b)=>{
   if(!Number.isFinite(b))return '—'
   if(!s.mode&&(u==='%'||comp))return diff(a-b,1,comp?' 点':' 个百分点')
   if(!s.mode)return diff(a-b,n,'')
   if(idx===2&&b<=0)return '—'
   return diff(pctdiff(a,b))
 }
 const hist=visible.slice(-s.limit).reverse().map(x=>{
   const i=all.indexOf(x),get=d=>all[i-d]&&(!idx||africaView||all[i-d].d>='2026-01')?all[i-d][key]:null
   return `<tr><td>${x.d}</td>${hkeys.map(k=>`<td class="${key===k?'gold':''}">${fmt(x[k],meta[k][2])}${meta[k][1]==='%'&&!comp?'%':''}</td>`).join('')}<td>${change(x[key],get(1))}</td>${idx===1||idx===2?'':'<td>'+change(x[key],get(12))+'</td>'}</tr>`
 }).join('')
 const h=panel('历史明细',`<div class="wtablebox"><table><thead><tr><th>月份</th>${hkeys.map(k=>`<th>${comp?k==='recovery'?'海湾指数':'海外其余地区':meta[k][0]}${meta[k][1]==='%'?'':' ('+meta[k][1]+')'}</th>`).join('')}<th>环比</th>${idx===1||idx===2?'':'<th>同比</th>'}</tr></thead><tbody>${hist}</tbody></table></div>${visible.length>s.limit?btn('more',0,'展开更多月份',null,'more'):''}`,`<div class="flex"><small>${comp?'海湾指数':label}变化</small>${tabsBtn('mode',['数值','比例'],s.mode)}</div>`,'whistory')
 return `<div class="wlayout${africaView?'':' wgulf'}">${chart}${africaView?mozalFacts():''}</div>${h}`
}
function mozalFacts(){return panel('Mozal 铝厂',facts(mozalInfo.facts)+smallLink('plant','mozal','查看资料与依据'),flag(mozal.stage,'amber'))}
function mozalView(){
 const {title,summary,steps,latest:e}=mozalInfo
 const process=`<div class="wcall"><strong>${esc(title)}</strong><p>${esc(summary)} ${e?src(e.source,e.url):''}</p></div><ol class="wsteps">${steps.map(x=>`<li>${x.name}${x.status==='待确认'?'<small>待确认</small>':flag(x.status,'amber')}</li>`).join('')}</ol>`
 return `<div class="wlayout">${panel('关键节点',process,smallLink('t',2,'查看事件'))}${mozalFacts()}</div>${panel('最近进展',eventList([...mozal.events].sort(sortDates).slice(0,3)),smallLink('t',2,'全部事件'))}`
}
function indoView(){
 const {live,groups,sizes}=overview
 const stats=`<div class="wstats wistats">${sizes.map((v,i)=>metric(['已投产（含达产）','建设中','筹备中'][i],v,'万吨/年',groups[i].length+' 个项目')).join('')}</div>`
 const data=s.stage?indonesia.filter(p=>p.stage===s.stage):indonesia
 const list=data.map(p=>{
  const progress=progressFor(p).map(step=>`<span class="wphase ${step.state}">${step.name}</span>`).join('')
  const parts=workItems(p).map(w=>`<div class="wpartbar"><span>${esc(w.name)} <small>${esc(w.asOf)}</small></span><span class="wmeter"><i style="width:${w.pct}%"></i></span><b>${w.pct}%</b></div>`).join('')
 const text=parts||esc(p.summary)
  return btn('plant',p.id,`<div class="wdesc"><b>${esc(p.name)}</b><small>${esc(p.region)}</small></div>
    <span class="wcap">${fmt(p.capacity,0)} <small>万吨/年</small></span>
    <div class="wprogress">${progress}</div>
    <div class="wtext">${flag(p.stage,live.includes(p.stage)?'teal':p.stage==='建设中'?'blue':'amber')}${planFor(p).overdue?flag("投产待核实","amber"):""}${text}</div>${arrow}`,null,'wirow')
 }).join('')
 return panel('印尼电解铝项目',stats+`<div class="wirow wlabel"><span>项目 / 地区</span><span>产能（万吨/年）</span><span>项目进度</span><span>最近进展</span></div>
  ${list||'没有匹配的项目'}<div class="wfoot">进度条标出最近披露的阶段。工程百分比按各自范围列示。点击项目查看时间和来源。</div>`,choices('stage','全部阶段',indonesia.map(p=>p.stage)))
}
function body(){
 if(!s.r)return s.t===4?eventPane(gulf):s.t===3?plantTable():report()
 if(s.r===1)return [mozalView,report,()=>eventPane([mozal])][s.t]()
 return s.t===0?indoView():eventPane(indonesia,s.t===1)
}
function paint(){
 plot?.destroy()
 plot=null
 if(!cfg||!$('.wcanvas'))return
 cfg.series.forEach((o,i)=>o.color=tint()[i?1:s.r===1?2:0])
 plot=mountChart($('.wcanvas'),{...cfg,light:ctx.light})
}
function render(focus){
 const oldScroll=$('.wtablebox')?.scrollLeft||0
 cfg=null
 target.innerHTML=top()+`<div class="wsticky">${tabsBtn('t',tabs[s.r],s.t,'wtabs')}<div class="wsubmeta">${s.r===0&&s.t<3?'IAI · '+monthEnd:titles[s.r]}</div></div>`+body()+`<div class="wfoot wsource">${s.r===2?'项目披露见各项目档案':s.r===1?'数据来源　South32、Eskom、'+src('IAI',urlIAI):'数据来源　'+src('国际铝业协会 IAI',urlIAI)+' · iFinD　'+src('Kpler 六厂研究',urlKP)}</div>`
 paint()
 if(focus){
  const el=$(focus);el?.focus({preventScroll:true})
  if($('.wtablebox')&&oldScroll)$('.wtablebox').scrollLeft=oldScroll
 }
}
function closeBig(){
 fullscreen=false
 document.documentElement.classList.remove('wlock')
 $('.wplot')?.classList.remove('wbig')
 for(const el of document.querySelectorAll('[data-winert]')){el.inert=false;delete el.dataset.winert}
}
function toggleBig(){
 const btn=$('[data-w=expand]')
 if(!fullscreen){
  fullscreen=true;document.documentElement.classList.add('wlock')
  $('.wplot').classList.add('wbig')
  for(const el of document.querySelectorAll('.pin,.foot,.wgrid>:not(.wlayout),.wlayout>:not(.wplot)')){
    el.inert=true;el.dataset.winert='true'
  }
 }else closeBig()
 btn.innerHTML=icon(fullscreen?'shrink':'expand')
 btn.title=fullscreen?'退出全屏':'全屏查看'
 btn.setAttribute('aria-label',btn.title)
 btn.focus({preventScroll:true})
}
function jump(k,v){
 if(k==='method')return method()
 if(k==='plant')return detail(plants.find(p=>p.id===v))
 if(k==='expand')return toggleBig()
 if(k==='download')return plot?.download().then(ok=>ctx.toast(ok?'高清图已生成':'暂无数据')).catch(()=>ctx.toast('导出失败，请重试'))
 const prevFull=fullscreen, top=scrollY
 if(fullscreen)closeBig()
 if(k==='t'||k==='r')s={...init,r:s.r,mode:s.mode,[k]:+v}
 else if(k==='reset')Object.assign(s,{project:'',year:'',kind:'',stage:'',country:''})
 else if(k==='more')s.limit+=36
 else{
  s[k]=typeof init[k]==='number'?Number(v):v
  if(k==='range'||k==='m')s.limit=12
  if(k==='m'&&s.m===2&&s.r===0&&s.t===0)s.range=0
 }
 const selector=['year','stage','kind','project','country'].includes(k)?'[data-wselect="'+k+'"]':'[data-w="'+k+'"][data-v="'+v+'"]'
 render(selector)
 if(prevFull)toggleBig()
 else if(k==='r')scrollTo(0,0)
 else if(k==='t')scrollTo(0,Math.min(top,$('.wcards').getBoundingClientRect().bottom+scrollY-document.querySelector('.pin').offsetHeight))
 try{history[k==='r'||k==='t'?'pushState':'replaceState'](null,'',ctx.linkForState())}catch{}
}
function start(node,c){
 prepareMonth(c.month)
 target=node;ctx=c;target.classList.add('wgrid')
 events=new AbortController()
 const opt={signal:events.signal}
 target.addEventListener('click',e=>{const b=e.target.closest('button[data-w]');if(b)jump(b.dataset.w,b.dataset.v)},opt)
 target.addEventListener('change',e=>{if(e.target.dataset.wselect)jump(e.target.dataset.wselect,e.target.value)},opt)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fullscreen)toggleBig()},opt)
 ctx.modal.addEventListener('cancel',e=>{if(closePlant())e.preventDefault()},opt)
 render()
 if(history.state?.watchPlant)plantHistory()
}
function stop(){
 if(openPlant){openPlant=null;ctx.modal.close()}
 closeBig();events?.abort();plot?.destroy();plot=cfg=target=null
}
function read(q){
 s={...init}
 const readInt=(k,n)=>{const a=Number(q.get('w'+k));if(Number.isInteger(a)&&a>=0&&a<n)s[k]=a}
 readInt('r',3);readInt('t',tabs[s.r].length);if(s.r===2&&q.get('wt')==='3')s.t=2;readInt('m',s.r===1?2:3);readInt('range',4)
 for(const k of ['mode','order'])if(q.has('w'+k))readInt(k,2)
 for(const k of ['year','stage','kind','country','project']){
  const val=q.get('w'+k)
  const valid={project:plants.map(p=>p.id),country:gulf.map(p=>p.region),stage:indonesia.map(p=>p.stage),kind:plants.flatMap(p=>p.events.map(e=>e.kind)),year:plants.flatMap(p=>p.events.map(e=>e.date.slice(0,4)))}
  if(valid[k].includes(val))s[k]=val
 }
}
function write(q){for(const k in init)if(s[k]!==init[k]&&k!=='limit')q.set('w'+k,s[k])}
function retheme(light){ctx.light=light;render()}
export const watch={asOf:since,start,stop,read,write,retheme,closePlant,plantHistory}
