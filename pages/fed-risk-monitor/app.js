'use strict';
const $=id=>document.getElementById(id), colors=['#cc4437','#153d80','#078477','#9053a1'],labels=['鹰鸽指数','标普500','EEM','沪深300'];
const offline=!!$('snapshot'), root=offline?'':'https://aluminum-monitor-1400585644.cos.ap-shanghai.myqcloud.com/data/fed-risk-monitor/',ns='http://www.w3.org/2000/svg';
const active=[true,true,true,true], fmt=(n,i=1,d=2)=>Number.isFinite(n)?(n>0?'+':'')+n.toFixed(d)+(i?'%':''):'—';
let data,range=0,lead=3,geom,selected=-1,busy=false;
function shift(t,n){let [y,m]=t.split('-').map(Number),v=y*12+m-1+n;return Math.floor(v/12)+'-'+String(v%12+1).padStart(2,'0')}
function dot(i){return '<i class="dot" style="--c:'+colors[i]+'"></i>'}
function table(head,rows){return '<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function text(x,y,t,c='#607187',anchor='middle',size=12){return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+c+'">'+t+'</text>'}
function line(x,y,u,v,c='#e4eaf1',dash=''){return '<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-dasharray="'+dash+'"/>'}
function path(pts,i,dash='',width=1.9){
 let d='',move=true;for(let [x,y] of pts){if(!Number.isFinite(y)){move=true;continue}d+=(move?'M':'L')+x.toFixed(2)+' '+y.toFixed(2);move=false}
 return '<path d="'+d+'" fill="none" stroke="'+colors[i]+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>'}
function spark(i){let a=data.rows.slice(-24).map(r=>r[i+1]),lo=Math.min(...a),span=Math.max(...a)-lo||1
 let pts=a.map((v,j)=>[1+j*4,35-31*(v-lo)/span]);return '<svg viewBox="0 0 94 40"><polygon points="1,39 '+pts.join(' ')+' 93,39" fill="'+colors[i]+'" opacity=".08"/>'+path(pts,i,'',1.6)+'</svg>'}
function cards(){
 const r=data.rows.at(-1),b=data.rows.at(-4)
 $('cards').innerHTML=labels.map((n,i)=>'<div style="--c:'+colors[i]+'">'+dot(i)+n+(i?' · 同比':' · 月末')+'<strong>'+fmt(r[i+1],i)+'</strong>'+spark(i)+'<small>'+(i?(i==2?'美元 · ETF 价格':i==1?'美元 · 价格指数':'人民币 · 价格指数'):'月变 '+fmt(r[1]-data.rows.at(-2)[1],0)+'　3月 '+fmt(r[1]-b[1],0))+'</small></div>').join('')
 $('history').innerHTML=table(['月份',...labels],data.rows.slice().reverse().map(r=>[r[0],...r.slice(1).map((x,i)=>fmt(x,i))]))
 $('stamp').textContent='快照生成 '+data.built+'（北京）　｜　衰退标记截至 '+data.usThrough+'　｜　迷你图为近24个月原向走势'
 events(0)
}
function events(i){
 const t=['转鹰','转鸽'][i];[...$('turn').children].forEach((e,j)=>e.classList.toggle('on',i==j))
 $('events').innerHTML=table(['信号月','入场月','标普500','EEM','沪深300','沪深最大回撤'],data.events.filter(r=>r[0]==t).map(r=>[r[1],r[2],...r.slice(3).map(v=>fmt(v))]))
}
function slice(){return range===2017?data.rows.filter(r=>r[0]>='2017-01'):data.rows.slice(-range)}
function draw(){
 selected=-1;$('tip').hidden=true
 const a=slice(),n=a.length,total=n+lead,svg=$('mainplot'),w=svg.clientWidth,h=svg.clientHeight,m=w<700
 if(!w)return
 const left=m?25:38,right=w-(m?43:117),top=27,bot=h-48,x=j=>left+j*(right-left)/(total-1)
 const vals=a.flatMap(r=>r.slice(2).filter((_,i)=>active[i+1])),mx=Math.max(10,...vals),mn=Math.min(-10,...vals)
 const step=[5,10,15,20,25,30,40,50,75,100,150,200].find(v=>(mx-mn)/v<=7)||250
 const high=Math.ceil(mx/step)*step,low=Math.floor(mn/step)*step,hs=Math.max(2,Math.ceil(Math.max(...a.map(r=>Math.abs(r[1])))/2)*2)
 const y=(v,i)=>top+(bot-top)*(i?(high-v)/(high-low):(v+hs)/(hs*2))
 const at=(i,j)=>a[j-(i?0:lead)]?.[i+1]
 geom={a,n,total,x,y,at,left,right,top,bot,w};let s=''
 for(let j=0;j<n;j++)if(data.recessions.includes(a[j][0]))s+='<rect x="'+x(j-.5)+'" y="'+top+'" width="'+(x(1)-left+.2)+'" height="'+(bot-top)+'" fill="#e7ecf2"/>'
 if(lead&&active[0])s+='<rect x="'+x(n-1)+'" width="'+(right-x(n-1))+'" y="'+top+'" height="'+(bot-top)+'" fill="#fff1df"/>'
 s+=text(1,14,'鹰鸽 ↓',colors[0],'start',11)+text(w-2,14,'价格同比',colors[1],'end',11)
 for(let v=low;v<=high;v+=step)s+=line(left,y(v,1),right,y(v,1),v?'#dfe6ed':'#96a9bc',v?'3 3':'')+text(right+5,y(v,1)+4,v+'%','#5b6e86','start',11)
 for(let v=-hs;v<=hs;v+=hs/2)s+=text(left-5,y(v,0)+4,(v>0?'+':'')+v,colors[0],'end',11)
 let ticks=Math.max(2,Math.floor((right-left)/85))
 const interval=[3,6,12,24,36,60,120].find(u=>(total-1)/u<=ticks+1)||120
 let ids=[0]
 for(let z=total-1-interval;z>=interval*.65;z-=interval)ids.push(z)
 ids.push(total-1)
 for(let j of ids){
 let dt=shift(a[0][0],j),f=v=>v.slice(2).replace('-','/')
 s+=line(x(j),top,x(j),bot,'#e9eef4','3 4')+text(x(j),bot+19,f(dt),'#415773','middle',11)+text(x(j),bot+36,j<lead?'—':f(shift(dt,-lead)),colors[0],'middle',11)}
 const ends=[]
 for(let i of [1,2,3,0])if(active[i]){
 let points=a.map((r,j)=>[x(j+(i?0:lead)),y(r[i+1],i)])
 s+=path(points.slice(0,i?n:n-lead),i,'',i?(m?1.3:1.8):2.2)
 if(!i&&lead)s+=path(points.slice(n-lead-1),i,'5 3',2.2)
 let [u,v]=points.at(-1);s+='<circle cx="'+u+'" cy="'+v+'" r="3.4" fill="'+colors[i]+'"/>';ends.push({i,u,v,target:v})}
 if(!m){ends.sort((a,b)=>a.v-b.v);ends.forEach((r,j)=>r.target=Math.max(r.v,(ends[j-1]?.target??top-18)+18));for(let j=ends.length-1;j>=0;j--){let r=ends[j];r.target=Math.min(r.target,(ends[j+1]?.target??bot+18)-18);s+=line(r.u,r.v,right+54,r.target,colors[r.i],'2 3')+text(w-1,r.target+4,fmt(a.at(-1)[r.i+1],r.i),colors[r.i],'end',13)}}
 svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.innerHTML=s+'<g id="cross"></g>'
 $('under').innerHTML=labels.map((l,i)=>active[i]?'<span style="color:'+colors[i]+'">'+l+' '+fmt(a.at(-1)[i+1],i)+'</span>':'').join('')
 $('caption').innerHTML='上排行情月　<span style="color:#bb4236">下排鹰鸽月</span>　·　'+(lead?'红线右移 '+lead+' 个月，虚线仅表示时间平移，无未来行情。':'同期对照，无时间平移。')+'　灰底为美国经济衰退期。'
 stats()
}
function point(j){
 const {a,n,total,x,y,at,top,bot,w}=geom;j=Math.max(0,Math.min(total-1,j));selected=j
 let date=shift(a[0][0],j),s=line(x(j),top,x(j),bot,'#50667a','3 3')
 let body='行情月　'+date+(j>=n?' · 尚无行情':'')+'<br>鹰鸽月　'+shift(date,-lead)
 labels.forEach((l,i)=>{if(!active[i])return;let v=at(i,j)
 if(Number.isFinite(v))s+='<circle cx="'+x(j)+'" cy="'+y(v,i)+'" r="4" fill="'+colors[i]+'" stroke="white"/>'
 body+='<div>'+dot(i)+l+'<b>'+fmt(v,i)+'</b></div>'})
 $('cross').innerHTML=s;let t=$('tip');t.innerHTML=body;t.hidden=false;t.style.top='26px';t.style.left=Math.max(0,Math.min(w-t.offsetWidth,x(j)>w/2?x(j)-t.offsetWidth-10:x(j)+10))+'px'
}
function corr(a,i,k){
 let u=0,v=0,p=0,q=0,t=0,n=0
 for(let j=0;j<a.length;j++){let x=a[j][1],y=a[j+k]?.[i+1];if(!Number.isFinite(y)||!Number.isFinite(x))continue
 n++;u+=x;v+=y;p+=x*x;q+=y*y;t+=x*y}
 let d=Math.sqrt((p*n-u*u)*(q*n-v*v))
 return n>=3&&d>1e-8?(t*n-u*v)/d:null
}
function mini(id,sets,dates){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,n=dates.length,left=32,r=w-24,bot=h-27,X=j=>left+(r-left)*j/(n-1),Y=v=>v==null?NaN:12+(1-v)*(bot-12)/2
 let s=''
 if(id==='lag')s+='<rect x="'+(X(12+lead)-6)+'" y="10" width="12" height="'+(bot-10)+'" fill="#ffebd1"/>'
 for(let v of [-1,-.5,0,.5,1])s+=text(26,Y(v)+4,v,'#63768e','end',11)+line(left,Y(v),r,Y(v),v?'#e5ebf0':'#9baab9')
 for(let t=0;t<=4;t++){let j=Math.round(t*(n-1)/4);s+=text(X(j),bot+18,dates[j],'#607187','middle',11)}
 let count=0
 sets.forEach((z,i)=>{if(!active[i+1])return
 if(z.some(Number.isFinite))count++
 s+=path(z.map((v,j)=>[X(j),Y(v)]),i+1)
 if(id==='roll'&&n<=120)z.forEach((v,j)=>{if(v!=null)s+='<circle cx="'+X(j)+'" cy="'+Y(v)+'" r="2" fill="'+colors[i+1]+'"><title>'+labels[i+1]+' '+dates[j]+' '+fmt(v,0,3)+'</title></circle>'})
 if(id==='lag')z.forEach((v,j)=>{if(v!=null)s+='<circle cx="'+X(j)+'" cy="'+Y(v)+'" r="'+(j===lead+12?4:2)+'" fill="'+colors[i+1]+'"><title>'+labels[i+1]+' '+dates[j]+'月 '+fmt(v,0,3)+'</title></circle>'})})
 if(!count)s+=text(w/2,bot/2-5,'连续样本不足或未选资产')
 el.innerHTML=s
}
function stats(){
 const v=$('sample').value,a=v==='range'?slice():data.rows.filter(r=>v==='pre'?r[0]<'2022-12':r[0]>=(v==='post'?'2022-12':'2022-01'))
 const ks=Array.from({length:25},(_,i)=>i-12),rs=[1,2,3].map(i=>ks.map(k=>corr(a,i,k)))
 const f=v=>fmt(v,0,3),all=a.length===data.rows.length,ref=all?data.rows.filter(r=>r[0]>='2017-01'):data.rows
 $('stat').innerHTML=table(['信号与行情区间','配对数',...labels.slice(1).map((l,i)=>dot(i+1)+l)],[[a[0][0]+' 至 '+a.at(-1)[0],a.length-lead,...rs.map(r=>f(r[12+lead]))],[all?'2017年以来对照':'全历史对照',ref.length-lead,...[1,2,3].map(i=>f(corr(ref,i,lead)))]])
 $('insight').textContent='领先 '+lead+' 个月 · 统计使用未反转的鹰鸽指数。同比包含过去的涨跌，相关性不能直接解释为未来收益。'
 mini('lag',rs,ks)
 const b=+$('win').value
 mini('roll',[1,2,3].map(i=>a.map((_,j)=>j+1<b+lead?null:corr(a.slice(j+1-b-lead,j+1),i,lead))),a.map(r=>r[0].slice(2).replace('-','/')))
}
function validate(d){
 if(d.version!==1||!Array.isArray(d.rows)||d.rows.length<249||!/^\d{4}-\d\d-\d\d$/.test(d.asof)||!/^\d{4}-\d\d$/.test(d.usThrough)||!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(d.built)||!Array.isArray(d.recessions)||!Number.isFinite(d.latest)||!Array.isArray(d.events))throw Error('invalid')
 d.rows.forEach((r,j)=>{if(!Array.isArray(r)||r[0]!==shift('2006-03',j)||r.length!==5||!r.slice(1).every(Number.isFinite)||Math.abs(r[1])>10)throw Error('invalid')})
 for(let r of d.events)if(!['转鹰','转鸽'].includes(r[0])||!r.slice(1,3).every(t=>/^\d{4}-\d\d$/.test(t))||!r.slice(3).every(Number.isFinite))throw Error('events')
 if(d.rows.at(-1)[0]>d.asof.slice(0,7)||Math.abs(d.latest)>10||d.events.length!==16||d.events.some(r=>r.length!==7))throw Error('invalid')
 return d
}
async function hash(raw){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',raw))].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function load(){
 if(busy)return;busy=true;let failed=false
 const key='fed-risk-v1'
 async function parse(raw,h){if(await hash(raw)!==h)throw Error('digest');return validate(JSON.parse(new TextDecoder().decode(raw)))}
 try{
 if(offline){data=await parse(new TextEncoder().encode($('snapshot').textContent),$('snapshot').dataset.sha)}
 else {
 const fetchOK=async f=>{let r=await fetch(root+f+(f==='manifest.json'?'?v='+Date.now():''),{cache:'default',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();return r}
 const {sha256:h,version}=await (await fetchOK('manifest.json')).json();if(version!==1||!/^([a-f0-9]{64})$/.test(h))throw Error()
 const raw=await (await fetchOK('snapshots/'+h+'.json')).arrayBuffer();data=await parse(raw,h)
 try{localStorage.setItem(key,JSON.stringify([h,new TextDecoder().decode(raw)]))}catch{}
 }
 }catch{failed=true;if(!data&&!offline)try{let [h,t]=JSON.parse(localStorage.getItem(key));data=await parse(new TextEncoder().encode(t),h)}catch{}}
 finally{busy=false}
 $('state').className=failed?'error':''
 if(!data){$('state').textContent='无法校验数据，请稍后刷新';return}
 let last=data.rows.at(-1)[0],now=new Date(Date.now()+28800000).toISOString(),late=!offline&&Number(now.slice(8,10))>=3&&last<shift(now.slice(0,7),-1)
 $('state').innerHTML=(failed?'更新失败 · 已保留上次有效数据':offline?'<b>本地预览</b>':late?'上月数据待补齐':'<b>已校验</b>')+'　完整月 '+last+'<br>最新鹰鸽 '+fmt(data.latest,0)+' · '+data.asof+(data.asof.slice(0,7)>last?'（未结算）':'')
 $('content').hidden=false;cards();draw()
}
$('lead').innerHTML=Array.from({length:13},(_,i)=>'<option value="'+i+'">'+i+'个月</option>').join('');$('lead').value='3'
$('lead').onchange=e=>{lead=+e.target.value;draw()}
$('ranges').onclick=e=>{if(e.target.dataset.r==null)return;range=+e.target.dataset.r;for(let b of $('ranges').children)b.classList.toggle('on',b===e.target);$('sample').value='range';draw()}
$('legend').innerHTML=labels.map((l,i)=>'<button aria-pressed="true">'+dot(i)+l+(i?'同比':' · 左轴逆序')+'</button>').join('')+'<small>■ 美国衰退期</small>'
$('legend').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(active[i]&&active.filter(Boolean).length===1)return;active[i]=!active[i];b.setAttribute('aria-pressed',active[i]);draw()})
$('sample').onchange=$('win').onchange=stats
$('turn').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>events(i))
const svg=$('mainplot')
function locate(e){let {left,right,total}=geom;point(Math.round((e.clientX-svg.getBoundingClientRect().left-left)/(right-left)*(total-1)))}
svg.onpointerdown=svg.onpointermove=locate
function clearTip(){$('tip').hidden=true;if($('cross'))$('cross').innerHTML=''}
svg.onpointerleave=e=>{if(e.pointerType==='mouse')clearTip()}
document.addEventListener('pointerdown',e=>{if(!svg.contains(e.target))clearTip()})
svg.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();point(selected<0?geom.n-1:selected+(e.key==='ArrowLeft'?-1:1))}}
$('refresh').onclick=load
$('fs').onclick=async()=>{let t=$('trend');if(document.fullscreenElement)return document.exitFullscreen()
 if(t.classList.contains('big'))t.classList.remove('big')
 else try{await t.requestFullscreen()}catch{t.classList.add('big')}
 $('fs').textContent=t.classList.contains('big')?'退出全屏':'⛶ 全屏';draw()}
document.onfullscreenchange=()=>{$('fs').textContent=document.fullscreenElement?'退出全屏':'⛶ 全屏';draw()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('trend').classList.remove('big');$('fs').textContent='⛶ 全屏';clearTip()}})
$('save').onclick=()=>{
 clearTip();let clone=svg.cloneNode(true),w=svg.clientWidth,h=svg.clientHeight,sc=Math.max(2,Math.ceil(2200/w)),c=document.createElement('canvas')
 clone.setAttribute('width',w);clone.setAttribute('height',h)
 let img=new Image();img.onload=()=>{
 c.width=w*sc;c.height=(h+150)*sc;let ctx=c.getContext('2d');ctx.scale(sc,sc);ctx.fillStyle='white';ctx.fillRect(0,0,w,h+150);ctx.fillStyle='#162943';ctx.font='bold 16px Microsoft YaHei';ctx.fillText('美联储鹰鸽与风险资产 · 领先 '+lead+' 个月',8,24)
 ctx.font='13px Microsoft YaHei';labels.forEach((l,i)=>{if(active[i]){ctx.fillStyle=colors[i];ctx.fillText(l+' '+fmt(data.rows.at(-1)[i+1],i),8+i%2*w/2,47+Math.floor(i/2)*19)}})
 ctx.drawImage(img,0,76);ctx.fillStyle='#486080';ctx.font='11px Microsoft YaHei'
 ;['上排行情月，下排鹰鸽月 · 虚线为平移，不代表预测','鹰鸽指数来源：宏观边际 MacroMargin（@宏观边际）','iFinD · USREC　截至 '+data.rows.at(-1)[0]].forEach((s,i)=>ctx.fillText(s,8,h+94+18*i))
 let a=document.createElement('a');a.download='鹰鸽与风险资产.png';a.href=c.toDataURL();a.click();URL.revokeObjectURL(img.src)}
 img.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}))
}
new ResizeObserver(()=>{if(data&&svg.clientWidth)draw()}).observe(svg)
if(offline){$('refresh').textContent='↻　重载快照';document.querySelector('a[href="#comparison"]').onclick=()=>{$('comparison').open=true}}
if(!offline){window.addEventListener('focus',load);setInterval(()=>{if(!document.hidden)load()},900000)}
load()
