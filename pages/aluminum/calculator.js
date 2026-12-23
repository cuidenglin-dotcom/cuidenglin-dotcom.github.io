const names = ['铝价', '氧化铝', '预焙阳极', '综合电价', '电耗', '氧化铝单耗', '阳极单耗', '不含税制造费']
const units = ['元/吨', '元/吨', '元/吨', '元/度', '度/吨', '吨/吨', '吨/吨', '元/吨']
const tips = [
  '默认采用长江 A00 铝含税报价，可改为实际含税售价。',
  '默认采用氧化铝均价，可填实际含税采购价。',
  '默认采用中国预焙阳极含税现款均价（C≥96%）。',
  '填写含税综合用电价格。云南和新疆的快捷值仅供试算，不代表当地实际电价。',
  '每生产一吨电解铝消耗的电量，单位为度。',
  '每生产一吨电解铝消耗的氧化铝吨数。',
  '每生产一吨电解铝消耗的预焙阳极吨数。',
  '每吨铝的不含税制造费用直接计入成本，请避免重复计入电力和原料。'
]
const parts = ['氧化铝', '预焙阳极', '电力', '制造费用']
const quoteIndices = [0, 2, 3]
const fmt = n => String(+n.toFixed(2)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const valid = (n, i) => (typeof n === 'number' || (typeof n === 'string' && /^(?:\d+\.?\d*|\.\d+)$/.test(n.trim()))) &&
  Number.isFinite(+n) && (i === 0 ? +n > 0 : +n >= 0)

// Values stay unrounded until display. Margin is expressed in percentage points.
export function calculate(form, own = false) {
  if (!Array.isArray(form) || form.length !== names.length || !names.every((_, i) => valid(form[i], i))) return null
  const [price, alumina, anode, rate, power, aluminaUse, anodeUse, overhead] = form.map(Number)
  const netCosts = [alumina * aluminaUse / 1.13, anode * anodeUse / (own ? 1 : 1.13), rate * power / 1.13, overhead]
  const cost = netCosts.reduce((a, b) => a + b, 0)
  const profit = price / 1.13 - cost
  const margin = profit * 113 / price
  const breakEven = cost * 1.13
  if (![cost, profit, margin, breakEven].every(Number.isFinite)) return null
  const items = netCosts.map((value, i) => ({
    label: parts[i], value: fmt(value), share: cost ? +(100 * value / cost).toFixed(1) : 0
  }))
  return {cost, profit, margin, breakEven, netCosts, items, result: [fmt(cost), fmt(profit), fmt(margin) + '%', fmt(breakEven)]}
}

function field(label, i) {
  return `<div class="calc-row">
    <div class="calc-label">
      <button type="button" class="calc-help" data-help="${i}"><span>${label}</span><i aria-hidden="true">i</i></button>
      ${i < 3 ? '<small class="calc-date"></small>' : ''}
    </div>
    <label class="calc-box">
      <input inputmode="decimal" autocomplete="off" spellcheck="false" maxlength="9" placeholder="请输入">
      <span>${units[i]}</span>
    </label>
    ${i < 3 ? `<button type="button" class="calc-quick" data-price="${i}">${i === 2 ? '最新均价' : '最新价'}</button>` : ''}
  </div>`
}

const arrow = '<svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m3 6 5 5 5-5"/></svg>'

export function mountCalculator(container, quotes, state = {}) {
  const refs = quoteIndices.map(i => quotes?.[i] || {})
  const defaults = [...refs.map(q => q.raw ?? ''), 0.42, 13400, 1.93, 0.46, 1800]
  const wide = window.matchMedia('(min-width: 881px)').matches
  state.own ??= false
  state.saved ??= {}
  state.advanced ??= wide
  state.breakOpen ??= wide
  state.form ??= defaults.slice()
  // Refresh prices tied to the old reference, preserving edits across remounts.
  if (state.prices) {
    for (let i = 0; i < 3; i++) {
      if (i === 2 && state.own) continue
      if (String(state.form[i]) === String(state.prices[i])) state.form[i] = defaults[i]
    }
    if (String(state.saved[0]) === String(state.prices[2])) delete state.saved[0]
  }
  state.prices = defaults.slice(0, 3)
  const panel = document.createElement('section')
  panel.className = 'calc-root'
  panel.setAttribute('aria-label', '电解铝成本测算')
  panel.innerHTML = `
    <section class="calc-panel calc-input">
      <div class="calc-head"><h2>价格与电力</h2><span>修改后自动重算</span></div>
      <div class="calc-source" role="group" aria-label="阳极来源">
        <button type="button" data-own="0">外购阳极</button>
        <button type="button" data-own="1">自产阳极</button>
      </div>
      ${names.slice(0, 4).map(field).join('')}
      <div class="calc-presets" role="group" aria-label="假设电价">
        <span>假设电价</span>
        <button type="button" data-rate="0.42">云南 0.42</button>
        <button type="button" data-rate="0.23">新疆 0.23</button>
      </div>
      <p class="calc-note">地区电价仅供试算，可填实际综合电价。</p>
      <button class="calc-fold calc-more" type="button"><strong>单耗与制造费用</strong><span></span></button>
      <div class="calc-extra">${names.slice(4).map((label, j) => field(label, j + 4)).join('')}</div>
      <p class="calc-note calc-basis">制造费用和自产阳极按不含税成本填写。含税报价和电价除以 1.13 折算。</p>
    </section>
    <div class="calc-side">
      <section class="calc-panel calc-summary" aria-label="测算结果">
        <div class="calc-head">
          <h2>吨铝成本 <small>不含税 · 元/吨</small></h2>
          <button type="button" class="calc-reset">恢复默认</button>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <strong class="calc-total" data-output></strong>
          <div class="calc-kpi">
            <div><span>吨铝毛利</span><strong data-output></strong></div>
            <div><span>毛利率</span><strong data-output></strong></div>
            <div><span>含税平衡价</span><strong data-output></strong></div>
          </div>
          <div class="calc-error" hidden></div>
        </div>
      </section>
      <section class="calc-panel calc-breakdown">
        <button class="calc-fold calc-details" type="button"><strong>不含税成本明细</strong><span></span></button>
        <div class="calc-body">
          <div class="calc-ring" aria-hidden="true"><div><span></span><strong></strong></div></div>
          <table class="calc-table" aria-label="每吨铝不含税成本明细">
            <thead><tr><th>项目</th><th>金额（元/吨）</th><th>占比</th></tr></thead>
            <tbody>${parts.map((label, i) => `<tr><th scope="row"><i class="calc-dot calc-dot-${i}"></i>${label}</th><td></td><td></td></tr>`).join('')}</tbody>
          </table>
        </div>
      </section>
    </div>
    <dialog class="calc-dialog">
      <h2></h2><p></p><form method="dialog"><button>知道了</button></form>
    </dialog>`
  container.replaceChildren(panel)
  const find = selector => panel.querySelector(selector)
  const all = selector => [...panel.querySelectorAll(selector)]
  const inputs = all('.calc-box input')
  const help = all('.calc-help')
  const source = all('[data-own]')
  const rates = all('[data-rate]')
  const buttons = all('[data-price]')
  const dates = all('.calc-date')
  const output = all('[data-output]')
  const costRows = all('tbody tr')
  const error = find('.calc-error')
  const ring = find('.calc-ring')
  const dialog = find('dialog')
  const label = i => i === 2 && state.own ? '自产阳极净成本' : names[i]

  function updateResults() {
    const result = calculate(state.form, state.own)
    const bad = state.form.findIndex((n, i) => !valid(n, i))
    inputs.forEach((input, i) => input.setAttribute('aria-invalid', !valid(state.form[i], i)))
    rates.forEach(btn => btn.setAttribute('aria-pressed', +state.form[3] === +btn.dataset.rate))
    error.hidden = !!result
    if (!result) error.textContent = bad === 0 ? '铝价须大于零' : bad < 0 ? '请检查输入数值' : '请填写非负数值，检查「' + label(bad) + '」'
    output.forEach((el, i) => {
      el.textContent = result ? result.result[i] : '—'
      if (i === 1 || i === 2) el.style.color = !result || +result.profit.toFixed(2) === 0 ? '' :
        result.profit > 0 ? 'var(--up)' : 'var(--down)'
    })
    let edge = 0
    let largest = 0
    const stops = []
    costRows.forEach((row, i) => {
      const item = result?.items[i]
      row.cells[1].textContent = item ? item.value : '—'
      row.cells[2].textContent = item ? item.share + '%' : '—'
      if (result?.cost) {
        const start = edge
        edge += result.netCosts[i] / result.cost * 100
        stops.push('var(--calc-c' + i + ') ' + start + '% ' + edge + '%')
        if (result.netCosts[i] > result.netCosts[largest]) largest = i
      }
    })
    ring.style.background = stops.length ? 'conic-gradient(' + stops.join(',') + ')' : 'var(--line)'
    ring.querySelector('span').textContent = stops.length ? parts[largest] : '成本占比'
    ring.querySelector('strong').textContent = stops.length ? result.items[largest].share + '%' : '—'
  }

  function disclosure(key, button, body) {
    const btn = find(button)
    const sync = () => {
      btn.setAttribute('aria-expanded', state[key])
      btn.querySelector('span').innerHTML = (state[key] ? '收起' : '展开') + arrow
      find(body).hidden = !state[key]
    }
    btn.onclick = () => { state[key] = !state[key]; sync() }
    sync()
  }

  function syncForm() {
    source.forEach(btn => btn.setAttribute('aria-pressed', !!+btn.dataset.own === state.own))
    inputs.forEach((input, i) => {
      input.value = state.form[i]
      input.setAttribute('aria-label', label(i) + '（' + units[i] + '）')
      help[i].setAttribute('aria-label', label(i) + '说明')
    })
    help[2].firstElementChild.textContent = state.own ? '自产净成本' : names[2]
    buttons.forEach((btn, i) => {
      const hidden = i === 2 && state.own
      btn.hidden = dates[i].hidden = hidden
      btn.disabled = !valid(defaults[i], 0)
      dates[i].textContent = refs[i].date || '暂无报价'
      btn.title = btn.disabled ? '暂无报价' : '填入' + names[i] + '最新价 ' + defaults[i] + ' 元/吨'
      btn.setAttribute('aria-label', btn.title)
    })
    updateResults()
  }

  inputs.forEach((input, i) => {
    input.oninput = () => {
      state.form[i] = input.value
      updateResults()
    }
    help[i].onclick = () => {
      dialog.querySelector('h2').textContent = label(i) + '（' + units[i] + '）'
      dialog.setAttribute('aria-label', label(i) + '说明')
      dialog.querySelector('p').textContent = i === 2 && state.own ? '填写每吨自产阳极的不含税净成本。' : tips[i]
      dialog.showModal()
    }
  })
  dialog.onclick = e => {
    if (e.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close()
  }
  buttons.forEach((btn, i) => {
    btn.onclick = () => { state.form[i] = defaults[i]; syncForm() }
  })
  rates.forEach(btn => {
    btn.onclick = () => { state.form[3] = +btn.dataset.rate; syncForm() }
  })
  source.forEach(btn => {
    btn.onclick = () => {
      const next = !!+btn.dataset.own
      if (state.own === next) return
      state.saved[+state.own] = state.form[2]
      state.own = next
      state.form[2] = state.saved[+next] ?? (next ? 4700 : defaults[2])
      syncForm()
    }
  })
  find('.calc-reset').onclick = () => {
    state.form = defaults.slice()
    state.saved = {}
    state.own = false
    syncForm()
  }
  disclosure('advanced', '.calc-more', '.calc-extra')
  disclosure('breakOpen', '.calc-details', '.calc-body')
  syncForm()
}
