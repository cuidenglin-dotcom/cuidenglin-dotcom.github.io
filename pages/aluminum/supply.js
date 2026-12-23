// Source values are thousand metric tonnes. Only the computed chart series
// are attached to the shared plot, never the entire source table to setData.
const areas='亚洲其他 海湾地区 中国 欧洲 北美洲 南美洲 非洲 大洋洲 未报告'.split(' ')
const prefixes=['','铝:产量:','铝:产能:','氧化铝和铝土矿:储量:']
const units=['万吨','万吨','万吨/年','亿吨']
const labels=['产量','产量','产能','储量']
const variants=[['当月产量','日均产量','累计产量'],['产量趋势','全球占比'],['产能趋势','全球占比','产能利用率','产量产能对比'],['储量趋势','全球占比']]
const display=n=>n==='阿拉伯联合酋长国'?'阿联酋':n==='其他国家'?'其他':n
const year=t=>t.slice(0,4)
const previous=t=>t.length===4?String(+t-1):t.slice(5)==='01'?(+year(t)-1)+'-12':year(t)+'-'+String(100+Number(t.slice(5))-1).slice(1)
const prior=t=>(+year(t)-1)+t.slice(4)
const pct=(a,b)=>Number.isFinite(a)&&b>0?a/b*100:NaN
const days=t=>new Date(+year(t),+t.slice(5),0).getDate()

export function panel(x,D,fmt,ch,dataset){
 const {month,annual}=dataset
 const {m,variant:j,area,yi}=x
 const source=m?annual:month, prefix=prefixes[m]
 const list=m?Object.keys(annual).filter(k=>k.startsWith(prefix)&&k!==prefix+'全球').map(k=>k.slice(prefix.length)):areas
 const options=['全球','海外',...list]
 const ytd=!m&&j===2
 const dates=source.dates.filter((t,i)=>m?source[prefix+'全球'][i]!=null:!ytd||t.endsWith('-12')||i===source.dates.length-1)
 const dateLabel=t=>!ytd?t:t.endsWith('-12')?year(t):year(t)+'年1–'+Number(t.slice(5))+'月'
 const index=new Map(source.dates.map((t,i)=>[t,i]))
 const selected=options[area], last=dates[dates.length-1], period=dates[dates.length-1-yi]||last
 const paired=m===2&&j===3
 const share=m>0&&j===1, ratio=m===2&&j===2
 const unit=paired?'万吨、万吨/年':share||ratio?'%':!m&&j===1?'万吨/日':units[m]
 function base(n,t,kind=m){
   const i=index.get(t)
   if(i==null)return NaN
   if(n==='海外')return base('全球',t,kind)-base('中国',t,kind)
   if(kind){
     const arr=annual[prefixes[kind]+n]
     return !arr||arr[i]==null?NaN:arr[i]/(kind===3?100000:10)
   }
   if(n==='欧洲'){
     if(t<'2025')return base('西欧和中欧',t)+(t<'1996'?0:base('俄罗斯和东欧',t))
     return areas.filter(a=>a!==n).reduce((s,a)=>s-base(a,t),base('全球',t))
   }
   const key=n==='亚洲其他'?'亚洲:当月值(除中国外)':n+':当月值'
   const val=month['原铝:产量:'+key][i]
   return val==null?NaN:val/10
 }
 function utilization(n,t){return pct(base(n,t,1),base(n,t,2))}
 function value(n,t){
   const a=base(n,t)
   if(share)return pct(a,base('全球',t))
   if(ratio)return utilization(n,t)
   if(!m&&j===1)return a/days(t)
   if(ytd){
     let sum=0
     for(let k=1;k<=+t.slice(5);k++)sum+=base(n,year(t)+'-'+String(100+k).slice(1))
     return sum
   }
   return a
 }
 function comparable(n,t,b){
   if(m)return true
   const cut=n==='亚洲其他'?'2010':n==='欧洲'?(t>='2025'?'2025':'1996'):null
   return !cut||t<cut||b>=cut
 }
 function diff(n,t,b,fn=value){
   const rate=x.styleMode===1
   if(!comparable(n,t,b)||ytd&&fn===value&&t.slice(5)!==b.slice(5))return ch(NaN)
   const a=fn(n,t),v=fn(n,b), d=ch(rate?(v>0?(a/v-1)*100:NaN):a-v)
   if(d.s!=='—')d.s+=rate?'%':(fn===utilization||fn===fraction||fn===value&&unit==='%')?'点':''
   return d
 }
 function card(n,label,fn,suffix){
   const a=fn(n,last)
   return {label,value:fmt(a),suffix,mm:diff(n,last,previous(last),fn),yy:diff(n,last,prior(last),fn)}
 }
 const daily=(n,t)=>base(n,t)/days(t)
 const fraction=(n,t)=>pct(base(n,t),base('全球',t))
 const cards=[card('全球','全球'+labels[m],base,units[m]),card('中国','中国'+labels[m],base,units[m]),card('海外','海外'+labels[m],base,units[m])]
 if(m)cards.push(card('中国','中国占比',fraction,'%'))
 else cards.splice(1,0,card('全球','全球日均',daily,'万吨/日'))
 const ranking=list.map((n,i)=>{
   const a=value(n,period),w=fraction(n,period)
   return {name:display(n),i:i+2,val:fmt(a),raw:fmt(base(n,period)),num:Number.isFinite(a)?a:-1,w:w>0?w:0,pct:fmt(w),mm:diff(n,period,previous(period)),yy:diff(n,period,prior(period))}
 })
 if(m)ranking.sort((a,b)=>Number(a.name==='其他')-Number(b.name==='其他')||b.num-a.num)
 const china=m===1?[1,2,3].map(k=>{
   const w=pct(base('中国',period,k),base('全球',period,k))
   return {name:labels[k],w:w>0?w:0,pct:fmt(w)}
 }):[]
 const group=paired?['产量','产能']:selected==='全球'&&!share?['全球','中国','海外']:[selected]
 const ks=group.map((n,i)=>{
   const key='supply'+i
   D[key]={}
   for(const t of dates){const a=paired?base(selected,t,i+1):value(n,t);if(Number.isFinite(a))D[key][t]=a}
   return key
 })
 if(paired){
   D.supplyRate={}
   for(const t of dates){
     const rate=utilization(selected,t)
     if(Number.isFinite(rate))D.supplyRate[t]=rate
   }
 }
 function changes(key,t,b){
   if(!paired)return diff(group[ks.indexOf(key)],t,b)
   if(key==='supplyRate')return diff(selected,t,b,utilization)
   return diff(selected,t,b,(n,d)=>base(n,d,ks.indexOf(key)+1))
 }
 const empty=!dates.some(t=>ks.some(k=>D[k][t]!=null))
 const note=m&&empty?'该国在所选时段暂无数据，可切换至全部年份。':paired?'产量以万吨计，产能以万吨/年计。':m?ratio?'产能利用率＝年度原铝产量÷同年原铝产能×100%。受估算和取整影响，结果可能超过100%。':'海外为全球减中国。各国占比以官方全球总量为分母。':
 ytd?'往年为全年产量，本年累计同比按上年同期计算。2025年起欧洲按差额推算。':'日均按自然日计算。2025年起欧洲（含俄罗斯）按差额推算，跨口径不比较。'
 return {ks,dates,dateLabel,ytd,changes,ns:group.map(display),unit,view:{rawUnit:units[m],cards,ranking,china,period:dateLabel(period),options:options.map(n=>n==='海外'?'海外（除中国以外地区）':n==='未报告'?'未报告地区':display(n)),variants:variants[m],periods:dates.slice().reverse().map(dateLabel),title:paired?display(selected)+' · '+variants[m][j]:variants[m][j],note,last,share,ratio,paired}}
}

// Expected historical coverage at launch. These are required periods only, never raw data.
const coverage = {
 "month": {
  "原铝:产量:全球:当月值": [
   ["1973-01","2026-10"]
  ],
  "原铝:产量:非洲:当月值": [
   ["1973-01","2026-10"]
  ],
  "原铝:产量:北美洲:当月值": [
   ["1973-01","2026-10"]
  ],
  "原铝:产量:南美洲:当月值": [
   ["1973-01","2026-10"]
  ],
  "原铝:产量:亚洲:当月值(除中国外)": [
   ["1973-01","2026-10"]
  ],
  "原铝:产量:西欧和中欧:当月值": [
   ["1973-01","2024-12"]
  ],
  "原铝:产量:俄罗斯和东欧:当月值": [
   ["1996-01","2024-12"]
  ],
  "原铝:产量:大洋洲:当月值": [
   ["1973-01","2026-10"]
  ],
  "原铝:产量:海湾地区:当月值": [
   ["2010-01","2026-10"]
  ],
  "原铝:产量:中国:当月值": [
   ["1999-01","2026-10"]
  ],
  "原铝:产量:未报告:当月值": [
   ["1973-01","2026-10"]
  ]
 },
 "annual": {
  "铝:产量:全球": [
   ["1994","2025"]
  ],
  "铝:产量:美国": [
   ["1994","2025"]
  ],
  "铝:产量:澳大利亚": [
   ["1994","2025"]
  ],
  "铝:产量:巴林": [
   ["2005","2025"]
  ],
  "铝:产量:巴西": [
   ["1994","2018"],
   ["2022","2025"]
  ],
  "铝:产量:加拿大": [
   ["1994","2025"]
  ],
  "铝:产量:中国": [
   ["1996","2025"]
  ],
  "铝:产量:冰岛": [
   ["2006","2025"]
  ],
  "铝:产量:印度": [
   ["2005","2025"]
  ],
  "铝:产量:挪威": [
   ["1994","2025"]
  ],
  "铝:产量:俄罗斯": [
   ["1994","2025"]
  ],
  "铝:产量:阿拉伯联合酋长国": [
   ["2005","2025"]
  ],
  "铝:产量:其他国家": [
   ["1994","2025"]
  ],
  "铝:产能:全球": [
   ["1994","2025"]
  ],
  "铝:产能:美国": [
   ["1994","2025"]
  ],
  "铝:产能:澳大利亚": [
   ["1994","2025"]
  ],
  "铝:产能:巴林": [
   ["2005","2025"]
  ],
  "铝:产能:巴西": [
   ["1994","2018"],
   ["2022","2025"]
  ],
  "铝:产能:加拿大": [
   ["1994","2025"]
  ],
  "铝:产能:中国": [
   ["1996","2025"]
  ],
  "铝:产能:冰岛": [
   ["2006","2025"]
  ],
  "铝:产能:印度": [
   ["2005","2025"]
  ],
  "铝:产能:挪威": [
   ["1994","2025"]
  ],
  "铝:产能:俄罗斯": [
   ["1994","2025"]
  ],
  "铝:产能:阿拉伯联合酋长国": [
   ["2005","2025"]
  ],
  "铝:产能:其他国家": [
   ["1994","2025"]
  ],
  "氧化铝和铝土矿:储量:全球": [
   ["1995","2025"]
  ],
  "氧化铝和铝土矿:储量:美国": [
   ["1995","2025"]
  ],
  "氧化铝和铝土矿:储量:澳大利亚": [
   ["1995","2025"]
  ],
  "氧化铝和铝土矿:储量:巴西": [
   ["1995","2025"]
  ],
  "氧化铝和铝土矿:储量:中国": [
   ["1996","2025"]
  ],
  "氧化铝和铝土矿:储量:几内亚": [
   ["1995","2025"]
  ],
  "氧化铝和铝土矿:储量:印度": [
   ["1995","2025"]
  ],
  "氧化铝和铝土矿:储量:印度尼西亚": [
   ["2012","2025"]
  ],
  "氧化铝和铝土矿:储量:牙买加": [
   ["1995","2025"]
  ],
  "氧化铝和铝土矿:储量:哈萨克斯坦": [
   ["2005","2017"],
   ["2020","2025"]
  ],
  "氧化铝和铝土矿:储量:马来西亚": [
   ["2015","2020"]
  ],
  "氧化铝和铝土矿:储量:俄罗斯": [
   ["1996","2025"]
  ],
  "氧化铝和铝土矿:储量:沙特阿拉伯": [
   ["2016","2017"],
   ["2019","2025"]
  ],
  "氧化铝和铝土矿:储量:越南": [
   ["2008","2025"]
  ],
  "氧化铝和铝土矿:储量:其他": [
   ["1995","2025"]
  ]
 }
}
export function validateSupply(data,previous={}){
 const result={}
 for(const type of ['month','annual']){
   const group=data&&data[type],old=previous[type]||{dates:[]},monthly=type==='month'
   const dates=group&&group.dates
   if(!Array.isArray(dates)||!dates.length||dates.length<old.dates.length)throw Error('全球供给历史缺失')
   dates.forEach((d,i)=>{
     const pattern=monthly?/^\d{4}-(0[1-9]|1[0-2])$/:/^\d{4}$/
     if(typeof d!=='string'||!pattern.test(d)||i<old.dates.length&&old.dates[i]!==d)throw Error('全球供给日期无效')
     if(i){
       const serial=t=>monthly?Number(t.slice(0,4))*12+Number(t.slice(5)):Number(t)
       if(serial(d)!==serial(dates[i-1])+1)throw Error('全球供给日期不连续')
     }
   })
   const out={dates}
   for(const [name,ranges] of Object.entries(coverage[type])){
     if(ranges.some(([lo,hi])=>dates[0]>lo||dates.at(-1)<hi))throw Error('全球供给历史缺失')
     const vals=group[name]
     if(!Array.isArray(vals)||vals.length!==dates.length)throw Error('全球供给指标不完整')
     vals.forEach((v,i)=>{
       if(v===null&&old[name]?.[i]==null&&!ranges.some(([lo,hi])=>dates[i]>=lo&&dates[i]<=hi))return
       if(!Number.isFinite(v)||v<0)throw Error('全球供给数据无效')
     })
     out[name]=vals
   }
   result[type]=out
 }
 const m=result.month
 m.dates.forEach((d,i)=>{
   const total=m['原铝:产量:全球:当月值'][i]
   let sum=0
   for(const name of Object.keys(m)){
     if(name==='dates'||name==='原铝:产量:全球:当月值')continue
     const v=m[name][i]
     if(d>='2025'&&/西欧和中欧|俄罗斯和东欧/.test(name))continue
     if(d>='2025'&&v==null)throw Error('月度分项缺失')
     sum+=v||0
   }
   if(!(total>0)||(d<'2025'?total!==sum:total<=sum))throw Error('月度分项不平衡')
 })
 for(const name of Object.keys(result.annual)){
   if(name.endsWith(':全球')&&!(result.annual[name].slice(-1)[0]>0))throw Error('年度总量无效')
 }
 return result
}
