import {createModel} from './model.js'
import {validateSupply} from './supply.js'

// Both primary sites read COS directly. The www alias is outside the two
// allowed origins and uses the existing same-origin read-only path.
const endpoint=globalThis.location?.origin==='https://www.rikkuma.kdns.fr'
  ? '/pages/aluminum/feed'
  : 'https://aluminum-monitor-1400585644.cos.ap-shanghai.myqcloud.com'
const cacheKey='aluminum.website.v1.'
export function recall(name) {
  try { return JSON.parse(localStorage.getItem(cacheKey+name)) } catch { return null }
}
export function save(name, data) {
  try { localStorage.setItem(cacheKey+name, JSON.stringify(data)) } catch { /* Private browsing */ }
}
async function read(path, digest) {
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),16000)
  try {
    const r=await fetch(endpoint+'/'+path,{cache:'no-store',credentials:'omit',signal:controller.signal})
    if(!r.ok) throw Error('数据请求失败')
    const bytes=await r.arrayBuffer()
    if(digest) {
      const hash=await crypto.subtle.digest('SHA-256',bytes)
      const actual=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
      if(actual!==digest)throw Error('数据校验失败')
    }
    return JSON.parse(new TextDecoder().decode(bytes))
  } finally {clearTimeout(timeout)}
}
async function daily() {
  const m=await read('manifest.json?ts='+Date.now())
  if(m.version!==1 || !/^[a-f0-9]{64}$/.test(m.sha256) || m.path!=='data/'+m.sha256+'.json') throw Error('数据清单无效')
  const d=await read(m.path,m.sha256)
  if(d.date!==m.date) throw Error('发布日期不一致')
  return d
}
function guardMarket(raw,cached){
  if(raw.date<cached.date)throw Error('发布日期回退')
  for(const name of ['a00_yangtze_shanghai','inventory_ifind_total']){
    if(!raw.series[name]?.length||raw.series[name][0].date<cached.series[name][0].date)
      throw Error('行情日期回退')
  }
  // Intraday publications can share a date. A newer manifest must not lose
  // the latest domestic month or daily quote previously accepted.
  for(const [key,row] of Object.entries(cached.industry.values)){
    if(+key>=32&&+key<52)continue
    const previous=Object.keys(row).sort().at(-1)
    const next=Object.keys(raw.industry.values[key]||{}).sort().at(-1)
    if(!next||next<previous)throw Error('行业指标期间回退')
  }
}
async function getOne(key,loader,validator) {
  let cached=recall(key),old
  try {if(cached)old=validator(cached)}catch{cached=null}
  try {
    const raw=await loader()
    if(key==='market'&&cached)guardMarket(raw,cached)
    const value=validator(raw,cached||undefined)
    save(key,raw)
    return {value,raw}
  } catch {
    return {value:old,raw:cached,stale:true}
  }
}
export async function loadData() {
  const preview=globalThis.__ALUMINUM_PREVIEW__
  if(preview)return {model:createModel(preview.current),supply:validateSupply(preview.supply),preview:true,warning:''}
  const [a,b]=await Promise.all([
    getOne('market',daily,createModel),
    getOne('supply',()=>read('data/supply-v1.json?ts='+Date.now()),validateSupply)
  ])
  if(!a.value) throw Error('暂时无法读取行业数据，请检查网络后重试。')
  const messages=[]
  if(a.stale) messages.push('行情与国内月报刷新失败，显示缓存数据')
  if(b.stale) messages.push(b.value?'全球供给刷新失败，显示缓存数据':'全球供给暂时无法加载')
  const retained=[...['a00_yangtze_shanghai','inventory_ifind_total'].map(k=>a.raw.status[k]!=='current'),
    ...[52,53].map(k=>a.raw.industry.daily[k].state==='fetch_failed')]
  const names=a.value.quotes.filter((_,i)=>retained[i]).map(q=>q.name)
  if(names.length)messages.push(names.join('、')+'沿用上期数据')
  return {model:a.value,supply:b.value,warning:messages.join('。')}
}
