const paths={
 watch:'M4 4h16v16H4zM4 9h16M8 2v4m8-4v4M7 17l3-4 3 2 4-4',
 daily:'M2 12h5l3-8 4 16 3-8h5',
 reports:'M4 20V9m8 11V4m8 16v-7',
 calc:'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM8 7h8M8 12h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2m3.8 0h.2',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
 moon:'M20.8 14.5A9 9 0 0 1 9.5 3.2a9 9 0 1 0 11.3 11.3Z',
 link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 shrink:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
 date:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-3v6m8-6v6M3 11h18',
 close:'M6 6l12 12M18 6 6 18',
 refresh:'M20 11a8 8 0 1 0-2 6M20 5v6h-6'
}
export const icon=(id,w=18)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`
export const tool=(id,label,key=id)=>`<button type="button" class="icon-btn ${key==='full'?'toggle-full':key}" data-action="${key}" title="${label}" aria-label="${label}">${icon(id,id==='sun'||id==='moon'?21:18)}</button>`
export const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const segments=(key,labels,index,extra='')=>`<div class="segments ${extra}">${labels.map((l,i)=>button(key,l,i,index)).join('')}</div>`
const button=(k,label,i,x)=>`<button data-k="${k}" data-i="${i}" aria-pressed="${i===x}" class="${i===x?'active':''}">${label}</button>`
export const picker=(key,labels,index,label)=>`<label class="flex muted">${label}<select data-k="${key}" aria-label="${label}">${labels.map((l,i)=>`<option value="${i}" ${i===index?'selected':''}>${l}</option>`).join('')}</select></label>`
const delta=o=>`<b class="${o.c}">${o.s}</b>`
const marker=c=>`<span class="dot" style="color:${c}"></span>`
const share=`<button class="tool" data-action="link" aria-label="复制当前页面链接">${icon('link',16)}<span>复制链接</span></button>`
export function header(menu,s) {
 const modes=menu.modes[s.g]
 return `<header class="pin">
 <div class="mast"><div class="wrap top">
 <a class="brand" href="../../" title="返回网站首页"><svg viewBox="0 0 40 40" aria-hidden="true"><path fill="var(--gold)" d="M1 33 16 5h8L9 33zM15 33 26 13l12 20h-9l-3-6-3 6z"/></svg><h1>铝业资料集</h1></a>
 <nav class="nav" aria-label="主要栏目">${[0,1,3,2].map(i=>button('p',icon(['daily','reports','calc','watch'][i],19)+(i===3?'未来供给跟踪':menu.nav[i]),i,s.p)).join('')}</nav>
 <div class="actions">${share}<span class="vline"></span>${tool(s.light?'moon':'sun',s.light?'切换深色':'切换浅色','theme')}</div>
 </div></div>
 ${s.p===1?`<div class="wrap"><nav aria-label="行业月报分类" class="groups">${menu.groups.map((n,i)=>button('g',n,i,s.g)).join('')}</nav><div class="mode-strip">${modes.length?segments('m',modes,s.m):''}</div></div>`:''}
 </header>`
}
export function footer(feed,projectDate){
 return `<footer class="foot wrap"><div class="footer-mark">${feed.preview?'本地预览':projectDate?'项目资料':'数据版本'} · ${projectDate||feed.model.stamp}
 ${feed.preview?'':`<button class="tool" data-action="refresh">${icon('refresh',14)}${projectDate?'刷新月度数据':'刷新'}</button>`}</div>
 <div class="flex"><span class="footer-copy">${share}</span><a href="../../">返回网站首页</a></div></footer>`
}
function spark(arr,i,change){
 const lo=Math.min(...arr),sz=Math.max(...arr)-lo
 const d=arr.map((v,j)=>(j?'L':'M')+(j*108/(arr.length-1)).toFixed(1)+' '+(sz?31-28*(v-lo)/sz:17).toFixed(1)).join(' ')
 const c=change.c||'blue'
 return `<svg aria-hidden="true" class="spark" viewBox="0 0 108 36" preserveAspectRatio="none" style="color:var(--${c})"><defs><linearGradient id="s${i}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs><path fill="url(#s${i})" d="${d}V36H0Z"/><path d="${d}" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/></svg>`
}
export function quotes(model,s){
 return `<section aria-label="行情概览" class="quotes">${model.quotes.map((q,i)=>`<button class="quote ${s.day===i?'sel':''}" data-k="day" data-i="${i}" aria-pressed="${s.day===i}">
 <div class="quote-head">${q.name}<small>${q.unit}</small></div>
 <div class="quote-main"><span class="num">${q.value}</span>${spark(model.trend(i),i,q.change)}</div>
 <div class="row-between"><span class="change" title="比较基期 ${q.base}">${q.basis} ${delta(q.change)}</span><small>${q.date}</small></div>
 </button>`).join('')}</section>`
}
export function chartTitle(s,v){
 if(!s.p)return v.title+'走势'
 if(v.world&&s.m&&!v.supply.paired)return ['','年度产量','年度产能','铝土矿储量'][s.m]+' · '+v.title
 if(s.g===4)return '氧化铝 · '+v.title
 if(s.g===2)return '电解铝 · '+v.title
 return v.title
}
export function sourceName(s){
 return !s.p&&!s.day?'长江有色金属网':s.p&&s.g===5?(s.m?'美国地质调查局 USGS · iFinD':'国际铝业协会 IAI · iFinD'):'同花顺 iFinD'
}
export function chartView(s,v,current){
 const dt=v.ds.length?v.labels[0]+' 至 '+v.labels.at(-1):'所选范围暂无数据'
 const summary=v.summary.map((o,i)=>{
   const text=`<span style="color:${o.color}">${marker(o.color)}${o.name}</span><b>${o.value}</b>
   <div class="delta">${v.byYear?'':'<span class="muted">环比 '+delta(o.mm)+'</span>'}<span class="muted">同比 ${delta(o.yy)}</span></div>`
   return v.summary.length>1?`<button class="metric ${o.off?'off':''}" title="显示或隐藏${o.name}" aria-pressed="${!o.off}" data-k="legend" data-i="${i}">${text}</button>`:`<div class="metric">${text}</div>`
 }).join('')
 return `<section class="panel plot ${s.full?'full':''}" aria-label="趋势图">
 <div class="plot-head"><div class="heading"><h2>${chartTitle(s,v)}</h2><small>${s.p?v.date+' · '+v.unit:current.basis+' '+delta(current.change)}</small></div>
 <div class="actions">${s.p?segments('styleMode',['数值','比例'],s.styleMode,'plot-switch'):''}${tool('download','保存高清图表') }${tool(s.full?'shrink':'expand',s.full?'退出全屏':'全屏查看','full')}</div></div>
 ${s.p?`<div class="summary" aria-label="最新数据">${summary}</div>`:''}
 <div class="periods">${segments('range',v.periods,s.from?-1:s.range)}
 <button class="picker-btn ${s.from?'active':''}" data-action="date" aria-label="自定义时间区间" title="自定义时间区间">${icon('date',16)}<span>${s.from?dt:'自定义区间'}</span></button></div>
 <div class="canvas-wrap"></div>
 <div class="chart-info"><span>${dt}</span><span>来源 · ${sourceName(s)}</span></div>
 ${v.note?`<div class="infobar">${v.note}</div>`:''}
 </section>`
}
export function history(s,v) {
 const note=s.styleMode?'基期为零、负数或缺少可比数据时显示 —':v.histPct?'占比增减用百分点表示，缺少可比数据时显示 —':!s.p?'较上期按上次有效记录计算，同比按上年同日计算。':'变化量与原值同单位，缺少可比数据时显示 —'
 const rows=v.rows.map(o=>`<tr><td>${o.date}${v.filter.length&&!s.hist?`<span class="line" style="color:${o.color}">${o.name}</span>`:''}</td><td><b>${o.value}</b></td>${v.byYear?'':`<td class="${o.mm.c}">${o.mm.s}</td>`}<td class="${o.yy.c}">${o.yy.s}</td></tr>`).join('')
 return `<section class="panel history" aria-label="历史明细"><div class="row-between"><div class="heading"><h2>历史明细</h2><small>${v.count} 期</small></div>${segments('styleMode',['数值','比例'],s.styleMode)}</div>
 ${v.filter.length?`<div>${segments('hist',v.filter,s.hist,'hist-tabs')}</div>`:''}
 <div class="scroll" tabindex="0" aria-label="历史数据"><table><thead><tr><th>日期</th><th>${v.historyUnit.length>6?'数值':v.historyUnit}</th>${v.byYear?'':`<th>${s.p?'环比':'较上期'}</th>`}<th>同比</th></tr></thead>
 <tbody>${rows||'<tr><td colspan="4">所选范围暂无数据</td></tr>'}</tbody></table>
 ${v.more?'<button class="more" data-k="more">查看更多 ↓</button>':''}</div>
 <p class="infobar">${note}</p></section>`
}
export function monthly(s,v,menu){
 const parts=v.split
 if(parts) {
   let offset=0
   const colors=parts.rows.map(o=>{
     const start=offset
     offset+=o.r/parts.sum*100
     return `${o.color} ${start}% ${offset}%`
   })
   return `<div class="split-area"><div class="panel">
   <div class="row-between"><h2>全国吨铝成本</h2>${picker('idx',menu.months,s.idx,'月份')}</div>
   <div class="donut" style="background:${parts.sum?'conic-gradient('+colors.join(',')+')':'var(--line)'}"><div><strong>${v.splitTotal}</strong><small>元/吨</small></div></div>
   <p class="infobar">分项估算金额＝同月全国完全成本 × 分项占比。${parts.info}</p>
   </div><div class="panel report-table"><table><thead><tr><th>分项</th><th>占比 %</th><th>估算元/吨</th><th>环比</th><th>同比</th></tr></thead>
   <tbody>${parts.rows.map((o,i)=>`<tr class="${s.part===i?'selected':''}"><td><button data-k="part" data-i="${i}">${marker(o.color)}${o.name}</button></td><td>${o.a}</td><td>${o.b}</td><td class="${o.mm.c}">${o.mm.s}</td><td class="${o.yy.c}">${o.yy.s}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="subfilter">${picker('part',menu.parts,s.part,'成本项目')}</div>`
 }
 if(v.cum)return `<div class="subfilter">${segments('same',['年度累计','历年同期'],s.same)}</div>`
 if(!v.world)return ''
 const f=v.supply
 return `<div class="source row-between"><span>${f.last} · ${sourceName(s)}</span><button data-action="basis" class="link">统计说明</button></div>
 <section class="quotes" aria-label="全球供给概览">${f.cards.map(o=>`<div class="quote">
 <div class="quote-head">${o.label}<small>${o.suffix}</small></div>
 <div class="quote-main"><span class="num">${o.value}</span></div>
 <div class="row-between">${s.m?'':`<span class="change">环比 ${delta(o.mm)}</span>`}<span class="change">同比 ${delta(o.yy)}</span></div></div>`).join('')}</section>
 <div class="subfilter">${segments('variant',f.variants,s.variant)}${picker('area',f.options,s.area,s.m?'国家或地区':'查看区域走势')}</div>`
}
const track=w=>`<span class="track"><span style="width:${Math.min(w,100)}%"></span></span>`
export function rank(s,v){
 const f=v.supply
 if(!f||f.paired)return ''
 return `<div class="ranks"><section class="panel report-table">
 <div class="row-between"><div class="heading"><h2>分${s.m?'国别':'地区'} · ${f.title}</h2><small>${v.unit}</small></div>${picker('yi',f.periods,s.yi,'统计期')}</div>
 <table><thead><tr><th>${s.m?'国家或地区':'地区'}</th><th>数值</th>${s.m||!v.byYear?`<th>${s.m?(f.share?f.rawUnit:'占比 %'):'环比'}</th>`:''}<th>同比</th></tr></thead>
 <tbody>${f.ranking.map(o=>`<tr class="${o.i===s.area?'selected':''}"><td><button data-k="nation" data-i="${o.i}">${o.name}</button></td>
 <td>${s.m?track(o.w):''}${o.val}</td>${!v.byYear?`<td class="${o.mm.c}">${o.mm.s}</td>`:s.m?`<td>${f.share?o.raw:o.pct}</td>`:''}<td class="${o.yy.c}">${o.yy.s}</td></tr>`).join('')}</tbody></table>
 <p class="infobar">点击名称查看走势。${s.m?'其他为原表汇总项，不参与排名。部分国家缺项，合计可能与全球值不同。':'2025 年起欧洲按差额推算。'}</p></section>
 ${s.m===1?`<section class="panel"><h2>${f.period} 年中国全球占比</h2><div class="tracks">${f.china.map(o=>`<div class="row-between">${o.name}${track(o.w)}${o.pct}${o.pct==='—'?'':'%'}</div>`).join('')}</div></section>`:''}</div>`
}
