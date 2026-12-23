// Pure calculation layer adapted from the official mini program. No WX runtime.
import {panel as supplyPanel} from './supply.js'
const METRICS=[
  {id:'a00_yangtze_shanghai',label:'电解铝价格',title:'长江有色上海 A00 铝现货',unit:'元/吨'},
  {id:'inventory_ifind_total',label:'电解铝库存',title:'iFinD 电解铝社会库存合计',unit:'吨'},
  {id:'alumina_shandong_986',label:'氧化铝价格',title:'山东有色 98.6% 氧化铝',unit:'元/吨'},
];

const dateValid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
function validateDataset(d){
  if(!d||d.version!==1||!dateValid(d.date)||!d.series||!d.status)throw Error('数据版本无效');
  for(const m of METRICS){const rows=d.series[m.id];if(!Array.isArray(rows)||!['current','retained','missing'].includes(d.status[m.id])||rows.some((r,i)=>!r||!dateValid(r.date)||r.date>d.date||!Number.isFinite(r.value)||r.unit!==m.unit||(i>0&&rows[i-1].date<=r.date)))throw Error('指标数据无效：'+m.label);}
  return d;
}
const schema={
 "2": {
  "name": "电解铝:产量:全国:当月值",
  "freq": "月",
  "unit": "万吨"
 },
 "3": {
  "name": "电解铝:产量:全国:累计值",
  "freq": "月",
  "unit": "万吨"
 },
 "4": {
  "name": "电解铝:加权平均完全成本:全国:当月值",
  "freq": "月",
  "unit": "元/吨"
 },
 "5": {
  "name": "电解铝:加权平均完全成本:新疆:当月值",
  "freq": "月",
  "unit": "元/吨"
 },
 "6": {
  "name": "电解铝:加权平均完全成本:云南:当月值",
  "freq": "月",
  "unit": "元/吨"
 },
 "7": {
  "name": "电解铝:理论盈亏:新疆:当月值",
  "freq": "月",
  "unit": "元/吨"
 },
 "8": {
  "name": "电解铝:理论盈亏:云南:当月值",
  "freq": "月",
  "unit": "元/吨"
 },
 "9": {
  "name": "电解铝:理论盈利产能:当月值",
  "freq": "月",
  "unit": "万吨"
 },
 "10": {
  "name": "电解铝:理论盈利产能:占运行产能比:当月值",
  "freq": "月",
  "unit": "%"
 },
 "11": {
  "name": "氧化铝:加权平均完全成本:当月值",
  "freq": "月",
  "unit": "元/吨"
 },
 "12": {
  "name": "氧化铝:平均盈亏:当月值",
  "freq": "月",
  "unit": "元/吨"
 },
 "13": {
  "name": "吨铝生产成本占比:电力:当月值",
  "freq": "月",
  "unit": "%"
 },
 "14": {
  "name": "吨铝生产成本占比:氧化铝:当月值",
  "freq": "月",
  "unit": "%"
 },
 "15": {
  "name": "吨铝生产成本占比:阳极:当月值",
  "freq": "月",
  "unit": "%"
 },
 "16": {
  "name": "吨铝生产成本占比:电解槽原料:当月值",
  "freq": "月",
  "unit": "%"
 },
 "17": {
  "name": "吨铝生产成本占比:三费:当月值",
  "freq": "月",
  "unit": "%"
 },
 "18": {
  "name": "吨铝生产成本占比:制造费用:当月值",
  "freq": "月",
  "unit": "%"
 },
 "19": {
  "name": "吨铝生产成本占比:人工成本:当月值",
  "freq": "月",
  "unit": "%"
 },
 "20": {
  "name": "吨铝生产成本占比:折旧费用:当月值",
  "freq": "月",
  "unit": "%"
 },
 "21": {
  "name": "吨铝生产成本占比:其他:当月值",
  "freq": "月",
  "unit": "%"
 },
 "22": {
  "name": "电解铝:运行产能:全国:当月值",
  "freq": "月",
  "unit": "万吨/年"
 },
 "23": {
  "name": "电解铝:建成产能:全国:当月值",
  "freq": "月",
  "unit": "万吨/年"
 },
 "24": {
  "name": "电解铝:产能利用率:全国:当月值",
  "freq": "月",
  "unit": "%"
 },
 "26": {
  "name": "氧化铝:产量:当月值",
  "freq": "月",
  "unit": "万吨"
 },
 "27": {
  "name": "氧化铝:产量:累计值",
  "freq": "月",
  "unit": "万吨"
 },
 "32": {
  "name": "铝:产量:全球",
  "freq": "年",
  "unit": "万吨"
 },
 "33": {
  "name": "铝:产量:美国",
  "freq": "年",
  "unit": "万吨"
 },
 "34": {
  "name": "铝:产量:澳大利亚",
  "freq": "年",
  "unit": "万吨"
 },
 "35": {
  "name": "铝:产量:巴林",
  "freq": "年",
  "unit": "万吨"
 },
 "36": {
  "name": "铝:产量:巴西",
  "freq": "年",
  "unit": "万吨"
 },
 "37": {
  "name": "铝:产量:加拿大",
  "freq": "年",
  "unit": "万吨"
 },
 "38": {
  "name": "铝:产量:中国",
  "freq": "年",
  "unit": "万吨"
 },
 "39": {
  "name": "铝:产量:冰岛",
  "freq": "年",
  "unit": "万吨"
 },
 "40": {
  "name": "铝:产量:印度",
  "freq": "年",
  "unit": "万吨"
 },
 "41": {
  "name": "铝:产量:挪威",
  "freq": "年",
  "unit": "万吨"
 },
 "42": {
  "name": "铝:产量:俄罗斯",
  "freq": "年",
  "unit": "万吨"
 },
 "43": {
  "name": "铝:产量:阿拉伯联合酋长国",
  "freq": "年",
  "unit": "万吨"
 },
 "44": {
  "name": "铝:产量:其他国家",
  "freq": "年",
  "unit": "万吨"
 },
 "52": {
  "name": "平均价:氧化铝",
  "freq": "日",
  "unit": "元/吨",
  "code": "S010596293"
 },
 "53": {
  "name": "平均价(市场):含税现款:预焙阳极(C≥96%):中国",
  "freq": "日",
  "unit": "元/吨",
  "code": "S024227489"
 }
}
function unpack(dataset){
 const payload=dataset.industry
 if(!payload||payload.version!==1||!payload.daily||!payload.daily[52]||!payload.daily[53])throw Error('行业数据版本不匹配')
 const raw={}
 for(const id of Object.keys(schema)){
   const row=payload.values[id],info=payload.meta[id]
   if(!row||!Object.keys(row).length||Object.keys(schema[id]).some(k=>info[k]!==schema[id][k]))throw Error('指标口径不匹配')
   for(const t of Object.keys(row)){
     const full=t+(+id<32?'-01':+id<52?'-01-01':'')
     if(full>dataset.date||new Date(full).toISOString().slice(0,10)!==full||!Number.isFinite(row[t])||(+id>=52&&row[t]<=0))throw Error('行业记录无效')
   }
   raw[id]=row
 }
 for(const [id,key] of [[54,'a00_yangtze_shanghai'],[55,'inventory_ifind_total']]){
   raw[id]={}
   for(const r of dataset.series[key])raw[id][r.date]=id===55?r.value/10000:r.value
 }
 for(const id of [52,53,54,55])if(Object.keys(raw[id]).length<2)throw Error('行情不足')
 return raw
}
export function createModel(dataset){
let D={},months=[]
const lightColors=['#905300','#165db7','#007768','#7040a2','#b34135','#4a7415','#a02b63','#137083','#52627a']
const darkColors=['#f3c680','#76afff','#53d7bc','#be9bef','#fa9687','#acce88','#ef9abe','#94e4f6','#829abc']
const nsForBreak=(n,d)=>n==='亚洲其他'&&d==='2010-01'||n==='欧洲'&&['1996-01','2025-01'].includes(d)
const parts='电力 氧化铝 阳极 电解槽原料 三费 制造费用 人工成本 折旧费用 其他'.split(' ')
const days=[54,55,52,53], names=['长江 A00 铝','电解铝社会库存','氧化铝均价','预焙阳极均价']
const modes=[[],['理论盈亏金额','盈利产能'],['当月产量','日均产量','累计产量','产能','利用率'],['金额趋势','占比趋势'],['完全成本','平均盈亏','当月产量','日均产量','累计产量'],['月度产量','年度产量','年度产能','铝土矿储量']]
const keys=k=>Object.keys(D[k]).sort(),end=a=>a[a.length-1],latest=k=>end(keys(k)),v=(k,t)=>D[k][t],now=k=>v(k,latest(k)),year=t=>t.slice(0,4),mo=t=>t.slice(5,7)
const fmt=x=>Number.isFinite(x)?String(+x.toFixed(2)).replace(/\B(?=(\d{3})+(?!\d))/g,','):'—'
const ch=x=>({s:(x>0.00499?'+':'')+fmt(x),c:x>0.00499?'up':x<-.00499?'down':''})
const prior=t=>String(+year(t)-1)+t.slice(4),back=t=>mo(t)==='01'?String(+year(t)-1)+'-12':year(t)+'-'+('0'+(+mo(t)-1)).slice(-2)
const monthDays=t=>new Date(+year(t),+mo(t),0).getDate()
const combined=t=>mo(t)==='02'&&v(26,t)==null&&v(27,t)!=null&&v(26,year(t)+'-01')==null
function derive(k,dates,fn){D[k]={};dates.forEach(t=>{let n=fn(t);if(Number.isFinite(n))D[k][t]=n})}
// Only infer a national result when both regional price bases agree to the cent.
function nationalProfit(t){
 const national=v(4,t),xinjiang=v(5,t)+v(7,t),yunnan=v(6,t)+v(8,t)
 if(![national,xinjiang,yunnan].every(Number.isFinite))return
 if(Math.round(xinjiang*100)!==Math.round(yunnan*100))return
 return +(((xinjiang+yunnan)/2-national).toFixed(2))
}
function prepare(dataset){
 D=unpack(dataset)
 derive(60,keys(2),t=>v(2,t)/monthDays(t))
derive(61,Array.from(new Set(keys(26).concat(keys(27)))),t=>combined(t)?v(27,t):v(26,t))
derive(62,keys(61),t=>v(61,t)/(monthDays(t)+(combined(t)?31:0)))
derive(64,keys(4),nationalProfit)
parts.forEach((_,i)=>derive(70+i,keys(13+i),t=>v(13+i,t)*v(4,t)/100))
months=keys(4).reverse()
}
function spec(x){
 let {p,g,m,part,day}=x
 if(!p)return [[days[day]],[names[day]],day===1?'万吨':'元/吨']
 if(!g)return [[4,5,6],['全国','新疆','云南'],'元/吨']
 if(g===1)return m?[[9,10],['盈利产能','盈利占比'],'万吨 / %']:[[64,7,8],['全国','新疆','云南'],'元/吨']
 if(g===2&&m===3)return [[22,23],['运行','建成'],'万吨/年']
 if(g===2)return [[[2,60,3,22,24][m]],[modes[g][m]],['万吨','万吨/日','万吨','','%'][m]]
 if(g===3)return [[(m?13:70)+part],[parts[part]+(m?'占比':'成本估算')],m?'%':'元/吨']
 if(g===4)return [[[11,12,61,62,27][m]],[modes[g][m]],['元/吨','元/吨','万吨','万吨/日','万吨'][m]]
}
function compare(k,t,b,style){
 let n=v(k,t),a=v(k,b);if(!b)return ch(NaN)
 if([61,62].includes(k)&&combined(t)!==combined(b))return ch(NaN)
 let rate=[2,3,27,60,61,62].includes(k)||(k>=32&&k<=44)
 if(style!=null)rate=!!style
 let pct=k===10||k===24||k>=100||k>=13&&k<=21
 let z=ch(rate?(a>0?(n/a-1)*100:NaN):n-a)
 if(z.s!=='—')z.s+=rate?'%':pct?'点':''
 return z
}
function splitCost(t,colors){
 let sum=0,missing=false
 let rows=parts.map((name,i)=>{let a=v(13+i,t),b=v(70+i,t);if(a==null)missing=true;else sum+=a
 return {name,color:colors[i],a:fmt(a),b:fmt(b),r:a||0,mm:ch(b-v(70+i,back(t))),yy:ch(b-v(70+i,prior(t)))}})
 return {rows,sum,info:missing?'分项不全，仅展示已披露部分':Math.abs(sum-100)>.001?'原始占比合计 '+fmt(sum)+'%，未调整金额':''}
}

prepare(validateDataset(dataset))
const quotes = days.map((k,i)=>({raw:now(k),name:names[i],value:fmt(now(k)),unit:i===1?'万吨':'元/吨',date:latest(k),base:keys(k).slice(-2)[0],basis:Date.parse(latest(k))-Date.parse(keys(k).slice(-2)[0])===86400000?'较上一日':'较上期',change:ch(now(k)-v(k,keys(k).slice(-2)[0]))}))
const menu = {nav:['每日行情','行业月报','成本测算'],groups:['成本分析','盈利分析','产量产能','成本构成','氧化铝','全球供给'],modes,parts,months}
function view(x,supplyData){
const {p,g,m,day,idx,range,part,yi,same,limit,hist}=x
 const world=p===1&&g===5
 const panel=world?supplyPanel(x,D,fmt,ch,supplyData):null
 const diff=world?panel.changes:compare
 let [ks,ns,u]=world?[panel.ks,panel.ns,panel.unit]:spec(x),k=ks[0],dual=k===9,cum=k===3||k===27,oxide=k===61||k===62
 let all=world?panel.dates:Array.from(new Set([].concat(...ks.map(keys)))).sort(),t=end(all),prev=all[all.length-2]
 const ytd=!!(panel&&panel.ytd)
 let date=ytd?panel.dateLabel:d=>cum?(year(d)===year(t)&&mo(d)!=='12'||same?year(d)+'年1–'+Number(mo(d))+'月':year(d)):oxide&&combined(d)?year(d)+'年1–2月':d
 if(cum)all=all.filter(d=>same?mo(d)===mo(t):mo(d)==='12'||d===t)
 let byYear=cum||ytd||!!(world&&m),periods=byYear?['5年','10年','20年','全部']:p?['1年','3年','5年','全部']:['30天','1年','3年','全部']
 if(world&&!byYear)periods=['1年','3年','5年','10年','全部']
 const bounds=[all[0],all.at(-1)]
 let ds=all
 if(range<periods.length-1){
 let start=byYear?String(+year(t)-[4,9,19][range]):p?String(+year(t)-[1,3,5,10][range])+t.slice(4):new Date(Date.parse(t)-[29,364,1094][range]*864e5).toISOString().slice(0,10)
 ds=all.filter(d=>p&&!byYear?d>start:d>=start)}
 if(x.from&&x.to)ds=all.filter(t=>t>=x.from && t<=x.to)
 const colors=x.light?lightColors:darkColors
 let color=i=>dual?colors[1-i]:colors[i]
 const summary=ks.map((a,i)=>({name:ns[i],value:fmt(v(a,t))+(a===10&&v(a,t)!=null?'%':''),color:color(i),off:x.hidden.includes(i),mm:diff(a,t,p?back(t):prev,x.styleMode),yy:diff(a,t,prior(t),x.styleMode)}))
 const paired=world&&panel.view.paired
 const historyKeys=paired?ks.concat('supplyRate'):ks
 const historyNames=paired?ns.concat('产能利用率'):ns
 const filter=ks.length>1?['全部'].concat(historyNames):[]
 let rows=[]
 let previous={}
 if(!p)all.forEach((d,i)=>previous[d]=all[i-1])
 ds.slice(-limit).reverse().forEach(d=>{historyKeys.forEach((a,i)=>{
 if(hist&&i!==hist-1)return
 let b=p?back(d):previous[d]
 let val=fmt(v(a,d))
 rows.push({id:d+'_'+a,date:date(d),name:historyNames[i],color:color(i),value:val+((a===10||a==='supplyRate')&&val!=='—'?'%':''),mm:diff(a,d,b,x.styleMode),yy:diff(a,d,prior(d),x.styleMode)})
 })})
 
 let title=!p?names[day]:!g?'加权平均完全成本':dual?'理论盈利产能与占比':k===22?'全国产能':ns.length>1?modes[g][m]:ns[0]
 let note=k===64?'全国测算值＝两地共同隐含铝价－全国完全成本。新疆、云南各自的完全成本加理论盈亏，精确到分相同时才计算。':dual?'左轴为盈利产能（万吨），右轴为占运行产能比。两项均采用原值。':oxide?'1–2 月合计见明细，不绘作单月产量。日均按两个月实际天数计算。':cum?'本年累计同比按上年同期计算。':k===53?'中国市场含税现款均价 · 预焙阳极 C≥96%':k===24?'利用率采用原始值。':''
 if(world){
   title=(ns.length===1?ns[0]+' · ':'')+panel.view.title
   note=panel.view.note
 }
 if(dual||u==='%')note+=' “点”指百分点。'

 const bar=ytd||cum||dual||ks[0]===61
 const series=ks.map((a,i)=>({
   name:ns[i],color:color(i),right:dual&&i===1,unit:dual?(i?'%':'万吨'):panel?.view.paired?(i?'万吨/年':'万吨'):u,
   type:bar&&(ytd||!i)?'bar':'line',
   values:ds.map(d=>a===61&&combined(d)?null:v(a,d)??null),
   breaks:ds.flatMap((d,j)=>j&&d.length===7&&!byYear&&
        ((back(d)!==ds[j-1]&&!(oxide&&combined(d)))||(world&&!m&&nsForBreak(ns[i],d)))?[j]:[]),
   partial:ds.flatMap((d,j)=>(cum||ytd)&&mo(d)!=='12'?[j]:[])
 }))
 return {series,labels:ds.map(date),bounds,ds,all,ks,dates:all.map(date),splitTotal:fmt(v(4,months[idx])),
title,dual,cum,byYear,world,periods,filter,summary,rows,supply:world?panel.view:null,unit:u,historyUnit:paired?['万吨、万吨/年、%','万吨','万吨/年','%'][hist]:dual&&hist?hist===1?"万吨":"%":u,more:ds.length>limit,date:date(t),modes:modes[g],split:p&&g===3?splitCost(months[idx],colors):null,note,count:ds.length,histPct:paired&&(hist===0||hist===3)||u==='%'||dual&&hist!==1
 }
}
return {quotes,view,menu,stamp:dataset.date,trend:i=>keys(days[i]).slice(-30).map(d=>v(days[i],d))}
}
