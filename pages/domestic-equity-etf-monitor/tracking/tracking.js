'use strict';
const el = id => document.getElementById(id);
const colors = ['#d43e32','#1674ce','#009575','#8944c6','#d68600'];
const accents = ['#b5362b','#305eaa','#963e56','#216b86','#6245ab','#955015','#117560','#9b3e72','#445570'];
const groups = new Map();
const charts = {};
const hidden = new Set();
let dates, families, current, selected, focus, mode = '份额';
const windows = {};
const last = items => items[items.length - 1];
const fmt = (v, n=2) => v == null ? '—' : v.toLocaleString('zh-CN',{minimumFractionDigits:n,maximumFractionDigits:n});
const signed = (v,n=2) => (v > 0 ? '+' : '') + fmt(v,n);
const tone = v => v > 0 ? 'up' : v < 0 ? 'down' : '';
const escapeText = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const active = f => last(f.points)[0] === dates.length-1;
const bySize = (a,b) => (b.size ?? -1)-(a.size ?? -1) || a.code.localeCompare(b.code);
const panel = () => groups.get(current);
function buttons(id, labels, choice, select) {
  el(id).replaceChildren(...labels.map(label => {
    const button = document.createElement('button');
    button.textContent = label;
    button.setAttribute('aria-pressed', label === choice);
    button.onclick = () => select(label);
    return button;
  }));
}
function options(id, values, chosen) {
  el(id).replaceChildren(...values.map(v => new Option(v,v,false,v===chosen)));
}
function showGroup(name, target) {
  current = name;
  const family = Object.keys(families).find(key => families[key].includes(name));
  el('family').value = family;
  options('group',families[family],name);
  document.documentElement.style.setProperty('--accent',accents[Object.keys(families).indexOf(family)%accents.length]);
  buttons('shortcuts',['沪深300','红利','中证500','创业板','科创50','有色金属','中证A500','半导体','人工智能','银行'].filter(n => groups.has(n)),name,n=>showGroup(n));
  el('name').textContent = name + ' ETF';
  const {members, days} = panel();
  const today = last(days);
  el('sample').textContent = '共 '+members.length+' 只 · 今日金额有效 '+today.valid+' 只';
  const stats = [['估算规模',today.size,today.priced,today.count]];
  for (const n of [1,5,20]) {
    const slice = days.slice(-n);
    const valid = slice.reduce((s,d)=>s+d.valid,0);
    const total = slice.reduce((s,d)=>s+d.count,0);
    const net = slice.length===n && valid ? slice.reduce((s,d)=>s+d.net,0) : null;
    stats.push([n===1?'当日估算净增减':'近 '+n+' 日估算净增减',net,valid,total]);
  }
  el('totals').innerHTML = stats.map(([label,value,valid,total],i) =>
    '<div><small>'+label+' · 亿元</small><b class="'+(i?tone(value):'')+'">'+
    (i?signed(value):fmt(valid?value:null))+'</b><small>有效 '+valid+' / '+total+(i>1?' 条':' 只')+
    (valid<total?' · 部分样本':'')+'</small></div>').join('');
  selected = members.filter(f=>f.size!=null).slice(0,5);
  if (!selected.length) selected = members.slice(0,5);
  if (target && !selected.includes(target)) selected = [target,...selected.slice(0,4)];
  focus = target || selected[0];
  hidden.clear();
  toggleTable(false);
  render();
}
function toggleTable(open) {
  el('ranking').hidden = !open;
  el('expand').setAttribute('aria-expanded',open);
  el('expand').textContent = open?'收起排名':'查看全部 '+panel().members.length+' 只';
}
function renderTable(rebuild) {
  el('count').textContent = '已选 '+selected.length+' / 5 只 · 可替换对比';
  if (!rebuild) {
    for (const box of el('rows').querySelectorAll('input')) {
      box.disabled = box.checked ? selected.length===1 : selected.length===5;
    }
    return;
  }
  let rank = 0;
  el('rows').innerHTML = panel().members.map((f,i) => {
    const [,balance,delta,amount] = last(f.points);
    const on = selected.includes(f);
    const disabled = on ? selected.length===1 : selected.length===5;
    const status = f.status==='ok'?'正常':f.status.includes('membership')?'待核验':
      f.status.includes('new_listing')?'上市首日':f.status.includes('missing_daily')?'缺行情':'异常';
    return '<tr><td><input aria-label="对比 '+f.code+'" type="checkbox" data-row="'+i+'" '+(on?'checked ':'')+(disabled?'disabled':'')+'></td>'+
      '<td>'+(f.size==null?'—':++rank)+'</td><td><button data-focus="'+i+'">'+escapeText(f.name)+' '+f.code+'</button></td>'+
      '<td>'+fmt(f.size)+'</td><td>'+fmt(balance)+'</td><td class="'+tone(delta)+'">'+signed(delta,3)+'</td>'+
      '<td class="'+tone(amount)+'">'+signed(amount,3)+'</td><td>'+status+'</td></tr>';
  }).join('');
}
function setFocus(f) {
  focus = f;
  Array.from(el('cards').children).forEach((node,i)=>node.setAttribute('aria-pressed',selected[i]===focus));
  renderDetails();
}
function render(rebuild=true) {
  renderTable(rebuild);
  el('cards').innerHTML = selected.map((f,i)=>{
    const [,balance,delta,amount] = last(f.points);
    const prev = balance!=null && delta!=null ? balance-delta : null;
    const percent = prev>0 ? signed(delta/prev*100)+'%' : '—';
    return '<button class="card" style="--line:'+colors[i]+'" aria-pressed="'+(focus===f)+'">'+
      '<b>'+escapeText(f.name)+'</b><small>'+f.code+'</small><strong>'+fmt(balance)+' <small>亿份</small></strong>'+
      '<span class="'+tone(delta)+'">'+signed(delta,3)+' 亿份（'+percent+'）</span>'+
      '<span class="'+tone(amount)+'">估算净增减 '+signed(amount)+' 亿元</span>'+
      '<small>估算规模 '+fmt(f.size)+' 亿元</small></button>';
  }).join('');
  Array.from(el('cards').children).forEach((node,i)=>node.onclick=()=>setFocus(selected[i]));
  renderHistory();
  renderDetails();
}
function series(f, field, {start,end}) {
  const values = Array(dates.length).fill(null);
  for (const point of f.points) values[point[0]] = point[field];
  return values.slice(start,end+1);
}
function yearStart(day, years) {
  const [y,m,d] = day.split('-').map(Number);
  const limit = new Date(Date.UTC(y-years,m,0)).getUTCDate();
  return new Date(Date.UTC(y-years,m-1,Math.min(d,limit))).toISOString().slice(0,10);
}
function setupRange(id, initial) {
  const container = el(id+'Dates');
  const start = document.createElement('select');
  const end = document.createElement('select');
  const scope = id==='range' ? '全部图表' : '单只 ETF';
  start.setAttribute('aria-label',scope+'起始交易日');
  end.setAttribute('aria-label',scope+'结束交易日');
  for (const day of dates) {
    start.add(new Option(day));
    end.add(new Option(day));
  }
  container.append(start,'至',end);
  const periods = ['5 日','10 日','20 日','30 日','60 日','1 年','3 年','5 年','全部历史','自定义'];
  function setPeriod(label, first, final) {
    const note = label.endsWith('年') && dates[0]>yearStart(dates[final],parseInt(label,10))
      ? ' · 历史不足 '+label : '';
    windows[id] = {start:first,end:final,setPeriod,note};
    start.selectedIndex = first;
    end.selectedIndex = final;
    container.hidden = label!=='自定义';
    mark(id,label);
  }
  function update(label) {
    const custom = label==='自定义';
    const n = parseInt(label,10) || dates.length;
    const cutoff = label.endsWith('年') ? yearStart(last(dates),n) : null;
    const first = custom ? start.selectedIndex : cutoff
      ? dates.findIndex(day=>day>=cutoff) : Math.max(0,dates.length-n);
    const final = custom ? end.selectedIndex : dates.length-1;
    setPeriod(label,first,final);
    if (id==='range') {
      windows.detailRange.setPeriod(label,first,final);
      renderHistory();
    }
    renderDetails();
  }
  start.onchange = ()=>{
    if (start.selectedIndex>end.selectedIndex) end.selectedIndex=start.selectedIndex;
    update('自定义');
  };
  end.onchange = ()=>{
    if (end.selectedIndex<start.selectedIndex) start.selectedIndex=end.selectedIndex;
    update('自定义');
  };
  buttons(id,periods,initial,update);
  setPeriod(initial,Math.max(0,dates.length-(parseInt(initial,10)||dates.length)),dates.length-1);
}
function draw(id, labels, datasets, unit, bar=false) {
  charts[id]?.destroy();
  charts[id] = new Chart(el(id),{
    type:bar?'bar':'line',data:{labels,datasets},
    options:{
      responsive:true,maintainAspectRatio:false,animation:false,locale:'zh-CN',
      interaction:{mode:'index',intersect:false},
      elements:{point:{radius:labels.length<15?2:0,hoverRadius:4},line:{borderWidth:2,tension:0,spanGaps:false}},
      scales:{
        x:{grid:{display:false},ticks:{maxTicksLimit:innerWidth<650?4:9,maxRotation:0,callback(i){return labels.length>200?labels[i].slice(0,7):labels[i].slice(5);}}},
        y:{grid:{color:'#e8ecf2'},ticks:{maxTicksLimit:6}}
      },
      plugins:{legend:{display:false},tooltip:{callbacks:{
        label(item){return item.dataset.label+'  '+fmt(item.parsed.y,4)+' '+unit;}
      }}}
    }
  });
}
function renderHistory() {
  const range = windows.range;
  const labels = dates.slice(range.start,range.end+1);
  el('period').textContent = labels[0]+' 至 '+last(labels)+' · '+labels.length+' 个交易日'+range.note;
  el('legend').replaceChildren();
  el('stats').replaceChildren();
  const datasets = selected.map((f,i)=>{
    const data = series(f,1,range);
    const values = data.filter(v=>v!=null);
    const button = document.createElement('button');
    button.textContent = f.name+' '+f.code.slice(0,6);
    button.style.setProperty('--line',colors[i]);
    button.setAttribute('aria-pressed',!hidden.has(f));
    button.onclick = () => {
      if (hidden.has(f)) hidden.delete(f);
      else if (hidden.size<selected.length-1) hidden.add(f);
      renderHistory();
    };
    el('legend').append(button);
    if (!hidden.has(f)) {
      const stat = document.createElement('div');
      stat.style.setProperty('--line',colors[i]);
      stat.innerHTML = '<b>'+f.code+' · 期末 '+fmt(last(data))+'</b>'+
        (values.length?'低 '+fmt(Math.min(...values))+' / 高 '+fmt(Math.max(...values)):'暂无有效份额');
      el('stats').append(stat);
    }
    return {label:f.name,data,borderColor:colors[i],backgroundColor:colors[i],hidden:hidden.has(f)};
  });
  draw('history',labels,datasets,'亿份');
}
function renderDetails() {
  const color = colors[selected.indexOf(focus)];
  const shares = mode==='份额';
  const unit = shares?'亿份':'亿元';
  const range = windows.detailRange;
  const labels = dates.slice(range.start,range.end+1);
  const data = series(focus,shares?2:3,range);
  const balances = series(focus,1,range);
  const count = balances.filter(v=>v!=null).length;
  el('detailPeriod').textContent = labels[0]+' 至 '+last(labels)+' · '+labels.length+' 个交易日'+
    (count<labels.length?' · 有效份额 '+count+' 日':'')+range.note;
  el('barTitle').textContent = (shares?'每日份额变化':'每日估算净增减')+' · '+unit;
  el('focus').textContent = focus.name+' '+focus.code;
  draw('bars',labels,[{label:focus.name,data,
    backgroundColor:data.map(v=>v<0?'#008263':'#d43e32')}],unit,true);
  draw('recent',labels,[{label:focus.name,data:balances,
    borderColor:color,backgroundColor:color+'18',fill:true}],'亿份');
}
function init(data) {
  dates = data.dates;
  for (const f of data.funds) {
    if (!groups.has(f.group)) groups.set(f.group,{members:[],days:dates.map(()=>({valid:0,count:0,net:0,size:0,priced:0}))});
    const {members,days} = groups.get(f.group);
    for (const [i,,,amount] of f.points) {
      days[i].count++;
      if (amount!=null) {days[i].valid++; days[i].net+=amount;}
    }
    if (active(f)) {
      members.push(f);
      if (f.size!=null) {last(days).size+=f.size;last(days).priced++;}
    }
  }
  for (const [name,g] of groups) {
    if (!g.members.length) groups.delete(name);
    else g.members.sort(bySize);
  }
  families = {};
  for (const [key,names] of Object.entries(data.families)) {
    const populated = names.filter(n=>groups.has(n));
    if (populated.length) families[key] = populated;
  }
  const all = data.funds.filter(active).sort(bySize);
  el('coverage').textContent = '沪深交易所 · '+last(dates)+' 更新 · '+all.length.toLocaleString()+' 只 ETF · '+dates.length+' 个交易日';
  options('family',Object.keys(families));
  el('family').onchange = e=>showGroup(families[e.target.value][0]);
  el('group').onchange = e=>showGroup(e.target.value);
  el('expand').onclick = ()=>toggleTable(el('ranking').hidden);
  el('reset').onclick = ()=>{showGroup(current);toggleTable(true);};
  el('rows').onchange = e=>{
    const f = panel().members[e.target.dataset.row];
    if (e.target.checked) selected.push(f);
    else selected = selected.filter(item=>item!==f);
    if (!selected.includes(focus)) focus=selected[0];
    hidden.clear();
    render(false);
  };
  el('rows').onclick = e=>{
    if (e.target.dataset.focus==null) return;
    const f = panel().members[e.target.dataset.focus];
    if (!selected.includes(f)) selected=[f,...selected.slice(0,4)];
    focus=f;
    hidden.clear();
    toggleTable(false);
    render();
    el('cards').scrollIntoView({block:'nearest'});
  };
  setupRange('detailRange','10 日');
  setupRange('range','全部历史');
  buttons('mode',['份额','金额'],mode,label=>{mode=label;mark('mode',mode);renderDetails();});
  const input = el('query');
  const matches = el('matches');
  input.oninput = ()=>{
    const term = input.value.trim().toUpperCase();
    matches.hidden=!term;
    matches.replaceChildren();
    if (!term) return;
    for (const f of all.filter(f=>(f.code+f.name).toUpperCase().includes(term))) {
      const button=document.createElement('button');
      button.textContent = f.name+' · '+f.code+' / '+f.group;
      button.onclick = ()=>{showGroup(f.group,f);matches.hidden=true;input.value='';};
      matches.append(button);
    }
    if (!matches.childElementCount) matches.textContent='未找到匹配的 ETF';
  };
  input.onkeydown=e=>{
    if (e.key==='Escape') matches.hidden=true;
    if (e.key==='Enter' && !matches.hidden) matches.firstElementChild?.click();
  };
  document.addEventListener('click',e=>{if (!e.target.closest('.search')) matches.hidden=true;});
  showGroup(groups.has('沪深300')?'沪深300':all[0].group);
  el('controls').hidden=false;
}
function mark(id,label) {
  for (const button of el(id).children) button.setAttribute('aria-pressed',button.textContent===label);
}
async function read(path) {
  const response=await fetch(path,{cache:'no-cache'});
  if (!response.ok) throw Error('HTTP '+response.status);
  return response.json();
}
async function start() {
  const manifest=await read('../manifest.json');
  const data=await read('../'+manifest.data_root+'/tracking.json');
  if (data.sha!==manifest.source_sha256 || last(data.dates)!==manifest.latest_date) throw Error('数据版本不一致');
  el('view').hidden=false;
  init(data);
}
start().catch(error=>{
  el('view').hidden=true;
  el('coverage').textContent='加载失败，请刷新后重试。'+error.message;
});
