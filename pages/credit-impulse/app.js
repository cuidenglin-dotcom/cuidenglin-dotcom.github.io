'use strict'
const $=s=>document.querySelector(s),canvas=$('#chart'),tip=$('#tip')
const base='https://aluminum-monitor-1400585644.cos.ap-shanghai.myqcloud.com/data/credit-impulse/'
const red='#cb4236',blue='#153d80'
let data,span=0,lead=3,credit=true,index=true,pick=null,geom,busy=false
const fmt=(x,u='%')=>x==null?'—':x.toFixed(2)+u
const date=t=>t.slice(0,4)+'年'+Number(t.slice(5))+'月'
const quarter=t=>t.slice(0,4)+'年 Q'+Number(t.slice(5))/3
const month=(t,n)=>{let d=new Date(t+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7)}
const units=x=>x.toLocaleString('zh-CN',{maximumFractionDigits:4})
for(let i=0;i<=12;i++)$('#lead').add(new Option(i+' 个月',i,false,i===3))
function valid(d){
 const m=t=>typeof t==='string'&&/^\d{4}-(0[1-9]|1[012])$/.test(t)
 if(d.version!==1||d.dates.length!==3||!d.dates.every(m)||!Number.isFinite(Date.parse(d.updated))||!m(d.calc[3])||!d.calc.slice(0,3).every(Number.isFinite)||d.calc[2]<=0||d.rows.length<251||!d.rows.every((r,i)=>r.length===3&&r[0]===month('2006-01',i)&&r.slice(1).every(x=>x===null||Number.isFinite(x))))throw Error()
 const last=d.rows.filter(r=>r[1]!=null).at(-1)
 if(last[0]!==d.dates[0]||d.rows.filter(r=>r[2]!=null).at(-1)[0]!==d.dates[2]||Math.abs(last[1]-100*(d.calc[0]-d.calc[1])/d.calc[2])>0.0001)throw Error()
 return d
}
async function read(url){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Error()
 return r.arrayBuffer()
}
async function load(){
 if(busy)return
 busy=true;$('#reload').disabled=true
 const status=$('#status')
 try{
  const decode=b=>JSON.parse(new TextDecoder().decode(b))
  const {sha256}=decode(await read(base+'manifest.json?t='+Date.now()))
  if(!/^[0-9a-f]{64}$/.test(sha256))throw Error()
  const b=await read(base+'snapshots/'+sha256+'.json')
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('')
  if(id!==sha256)throw Error()
  const d=valid(decode(b))
  if(data&&d.updated<data.updated)throw Error()
  data=d;status.className='';status.textContent='更新于 '+d.updated.slice(0,16).replace('T',' ')+'（北京时间）'
  try{localStorage.setItem('ci-v1',JSON.stringify(data))}catch{}
 }catch{
  status.className='warn'
  if(!data)try{data=valid(JSON.parse(localStorage.getItem('ci-v1')))}catch{}
  status.textContent=data?'刷新失败，显示上次数据 · '+data.updated.slice(0,10):'数据暂时不可用，请稍后刷新'
 }finally{busy=false;$('#reload').disabled=false}
 if(data)render()
}
function render(){
 const {dates:[t,g,p],rows,calc:[f,old,G,q]}=data
 const x=rows.filter(r=>r[1]!=null).map(r=>r[1]),v=x.at(-1),y=rows.find(r=>r[0]===p)[2]
 const rank=100*(x.filter(a=>a<v).length+(x.filter(a=>a===v).length+1)/2)/x.length
 $('#cards').innerHTML=[['信贷脉冲',fmt(v),date(t)],['较上月变化',(v>x.at(-2)?'+':'')+fmt(v-x.at(-2),''),'百分点'],['历史百分位',rank.toFixed(1)+'%','自 2006 年起 · '+x.length+' 期'],['沪深300同比',fmt(y),date(p)]].map(([k,n,m])=>'<div>'+k+'<strong>'+n+'</strong><small>'+m+'</small></div>').join('')
 $('#asof').innerHTML=['新增社融　'+date(t),'名义 GDP　'+quarter(g),'沪深300　'+date(p)+'末'].map(z=>'<span>'+z+'</span>').join('')
 $('#math').innerHTML='<p>'+date(t)+' · 近12个月新增社融 '+units(f)+' 亿元，上年同期 '+units(old)+' 亿元。截至 '+quarter(q)+' 的四季度名义 GDP 为 '+units(G)+' 亿元。</p><p>（'+units(f)+' − '+units(old)+'）÷ '+units(G)+' × 100 = '+fmt(v,' 个百分点')+'</p>'
 $('tbody').innerHTML=rows.slice().reverse().map(([m,c,y])=>'<tr><td>'+m+'</td><td>'+fmt(c)+'</td><td>'+fmt(y)+'</td></tr>').join('')
 pick=null;draw()
}
function draw(out=canvas,exporting=false){
 if(!data)return
 const W=exporting?1620:out.clientWidth,H=exporting?800:out.clientHeight
 if(W<1||H<1)return
 const scale=exporting?1.5:Math.min(devicePixelRatio||1,3),small=W<610
 out.width=W*scale;out.height=H*scale
 const c=out.getContext('2d');c.scale(scale,scale)
 c.fillStyle='white';c.fillRect(0,0,W,H)
 const text=(str,x,y,color,align='center',size=small?10:13)=>{c.font=size+'px "Microsoft YaHei",sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y)}
 const line=(x,y,X,Y,color,dash=[])=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=1;c.setLineDash(dash);c.stroke();c.setLineDash([])}
 const rows=data.rows,latest=rows.findIndex(r=>r[0]===data.dates[0]),a=span===0?96:span<0?0:Math.max(0,latest-span+1)
 const n=Math.max(latest,rows.length-1-lead)-a
 const redLine=[],blueLine=[]
 for(let j=0;j<=n;j++){redLine.push(rows[a+j]?.[1]??null);blueLine.push(rows[a+j+lead]?.[2]??null)}
 const L=small?43:64,R=W-(small?45:70),T=exporting?110:37,B=H-(exporting?90:36)
 const values=[...redLine,...blueLine.map(v=>v/10)]
 const step=span>0?2.5:5,lo=Math.min(-step,Math.floor(Math.min(...values)/step)*step),hi=Math.max(step,Math.ceil(Math.max(...values)/step)*step)
 const X=i=>L+(R-L)*i/n,Y=v=>B-(v-lo)*(B-T)/(hi-lo)
 if(!exporting)geom={a,n,L,R}
 if(exporting){
  text('中国信贷脉冲与沪深300同比收益率',L,35,'#14293e','left',30)
  text((credit?'红线 · 信贷脉冲（左轴）　':'')+(index?'蓝线 · 沪深300同比（右轴）　':'')+'领先 '+lead+' 个月',R,36,'#334966','right',18)
  text('下轴为信号月，上轴为指数月。数据来源：中国人民银行、国家统计局、中证指数、iFinD　　更新于 '+data.updated.slice(0,10),L,H-25,'#52627a','left',16)
 }
 for(let v=lo;v<=hi;v+=step){
  const y=Y(v);line(L,y,R,y,v===0?'#9e9582':'#dce2e8',v===0?[8,6]:[4,5])
  text(v+'%',L-6,y,'#697889','right');text(v*10+'%',R+6,y,'#697889','left')
 }
 const cnt=Math.max(2,Math.floor((R-L)/(small?66:103)))
 for(let j=0;j<=cnt;j++){
  const i=Math.round(n*j/cnt),x=X(i),m=month(rows[a][0],i)
  line(x,T,x,B,'#e6ebf0',[4,5])
  text(month(m,lead).slice(small?2:0).replace('-','/'),x,T-21,blue)
  text(m.slice(small?2:0).replace('-','/'),x,B+20,red)
 }
 function curve(arr,color,k){
  c.beginPath();let prior=false
  arr.forEach((v,i)=>{if(v!==null){const x=X(i),y=Y(v/k);if(prior)c.lineTo(x,y);else c.moveTo(x,y)}prior=v!==null})
  c.strokeStyle=color;c.lineWidth=small?1.65:2.4;c.lineJoin='round';c.stroke()
  const last=arr.findLastIndex(v=>v!==null)
  arr.forEach((v,i)=>{if(v===null||((R-L)/n<5&&i!==last&&i!==pick))return
   c.fillStyle=color;c.beginPath();c.arc(X(i),Y(v/k),i===last||(!exporting&&i===pick)?4:1.9,0,7);c.fill()})
 }
 if(credit)curve(redLine,red,1)
 if(index)curve(blueLine,blue,10)
 function badge(arr,k,color,x){
  const v=arr.findLast(z=>z!==null)
  if(v==null)return
  const y=Y(v/k),w=small?42:63
  c.fillStyle=color;c.fillRect(x-w/2,y-10,w,20)
  text(v.toFixed(small?1:2)+'%',x,y,'#fff','center',small?10:13)
 }
 if(credit)badge(redLine,1,red,L/2)
 if(index)badge(blueLine,10,blue,(W+R)/2)
 if(exporting)return
 $('#caption').textContent='下轴为信号月，上轴为指数月。'+(lead?'红线右移 '+lead+' 个月，未来指数留空。':'两条曲线按同月对齐。')
 tip.hidden=pick===null
 if(pick!==null){
  const i=Math.min(n,Math.max(0,pick)),m=month(rows[a][0],i)
  line(X(i),T,X(i),B,'#8394a6',[4,3])
  tip.textContent=[credit?m+'　信贷脉冲　'+fmt(redLine[i]):'',index?month(m,lead)+'　沪深300　'+fmt(blueLine[i]):''].filter(Boolean).join('\n')
  tip.style.top='35px';tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,X(i)>W/2?X(i)-tip.offsetWidth-10:X(i)+10))+'px'
 }
}
function reset(){pick=null;draw()}
$('.ranges').onclick=e=>{if(!e.target.dataset.n)return;$('.ranges .active').classList.remove('active');e.target.classList.add('active');span=Number(e.target.dataset.n);reset()}
$('#lead').onchange=e=>{lead=Number(e.target.value);reset()}
function toggle(id){
 if(id==='credit'){credit=!credit;if(!credit)index=true}else{index=!index;if(!index)credit=true}
 $('#credit').setAttribute('aria-pressed',credit);$('#index').setAttribute('aria-pressed',index);reset()
}
$('#credit').onclick=()=>toggle('credit');$('#index').onclick=()=>toggle('index')
$('#reload').onclick=load
canvas.onpointerdown=canvas.onpointermove=e=>{if(!geom)return
 const {L,R,n}=geom;pick=Math.min(n,Math.max(0,Math.round((e.clientX-canvas.getBoundingClientRect().left-L)*n/(R-L))));draw()}
canvas.onpointerleave=e=>{if(e.pointerType==='mouse')reset()}
canvas.onkeydown=e=>{if(e.key==='Escape')reset();else if(geom&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();pick=Math.max(0,Math.min(geom.n,(pick??geom.n)+(e.key==='ArrowLeft'?-1:1)));draw()}}
const panel=$('#panel')
function fullLabel(){$('#full').textContent=document.fullscreenElement||panel.classList.contains('expanded')?'退出全屏':'⛶ 全屏';reset()}
$('#full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else if(panel.classList.contains('expanded'))panel.classList.remove('expanded');else try{await panel.requestFullscreen()}catch{panel.classList.add('expanded')}fullLabel()}
document.onfullscreenchange=fullLabel
document.addEventListener('keydown',e=>{if(e.key==='Escape'){panel.classList.remove('expanded');fullLabel()}})
$('#save').onclick=()=>{if(!data)return;const out=document.createElement('canvas');draw(out,true);const a=document.createElement('a');a.download='信贷脉冲_'+data.dates[0]+'_领先'+lead+'个月.png';a.href=out.toDataURL();a.click()}
new ResizeObserver(reset).observe($('#plot'));load()
