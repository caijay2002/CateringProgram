// pages/dishes/dishes.js
// 菜品列表：支持增删改查（CRUD），数据存本地缓存（utils/store.js）
const Analysis = require('../../utils/analysis.js')
const Store = require('../../utils/store.js')

const FIXED_MONTH = '2026-07' // 列表固定使用最新月数据（不展示年月）

// 排序选项
const SORT_OPTIONS = [
  { key: 'gross',      label: '毛利贡献' },
  { key: 'sales',      label: '月销量' },
  { key: 'marginRate', label: '毛利率' },
  { key: 'speed',      label: '出餐速度' },
  { key: 'price',      label: '售价' },
  { key: 'name',       label: '菜品名称' }
]

const EMPTY_FORM = {
  id: '', name: '', category: '',
  netWeight: '', grams: '', speed: '',
  cost: '', price: '', sales: '', orders: ''
}

Page({
  data: {
    readonly: false,
    categories: [],
    category: '全部',
    formCats: [],   // 表单类别选项（不含"全部"）
    sortOptions: SORT_OPTIONS,
    sortIdx: 0,
    sortLabel: SORT_OPTIONS[0].label,
    sortKey: SORT_OPTIONS[0].key,
    sortAsc: false,
    list: [],
    // 新增/编辑弹层
    showForm: false,
    isEdit: false,
    form: { ...EMPTY_FORM },
    catIndex: 0
  },

  onLoad() {
    this.compute()
  },

  onShow() {
    // 同步只读状态（分享进入的查看者不可修改）
    this.setData({ readonly: !!getApp().globalData.readonly })
    // 从其他页面返回时刷新（数据可能被修改）
    this.compute()
  },

  compute() {
    const { category, sortKey, sortAsc } = this.data
    let list = Analysis.dishStats(Store.getDishes(), Store.getMonthly(), FIXED_MONTH)
    // 类别筛选列表跟随当前店铺类型
    const categories = Store.getCategories()
    const finalCategory = categories.includes(category) ? category : '全部'
    if (finalCategory !== '全部') list = list.filter(i => i.category === finalCategory)

    // 排序（字符串字段按本地编码，数值字段按大小）
    list.sort((a, b) => {
      let r
      if (sortKey === 'name') r = a.name.localeCompare(b.name, 'zh')
      else if (sortKey === 'netWeight') r = (a.netWeight || '').localeCompare(b.netWeight || '')
      else r = a[sortKey] - b[sortKey]
      return sortAsc ? r : -r
    })
    this.setData({ list, categories, category: finalCategory, formCats: categories.slice(1) })
  },

  // 切换排序字段
  onSortChange(e) {
    const idx = Number(e.detail.value)
    const opt = SORT_OPTIONS[idx]
    this.setData({ sortIdx: idx, sortLabel: opt.label, sortKey: opt.key, sortAsc: false })
    this.compute()
  },

  onCategoryTap(e) {
    const category = e.currentTarget.dataset.category
    if (category === this.data.category) return
    this.setData({ category }, () => this.compute())
  },

  /* ============ 新增 ============ */
  onAddTap() {
    const firstCat = this.data.formCats[0] || '其他'
    this.setData({
      showForm: true,
      isEdit: false,
      form: { ...EMPTY_FORM, category: firstCat },
      catIndex: 0
    })
  },

  /* ============ 编辑 ============ */
  onEditTap(e) {
    const id = e.currentTarget.dataset.id
    const dish = Store.getDishes().find(x => x.id === id)
    if (!dish) return
    const rec = Store.getMonthly().find(r => r.id === id && r.month === FIXED_MONTH) || {}
    this.setData({
      showForm: true,
      isEdit: true,
      form: {
        id: dish.id,
        name: dish.name,
        category: dish.category,
        netWeight: dish.netWeight || '',
        grams: dish.grams !== undefined ? String(dish.grams) : '',
        speed: dish.speed !== undefined ? String(dish.speed) : '',
        cost: String(dish.cost),
        price: String(dish.price),
        sales: String(rec.sales || 0),
        orders: String(rec.orders || 0)
      },
      catIndex: Math.max(0, this.data.formCats.indexOf(dish.category))
    })
  },

  /* ============ 弹层输入 ============ */
  onFormName(e)      { this.setData({ 'form.name': e.detail.value }) },
  onFormNetWeight(e) { this.setData({ 'form.netWeight': e.detail.value }) },
  onFormGrams(e)     { this.setData({ 'form.grams': e.detail.value }) },
  onFormSpeed(e)     { this.setData({ 'form.speed': e.detail.value }) },
  onFormCost(e)      { this.setData({ 'form.cost': e.detail.value }) },
  onFormPrice(e)     { this.setData({ 'form.price': e.detail.value }) },
  onFormSales(e)     { this.setData({ 'form.sales': e.detail.value }) },
  onFormOrders(e)    { this.setData({ 'form.orders': e.detail.value }) },

  onCatChange(e) {
    const idx = Number(e.detail.value)
    this.setData({ catIndex: idx, 'form.category': this.data.formCats[idx] })
  },

  onFormCancel() {
    this.setData({ showForm: false })
  },

  // 阻止弹层内容区点击冒泡到遮罩（防止误关）
  noop() {},

  onFormSubmit() {
    const f = this.data.form
    const name = (f.name || '').trim()
    const cost = parseFloat(f.cost)
    const price = parseFloat(f.price)
    const grams = f.grams === '' ? 0 : parseFloat(f.grams)

    if (!name) return wx.showToast({ title: '请输入菜品名称', icon: 'none' })
    if (isNaN(cost) || cost <= 0) return wx.showToast({ title: '请输入正确的成本', icon: 'none' })
    if (isNaN(price) || price <= 0) return wx.showToast({ title: '请输入正确的售价', icon: 'none' })
    if (price <= cost) return wx.showToast({ title: '售价需高于成本', icon: 'none' })
    if (isNaN(grams) || grams < 0) return wx.showToast({ title: '克重需为有效数字', icon: 'none' })

    const speed = f.speed === '' ? 10 : parseFloat(f.speed)
    if (isNaN(speed) || speed <= 0) return wx.showToast({ title: '出餐速度需为有效分钟数', icon: 'none' })

    const dup = Store.getDishes().find(x => x.name === name && x.id !== f.id)
    if (dup) return wx.showToast({ title: '菜品名称已存在', icon: 'none' })

    const payload = {
      name,
      category: f.category,
      netWeight: (f.netWeight || '').trim(),
      grams,
      speed,
      cost,
      price,
      sales: f.sales,
      orders: f.orders
    }
    if (this.data.isEdit) Store.updateDish({ id: f.id, ...payload }, FIXED_MONTH)
    else Store.addDish(payload, FIXED_MONTH)

    this.setData({ showForm: false })
    this.compute()
    wx.showToast({ title: this.data.isEdit ? '已保存' : '已新增', icon: 'success' })
  },

  /* ============ 删除 ============ */
  onDeleteTap(e) {
    const id = e.currentTarget.dataset.id
    const dish = Store.getDishes().find(x => x.id === id)
    if (!dish) return
    wx.showModal({
      title: '删除菜品',
      content: `确定删除「${dish.name}」吗？其所有月份的销量记录将一并删除。`,
      confirmText: '删除',
      confirmColor: '#D64545',
      success: (res) => {
        if (!res.confirm) return
        Store.deleteDish(id)
        this.compute()
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  /* ============ 恢复演示数据 ============ */
  onResetData() {
    wx.showModal({
      title: '恢复演示数据',
      content: '将清空本地所有改动，恢复为初始模拟数据，确定继续吗？',
      success: (res) => {
        if (!res.confirm) return
        Store.resetData()
        this.setData({ category: '全部' })
        this.compute()
        wx.showToast({ title: '已恢复', icon: 'success' })
      }
    })
  }
})
