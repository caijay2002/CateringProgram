// pages/analysis/analysis.js
// 套餐搭配页：自动组合 + 手动编辑（套餐名 / 菜品数量 / 增删菜 / 替换菜）+ 保存/加载/删除套餐 + 定价与抽成
const Analysis = require('../../utils/analysis.js')
const Data = require('../../utils/data.js')
const Store = require('../../utils/store.js')
const Combo = require('../../utils/combo.js')

const r2 = n => Math.round(n * 100) / 100
const QTY_MAX = 20
const FIXED_MONTH = '2026-07' // 套餐组合固定使用最新月数据（界面不展示年月）

Page({
  data: {
    readonly: false,
    people: 2,
    peopleName: '双人餐',
    peopleOptions: [1, 2, 4, 6].map(p => ({ value: p, name: Combo.PEOPLE_CONFIG[p].name })),
    comboName: '',        // 套餐名称（可编辑）
    combo: [],            // 套餐菜品 [{id,name,price,cost,grams,speed,marginRate,qty,subtotal}]
    allDishes: [],        // 店铺全部菜品（添加/替换弹层用）
    showPick: false,      // 选择菜品弹层
    pickMode: 'add',      // 'add' 添加 | 'replace' 替换
    pickTarget: '',       // 替换目标菜品 id
    summary: {},          // 汇总（原价/克重/毛利率）
    targetGrams: 0,
    setPrice: '',         // 手动输入套餐售价
    commissionRate: '20', // 平台抽成比例（%）
    result: null,
    savedCombos: [],      // 已保存套餐列表
    currentComboId: ''    // 当前编辑对应已保存套餐 id
  },

  onLoad() {
    this.refreshCombos()
    this.generate()
  },

  onShow() {
    // 同步只读状态（分享进入的查看者不可修改）
    this.setData({ readonly: !!getApp().globalData.readonly })
    // 店铺类型可能在"我的"页切换，回到本页时刷新
    this.refreshCombos()
    this.generate()
  },

  onPeopleTap(e) {
    const people = Number(e.currentTarget.dataset.people)
    if (people === this.data.people) return
    this.setData({ people })
    this.generate()
  },

  generate() {
    const people = this.data.people
    const cfg = Combo.PEOPLE_CONFIG[people]
    const comboData = Combo.generateCombo(Store.getDishes(), Store.getMonthly(), FIXED_MONTH, people)
    const combo = (comboData.items || []).map(x => this.toComboItem(x))
    this.setData({
      comboName: '推荐' + cfg.name,
      combo,
      targetGrams: comboData.targetGrams,
      peopleName: cfg.name,
      allDishes: Analysis.dishStats(Store.getDishes(), Store.getMonthly(), FIXED_MONTH),
      currentComboId: '',
      showPick: false
    })
    this.recalc()
  },

  // 转成套餐项（含数量/小计）
  toComboItem(d) {
    const marginRate = d.marginRate !== undefined ? d.marginRate
      : (d.price ? r2((d.price - d.cost) / d.price * 100) : 0)
    return {
      id: d.id,
      name: d.name,
      price: d.price,
      cost: d.cost,
      grams: d.grams,
      speed: d.speed,
      marginRate,
      qty: d.qty || 1,
      subtotal: r2(d.price * (d.qty || 1))
    }
  },

  // 重算汇总 + 定价（keepPrice=true 时保留用户输入的售价）
  recalc(keepPrice) {
    const combo = this.data.combo.map(x => ({ ...x, subtotal: r2(x.price * x.qty) }))
    const totalPrice = combo.reduce((s, x) => s + x.subtotal, 0)
    const totalCost = combo.reduce((s, x) => s + x.cost * x.qty, 0)
    const totalGrams = combo.reduce((s, x) => s + (x.grams || 0) * x.qty, 0)
    const summary = {
      totalPrice: r2(totalPrice),
      totalCost: r2(totalCost),
      totalGrams,
      marginRate: totalPrice ? r2((totalPrice - totalCost) / totalPrice * 100) : 0
    }
    const next = { combo, summary }
    if (!keepPrice) next.setPrice = String(summary.totalPrice)
    this.setData(next)
    this.calcResult()
  },

  /* ============ 套餐编辑 ============ */

  onNameInput(e) {
    this.setData({ comboName: e.detail.value })
  },

  onQtyMinus(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ combo: this.data.combo.map(x => x.id === id ? { ...x, qty: Math.max(1, x.qty - 1) } : x) })
    this.recalc()
  },

  onQtyPlus(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ combo: this.data.combo.map(x => x.id === id ? { ...x, qty: Math.min(QTY_MAX, x.qty + 1) } : x) })
    this.recalc()
  },

  onRemoveDish(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ combo: this.data.combo.filter(x => x.id !== id) })
    this.recalc()
  },

  // 替换成菜品列表中的其他菜品
  onReplaceDish(e) {
    const id = e.currentTarget.dataset.id
    if (!this.data.combo.find(x => x.id === id)) return
    this.setData({ pickMode: 'replace', pickTarget: id, showPick: true })
  },

  onAddDish() {
    this.setData({ pickMode: 'add', pickTarget: '', showPick: true })
  },
  onPickCancel() {
    this.setData({ showPick: false })
  },
  noop() {},

  onPickDish(e) {
    const id = e.currentTarget.dataset.id
    const dish = this.data.allDishes.find(x => x.id === id)
    if (!dish) return
    const { pickMode, pickTarget, combo } = this.data

    if (pickMode === 'replace') {
      this.setData({
        combo: combo.map(x => {
          if (x.id !== pickTarget) return x
          const marginRate = dish.price ? r2((dish.price - dish.cost) / dish.price * 100) : 0
          return {
            id: dish.id, name: dish.name, price: dish.price, cost: dish.cost,
            grams: dish.grams, speed: dish.speed, marginRate,
            qty: x.qty, subtotal: r2(dish.price * x.qty)
          }
        }),
        showPick: false
      })
    } else {
      const exists = combo.find(x => x.id === id)
      if (exists) {
        this.setData({ combo: combo.map(x => x.id === id ? { ...x, qty: Math.min(QTY_MAX, x.qty + 1) } : x), showPick: false })
      } else {
        const marginRate = dish.price ? r2((dish.price - dish.cost) / dish.price * 100) : 0
        this.setData({
          combo: combo.concat([{
            id: dish.id, name: dish.name, price: dish.price, cost: dish.cost,
            grams: dish.grams, speed: dish.speed, marginRate, qty: 1, subtotal: dish.price
          }]),
          showPick: false
        })
      }
    }
    this.recalc()
  },

  /* ============ 套餐保存/加载/删除 ============ */

  refreshCombos() {
    this.setData({
      savedCombos: Store.getCombos().map(c => ({
        id: c.id,
        name: c.name,
        people: c.people,
        count: c.items.length,
        saveTime: c.saveTime || ''
      }))
    })
  },

  // 保存当前套餐（同 id 覆盖更新）
  onSaveCombo() {
    const name = (this.data.comboName || '').trim()
    if (!name) return wx.showToast({ title: '请先填写套餐名称', icon: 'none' })
    if (!this.data.combo.length) return wx.showToast({ title: '套餐为空，无法保存', icon: 'none' })

    const data = {
      id: this.data.currentComboId || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      name,
      people: this.data.people,
      items: this.data.combo.map(x => ({
        id: x.id, name: x.name, price: x.price, cost: x.cost,
        grams: x.grams, speed: x.speed, qty: x.qty
      })),
      setPrice: this.data.setPrice,
      commissionRate: this.data.commissionRate,
      saveTime: formatTime(new Date())
    }
    Store.saveCombo(data)
    this.setData({ currentComboId: data.id })
    this.refreshCombos()
    wx.showToast({ title: '套餐已保存', icon: 'success' })
  },

  // 加载已保存套餐
  onLoadCombo(e) {
    const id = e.currentTarget.dataset.id
    const c = Store.getCombos().find(x => x.id === id)
    if (!c) return
    const combo = c.items.map(x => this.toComboItem(x))
    this.setData({
      currentComboId: c.id,
      comboName: c.name,
      people: c.people || 2,
      peopleName: (Combo.PEOPLE_CONFIG[c.people] || Combo.PEOPLE_CONFIG[2]).name,
      combo,
      setPrice: c.setPrice !== undefined ? String(c.setPrice) : '',
      commissionRate: c.commissionRate !== undefined ? String(c.commissionRate) : '20',
      showPick: false
    })
    this.recalc(true) // 保留保存时的售价
    wx.showToast({ title: '已加载套餐', icon: 'success' })
  },

  // 删除已保存套餐
  onDeleteCombo(e) {
    const id = e.currentTarget.dataset.id
    const item = this.data.savedCombos.find(x => x.id === id)
    wx.showModal({
      title: '删除套餐',
      content: `确定删除「${item ? item.name : '该套餐'}」吗？`,
      confirmText: '删除',
      confirmColor: '#D64545',
      success: (res) => {
        if (!res.confirm) return
        Store.deleteCombo(id)
        if (this.data.currentComboId === id) this.setData({ currentComboId: '' })
        this.refreshCombos()
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  /* ============ 定价 ============ */

  onSetPrice(e) {
    this.setData({ setPrice: e.detail.value })
    this.calcResult()
  },

  onCommission(e) {
    this.setData({ commissionRate: e.detail.value })
    this.calcResult()
  },

  calcResult() {
    const res = Combo.calcPricing(this.data.summary, this.data.setPrice, this.data.commissionRate)
    this.setData({ result: res })
  }
})

function formatTime(d) {
  const p = n => (n < 10 ? '0' + n : '' + n)
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
