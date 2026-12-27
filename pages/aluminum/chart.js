// A chart has a cached data layer and a separate cursor. Both the screen and
// the downloadable chart use the same scale, labels, series and gap rules.
const family = 'Inter, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'
const font = (size, weight = 400) => weight + ' ' + size + 'px ' + family
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const valid = Number.isFinite
const valueFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 })
const number = v => valid(v) ? valueFormat.format(Math.abs(v) < .005 ? 0 : v) : '—'
const themes = {
  dark: { bg:'#111d2c', grid:'#2a3a4c', text:'#e6eef7', muted:'#94a8bf', zero:'#536b86',
    guide:'#aec4dc', tip:'#0b1522', border:'#3b5068', accent:'#f3c680' },
  light: { bg:'#fff', grid:'#e2e9f0', text:'#15293d', muted:'#566d85', zero:'#9bafc4',
    guide:'#577694', tip:'#fff', border:'#d5dfeb', accent:'#925a0c' }
}

function model(options) {
  const theme = options.light ? themes.light : themes.dark
  const labels = (options.labels || []).map(String)
  const series = (options.series || []).map(s => ({
    ...s,
    values: s.values || [],
    color: s.color || theme.accent,
    unit: s.unit || (s.right ? '%' : options.unit) || '',
    breaks: new Set(s.breaks), partial: new Set(s.partial)
  }))
  const bars = series.filter(s => s.type === 'bar')
  const lines = series.filter(s => s.type !== 'bar')
  const left = series.filter(s => !s.right)
  const right = series.some(s => s.right)
  const leftUnit = [...new Set(left.map(s => s.unit).filter(Boolean))].join('、') || options.unit || ''
  let min = Infinity, max = -Infinity, any = false
  for (const s of series) {
    for (let i = 0; i < labels.length; i++) {
      const v = s.values[i]
      if (!valid(v)) continue
      any = true
      if (s.right) continue
      min = Math.min(v, min)
      max = Math.max(v, max)
    }
  }
  return { ...options, labels, series, bars, lines, left, right, theme, leftUnit,
    min:options.guide==null?min:Math.min(min,options.guide), max:options.guide==null?max:Math.max(max,options.guide), empty:!any, n:labels.length }
}

function scale(m, target) {
  if (!valid(m.min)) return { lo:0, hi:100, count:4, step:25 }
  const atZero = m.bars.some(s => !s.right)
  const min = atZero ? Math.min(0, m.min) : m.min
  const max = atZero ? Math.max(0, m.max) : m.max
  const pad = (max - min) * .065 || Math.max(Math.abs(max) * .045, .02)
  const low = atZero && min === 0 ? 0 : min - pad
  const high = atZero && max === 0 && min < 0 ? 0 : max + pad
  const rough = (high - low) / target
  const power = 10 ** Math.floor(Math.log10(rough))
  // Keep both axes on the same horizontal grid, including negative bars.
  for (const factor of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10, 12.5, 15, 20]) {
    const step = power * factor
    if (step < rough * .88) continue
    let a = Math.floor(low / step + 1e-9), b = Math.ceil(high / step - 1e-9)
    if (b - a > target + (m.right ? 0 : 1)) continue
    if (m.right && b - a < target) {
      if (atZero && max === 0 && min < 0) a = b - target
      else b = a + target
    }
    return { lo:a * step, hi:b * step, step, count:b - a }
  }
  return { lo:low, hi:high, step:rough, count:target }
}

function axisFormatter(step) {
  let digits = 0
  while (digits < 8 && Math.abs(step * 10 ** digits - Math.round(step * 10 ** digits)) > .000001) digits++
  const f = new Intl.NumberFormat('zh-CN', { maximumFractionDigits:digits })
  return v => f.format(Math.abs(v) < step / 1e5 ? 0 : v)
}

function stroke(c, x, y, x2, y2, color, width = 1) {
  c.beginPath()
  c.moveTo(x, y); c.lineTo(x2, y2)
  c.strokeStyle = color; c.lineWidth = width; c.stroke()
}

function point(c, x, y, r, color, bg) {
  c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI)
  c.fillStyle = color; c.fill()
  c.strokeStyle = bg; c.lineWidth = 1.5; c.stroke()
}

function fit(c, text, available) {
  if (c.measureText(text).width <= available) return text
  let short = text
  while (short.length && c.measureText(short + '…').width > available) short = short.slice(0, -1)
  return short ? short + '…' : ''
}

function layout(c, w, h, m, printing) {
  const size = printing ? 15 : w < 460 ? 11 : 12
  c.font = font(size)
  const scaleY = scale(m, m.right || h < 300 ? 4 : h < 465 ? 5 : 6)
  const { lo, hi, step, count } = scaleY
  const tick = axisFormatter(step)
  const ticks = Array.from({ length:count + 1 }, (_, i) => tick(hi - i * step))
  const labelWidth = Math.max(...ticks.map(s => c.measureText(s).width))
  const x0 = m.left.length ? Math.ceil(Math.min(w * .28, labelWidth + 12)) : 7
  const x1 = Math.max(x0 + 1, w - (m.right ? Math.ceil(c.measureText('100%').width + 12) : 8))
  const y0 = size * 2.55, y1 = Math.max(y0 + 1, h - size * 2.45)
  const centered = m.bars.length > 0 || m.n === 1
  const dx = (x1 - x0) / Math.max(1, m.n - (centered ? 0 : 1))
  const x = i => x0 + (i + (centered ? .5 : 0)) * dx
  const y = (v, right) => y1 - (y1 - y0) * (right ? clamp(v, 0, 100) / 100 : (v - lo) / (hi - lo))
  return { w, h, x0, y0, x1, y1, dx, x, y, ticks, size, ...scaleY }
}

function drawAxes(c, m, g) {
  const { x0, x1, y0, y1, count, ticks, lo, hi, size, x, y, w, h } = g
  const t = m.theme
  c.font = font(size)
  c.fillStyle = t.muted
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  if (m.left.length) c.fillText(fit(c, m.leftUnit, x1 - 4), 2, size * .62)
  if (m.right) {
    c.textAlign = 'right'
    c.fillText('%', w - 2, size * .62)
  }
  for (let i = 0; i <= count; i++) {
    const yy = y0 + (y1 - y0) * i / count
    stroke(c, x0, yy, x1, yy, t.grid)
    c.textAlign = 'right'
    if (m.left.length) c.fillText(ticks[i], x0 - 9, yy, x0 - 10)
    if (m.right) {
      c.textAlign = 'left'
      c.fillText((100 - 100 * i / count) + '%', x1 + 8, yy)
    }
  }
  if (lo < 0 && hi > 0) stroke(c, x0, y(0), x1, y(0), t.zero)

  // Fit the actual calendar labels, always retaining the first and last.
  const span = x1 - x0
  const longest = Math.max(...[0, Math.floor(m.n / 2), m.n - 1].map(i => c.measureText(m.labels[i]).width))
  const slots = Math.min(m.n, Math.max(2, Math.floor((span - longest) / (longest + size * 1.8)) + 1))
  const start = Math.max(x(0), x0 + longest / 2)
  const end = Math.min(x(m.n - 1), x1 - longest / 2)
  let lastEnd = -Infinity
  for (let j = 0; j < slots; j++) {
    const center = start + (end - start) * j / Math.max(1, slots - 1)
    const i = j === 0 ? 0 : j === slots - 1 ? m.n - 1 : Math.round((center - x(0)) / g.dx)
    const text = fit(c, m.labels[i], slots === 1 ? span : (span - 6) / 2)
    const width = c.measureText(text).width
    const left = clamp(x(i) - width / 2, x0, x1 - width)
    if (j < slots - 1 && j > 0 &&
        (left < lastEnd + size || left + width + size > end - longest / 2)) continue
    c.textAlign = 'left'; c.fillText(text, left, h - size * .79)
    lastEnd = left + width
  }
}

function drawBars(c, m, g) {
  const { x, y, dx } = g
  const width = Math.min(dx * .74, 38 * m.bars.length)
  const slot = width / m.bars.length
  const bw = Math.max(.2, slot * (m.bars.length === 1 ? 1 : .9))
  m.bars.forEach((s, j) => {
    c.fillStyle = s.color
    for (let i = 0; i < m.n; i++) {
      const v = s.values[i]
      if (!valid(v)) continue
      const valueY = y(v, s.right), zero = y(0, s.right)
      const left = x(i) - width / 2 + slot * (j + .5) - bw / 2
      c.globalAlpha = s.partial.has(i) ? .46 : .88
      const height = Math.abs(zero - valueY)
      if (height <= .5) {
        c.fillRect(left, zero - .75, bw, 1.5)
      } else if (bw > 5 && height > 4 && c.roundRect) {
        c.beginPath()
        c.roundRect(left, Math.min(valueY, zero), bw, height, v > 0 ? [2,2,0,0] : [0,0,2,2])
        c.fill()
      } else c.fillRect(left, Math.min(valueY, zero), bw, height)
    }
  })
  c.globalAlpha = 1
}

function drawLine(c, s, m, g, printing) {
  const { x, y, y0, y1, dx } = g
  const single = m.series.length === 1
  const shade = single ? c.createLinearGradient(0, y0, 0, y1) : null
  if (shade) {
    shade.addColorStop(0, s.color)
    shade.addColorStop(1, 'transparent')
  }
  const dots = []
  let last = -1
  for (let i = 0; i < m.n;) {
    if (!valid(s.values[i])) { i++; continue }
    const start = i
    c.beginPath()
    c.moveTo(x(i), y(s.values[i], s.right))
    while (++i < m.n && valid(s.values[i]) && !s.breaks.has(i)) {
      c.lineTo(x(i), y(s.values[i], s.right))
    }
    last = i - 1
    if (last === start) { dots.push(last); continue }
    c.strokeStyle = s.color
    c.lineWidth = printing ? 2.6 : dx < 1 ? 1.45 : 2
    c.lineJoin = c.lineCap = 'round'
    c.stroke()
    if (shade) {
      c.lineTo(x(last), y1); c.lineTo(x(start), y1); c.closePath()
      c.fillStyle = shade; c.globalAlpha = m.light ? .14 : .17
      c.fill(); c.globalAlpha = 1
    }
  }
  if (last >= 0 && dots.at(-1) !== last) dots.push(last)
  if(m.showDots && dx>20) for(let j=0;j<m.n-1;j++) if(valid(s.values[j])) point(c,x(j),y(s.values[j],s.right),3.4,s.color,m.theme.bg)
  for (const i of dots) point(c, x(i), y(s.values[i], s.right), printing ? 4.8 : 3.6, s.color, m.theme.bg)
}

function draw(c, w, h, m, printing = false) {
  c.clearRect(0, 0, w, h)
  if (m.empty || w < 95 || h < 90) {
    c.font = font(14); c.fillStyle = m.theme.muted
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(m.empty ? '所选时段暂无数据' : '请扩大图表区域', w / 2, h / 2, w - 4)
    return null
  }
  const g = layout(c, w, h, m, printing)
  drawAxes(c, m, g)
  if (m.guide!=null && m.guide>=g.lo && m.guide<=g.hi){c.save();c.setLineDash([5,5]);stroke(c,g.x0,g.y(m.guide),g.x1,g.y(m.guide),m.theme.muted,1.2);c.restore()}
  c.save()
  if (m.bars.length) drawBars(c, m, g)
  for (const s of m.lines) drawLine(c, s, m, g, printing)
  if(m.marks) m.labels.forEach((d,i)=>{if(m.marks[d])point(c,g.x(i),g.y1-5,4.3,m.light?'#2462ae':'#83bdff',m.theme.bg)})
  if(m.notches && g.dx>12){
    c.font=font(g.w<480?11:12,600)
    for(const [i,text] of m.notches){
      const v=m.series[0].values[i]
      if(!valid(v)) continue
      c.fillStyle=m.series[0].color
      const y=g.y(v), up=y>g.y0+24
      c.textAlign='center'
      c.fillText(text,clamp(g.x(i),g.x0+c.measureText(text).width/2,g.x1-c.measureText(text).width/2),y+(up?-16:16))
    }
  }
  c.restore()
  return g
}

function drawCursor(c, m, g, i) {
  c.clearRect(0, 0, g.w, g.h)
  if (i < 0) return
  c.save()
  const xx = g.x(i)
  c.setLineDash([4, 4])
  stroke(c, xx, g.y0 - 3, xx, g.y1 + 3, m.theme.guide)
  c.setLineDash([])
  for (const s of m.lines) {
    const v = s.values[i]
    if (valid(v)) point(c, xx, g.y(v, s.right), 4.5, s.color, m.theme.bg)
  }
  c.restore()
}

function createTip(container, m) {
  const t = m.theme
  const tip = document.createElement('div')
  Object.assign(tip.style, {
    position:'absolute', zIndex:'2', pointerEvents:'none', display:'none',
    boxSizing:'border-box', maxWidth:'calc(100% - 8px)', maxHeight:'calc(100% - 8px)',
    padding:'10px 12px', color:t.text, background:t.tip, border:'1px solid ' + t.border,
    borderRadius:'9px', boxShadow:'0 6px 22px rgba(0,0,0,.15)', font:font(12),
    lineHeight:'1.55', fontVariantNumeric:'tabular-nums', overflow:'hidden'
  })
  const heading = document.createElement('div')
  Object.assign(heading.style, { fontWeight:'600', marginBottom:'4px', color:t.muted })
  tip.append(heading)
  const values = m.series.map(s => {
    const row = document.createElement('div')
    const label = document.createElement('span')
    const dot = document.createElement('span')
    const value = document.createElement('span')
    row.style.cssText = 'display:flex;align-items:center;gap:7px;padding-block:2px;'
    dot.style.cssText = 'width:7px;height:7px;border-radius:50%;flex:none;'
    dot.style.background = s.color
    label.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'
    label.textContent = s.name
    value.style.cssText = 'font-weight:600;white-space:nowrap;margin-left:8px;'
    row.append(dot, label, value); tip.append(row)
    return value
  })
  const msg=document.createElement('div')
  msg.style.cssText='max-width:180px;white-space:normal;color:'+t.muted+';margin-top:2px'
  if(m.marks)tip.append(msg)
  container.append(tip)
  return { tip, show(i, g) {
    heading.textContent = m.labels[i]
    msg.textContent=m.marks?.[m.labels[i]]||''
    values.forEach((elem, j) => {
      const { values, unit } = m.series[j]
      const v = values[i]
      elem.textContent = number(v) + (valid(v) && unit ? (unit === '%' ? '' : ' ') + unit : '')
    })
    tip.style.display = 'block'
    tip.style.left = '0'
    const width = tip.offsetWidth
    const xx = g.x(i)
    const target = xx > g.w / 2 ? xx - width - 14 : xx + 14
    tip.style.left = clamp(target, 4, g.w - width - 4) + 'px'
    tip.style.top = Math.max(4, Math.min(g.y0 + 6, g.h - tip.offsetHeight - 4)) + 'px'
  }}
}

function exportCanvas(m) {
  const canvas = document.createElement('canvas')
  const w = 1160, side = 48, inner = w - 2 * side
  const c = canvas.getContext('2d')
  const t = m.theme
  c.font = font(16, 500)
  let lx = 0, row = 0
  const legend = m.series.map(s => {
    const text = fit(c, s.name + (s.unit ? '（' + s.unit + '）' : ''), inner - 40)
    const width = c.measureText(text).width + 52
    if (lx && lx + width > inner) { lx = 0; row++ }
    const entry = { s, text, x:side + lx, y:119 + row * 29 }
    lx += width
    return entry
  })
  const offset = 152 + row * 29, chartHeight = 445, h = offset + chartHeight + 82
  canvas.width = w * 2; canvas.height = h * 2
  c.scale(2, 2)
  c.fillStyle = t.bg; c.fillRect(0, 0, w, h)
  c.textAlign = 'left'; c.textBaseline = 'middle'
  c.fillStyle = t.text; c.font = font(29, 650)
  c.fillText(fit(c, m.title || '行业趋势', inner), side, 45)
  c.fillStyle = t.muted; c.font = font(16)
  const dates = m.n > 1 ? m.labels[0] + ' 至 ' + m.labels.at(-1) : m.labels[0] || ''
  c.fillText(dates, side, 80)
  c.font = font(16, 500)
  for (const { s, text, x, y } of legend) {
    if (s.type === 'bar') {
      c.fillStyle = s.color; c.fillRect(x + 3, y - 6, 13, 12)
    } else {
      stroke(c, x, y, x + 20, y, s.color, 2.5)
      point(c, x + 10, y, 4, s.color, t.bg)
    }
    c.fillStyle = t.text; c.fillText(text, x + 27, y)
  }
  c.save()
  c.translate(side, offset)
  // draw clears its own drawing area; reapply the card behind the plot.
  draw(c, inner, chartHeight, m, true)
  c.globalCompositeOperation = 'destination-over'
  c.fillStyle = t.bg; c.fillRect(0, 0, inner, chartHeight)
  c.restore()
  stroke(c, side, h - 57, w - side, h - 57, t.grid)
  c.font = font(15); c.fillStyle = t.muted
  const source = String(m.source || '').replace(/^(数据)?来源[：:\s]*/, '')
  if (source) c.fillText(fit(c, '数据来源  ' + source, inner - 152), side, h - 29)
  c.textAlign = 'right'; c.font = font(17, 600); c.fillStyle = t.accent
  c.fillText('铝业资料集', w - side, h - 29)
  return canvas
}

// Keep one chart per host even if a panel remounts before its last cleanup.
const mounted = new WeakMap()
export function mountChart(container, options) {
  mounted.get(container)?.destroy()
  const m = model(options)
  let disposed = false, geometry, index = -1, raf = 0, touch = false
  const layers = [document.createElement('canvas'), document.createElement('canvas')]
  const [base, cursor] = layers
  for (const canvas of layers) {
    canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;box-sizing:border-box;'
    container.append(canvas)
  }
  cursor.style.pointerEvents = 'none'
  cursor.setAttribute('aria-hidden', 'true')
  base.style.touchAction = 'pan-y pinch-zoom'
  base.style.cursor = m.empty ? 'default' : 'crosshair'
  base.style.outlineOffset = '-2px'
  base.style.outlineColor = m.theme.accent
  base.tabIndex = m.empty ? -1 : 0
  base.setAttribute('role', m.empty ? 'img' : 'slider')
  base.setAttribute('aria-label', (m.title || '趋势图') + (m.empty ? '，所选时段暂无数据' : '，按左右方向键逐期查看'))
  if (!m.empty) {
    base.setAttribute('aria-valuemin', '1')
    base.setAttribute('aria-valuemax', String(m.n))
  }
  const { tip, show } = createTip(container, m)
  tip.setAttribute('aria-hidden', 'true')
  function describe(i) {
    base.setAttribute('aria-valuenow', String(i + 1))
    const rows = m.series.map(s => s.name + ' ' + (valid(s.values[i]) ? number(s.values[i]) + s.unit : '无数据'))
    base.setAttribute('aria-valuetext', [m.labels[i], ...rows, m.marks?.[m.labels[i]]].filter(Boolean).join('，'))
  }
  if (!m.empty) describe(m.n - 1)
  function select(i, force = false) {
    if (!geometry || disposed || (!force && i === index)) return
    index = i
    drawCursor(cursor.getContext('2d'), m, geometry, i)
    if (i < 0) tip.style.display = 'none'
    else { show(i, geometry); describe(i) }
  }
  function resize() {
    if (disposed) return
    const w = container.clientWidth, h = container.clientHeight
    if (!w || !h) return
    const ratio = Math.min(window.devicePixelRatio || 1, 3, 8192 / w, 8192 / h)
    for (const layer of layers) {
      layer.width = Math.max(1, Math.round(w * ratio))
      layer.height = Math.max(1, Math.round(h * ratio))
      layer.getContext('2d').setTransform(layer.width / w, 0, 0, layer.height / h, 0, 0)
    }
    geometry = draw(base.getContext('2d'), w, h, m)
    if (geometry) select(index, true)
    else tip.style.display = 'none'
  }
  function schedule() {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(resize)
  }
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null
  observer?.observe(container)
  resize()
  const events = new AbortController()
  const listen = (node, event, fn) => node.addEventListener(event, fn, { signal:events.signal })
  listen(window, 'resize', schedule)
  listen(document, 'fullscreenchange', schedule)
  function locate(e) {
    if (!geometry || !e.isPrimary) return
    const box = base.getBoundingClientRect()
    const x = (e.clientX - box.left) * geometry.w / box.width
    select(clamp(Math.round((x - geometry.x(0)) / geometry.dx), 0, m.n - 1))
  }
  listen(base, 'pointerdown', e => {
    touch = e.pointerType === 'touch'
    if (touch && e.isPrimary) base.setPointerCapture(e.pointerId)
    locate(e)
  })
  listen(base, 'pointermove', e => {
    if (e.pointerType === 'mouse') touch = false
    locate(e)
  })
  listen(base, 'pointerleave', () => { if (!touch) select(-1) })
  listen(base, 'pointercancel', () => select(-1))
  listen(document, 'pointerdown', e => { if (!container.contains(e.target)) select(-1) })
  listen(base, 'blur', () => select(-1))
  listen(base, 'focus', () => { if (base.matches(':focus-visible') && index < 0) select(m.n - 1) })
  listen(base, 'keydown', e => {
    if (!geometry || e.ctrlKey || e.metaKey || e.altKey) return
    const i = index < 0 ? m.n - 1 : index
    const move = { ArrowLeft:i - 1, ArrowRight:i + 1, ArrowDown:i - 1, ArrowUp:i + 1,
      Home:0, End:m.n - 1, PageDown:i - 10, PageUp:i + 10 }
    if (e.key === 'Escape') { select(-1); return }
    if (!Object.hasOwn(move, e.key)) return
    e.preventDefault()
    select(clamp(move[e.key], 0, m.n - 1))
  })
  const api = {
    destroy() {
      if (disposed) return
      disposed = true
      events.abort()
      observer?.disconnect()
      cancelAnimationFrame(raf)
      for (const node of [...layers, tip]) node.remove()
      mounted.delete(container)
    },
    async download() {
      if (m.empty || disposed) return false
      const image = exportCanvas(m)
      const blob = await new Promise(resolve => image.toBlob(resolve, 'image/png'))
      if (!blob) return false
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = ['铝业资料集', m.title, m.labels.at(-1)].filter(Boolean).join('-').replace(/[\\/:*?"<>|]/g, '-') + '.png'
      document.body.append(link); link.click(); link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
      return true
    }
  }
  mounted.set(container, api)
  return api
}
