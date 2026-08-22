// pages/trend/trend.js
// 建店小白：三标签页
//   ① 建店成本：店铺面积 / 建店成本 / 月固定成本 / 每日固定成本 / 保本线
//   ② 周边店铺：增删改（类型/人数/客单价/营业额，营业额可按人数×客单价自动）
//   ③ 周边商圈：增删改（建筑类型可自由增加/总人数/目标人数/消费能力）

const SETUP_KEY = 'bbq_setup'
const STORES_KEY = 'bbq_stores'
const BUILDINGS_KEY = 'bbq_buildings'
const EXTRA_TYPES_KEY = 'bbq_extra_types'

const RENT_PERIODS = [3, 6, 12, 24, 36]
const DEFAULT_STORE_TYPES = ['早餐', '夜宵', '小吃', '轻社交', '重社交', '商务宴请', '性价比快餐', '漂亮饭', '奶茶咖啡']
const DEFAULT_BUILDING_TYPES = ['写字楼', '居民区', '酒店', '商城']
const POWERS = ['高', '中', '低', '无']

const DEFAULT_DATA = {
  area: '',
  rentMonth: '',
  rentPeriod: 12,
  deposit: '',
  transfer: '',
  franchise: '',
  decoration: '',
  equipment: '',
  material: '',
  staffCount: '',
  staffWage: '',
  utility: '',
  marginRate: '60'
}

function num(v) {
  const n = parseFloat(v)
  return isNaN(n) ? 0 : n
}

function genId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
}

Page({
  data: {
    activeTab: 'cost',
    readonly: false,
    ...DEFAULT_DATA,
    rentPeriods: RENT_PERIODS,
    summary: {},
    // 周边店铺
    stores: [],
    storeTypeOptions: DEFAULT_STORE_TYPES,
    showStoreForm: false,
    storeForm: { id: '', type: '', people: '', takeout: '', avgPrice: '', revenue: '' },
    // 周边商圈
    buildings: [],
    buildingTypeOptions: DEFAULT_BUILDING_TYPES,
    powers: POWERS,
    showBuildingForm: false,
    buildingForm: { id: '', type: '', total: '', target: '', power: '高' },
    powerIdx: 0
  },

  onLoad() {
    this.loadAll()
    this.recalc()
  },

  onShow() {
    // 同步只读状态（分享进入的查看者不可修改）
    this.setData({ readonly: !!getApp().globalData.readonly })
    this.loadAll()
    this.recalc()
  },

  /* ============ 数据读写 ============ */

  loadAll() {
    const saved = wx.getStorageSync(SETUP_KEY)
    if (saved) this.setData({ ...DEFAULT_DATA, ...saved })

    // 类型池：内置 + 用户新增
    const extra = wx.getStorageSync(EXTRA_TYPES_KEY) || { store: [], building: [] }
    const storeTypes = DEFAULT_STORE_TYPES.concat(extra.store || [])
    const buildingTypes = DEFAULT_BUILDING_TYPES.concat(extra.building || [])

    this.setData({
      stores: wx.getStorageSync(STORES_KEY) || [],
      buildings: (wx.getStorageSync(BUILDINGS_KEY) || []).map(b => ({ ...b, powerClass: powerClassOf(b.power) })),
      storeTypeOptions: storeTypes,
      buildingTypeOptions: buildingTypes
    })
  },

  saveSetup() {
    const { summary, rentPeriods, stores, buildings, storeTypeOptions, buildingTypeOptions, ...rest } = this.data
    wx.setStorageSync(SETUP_KEY, rest)
  },

  saveStores() {
    wx.setStorageSync(STORES_KEY, this.data.stores)
  },

  saveBuildings() {
    wx.setStorageSync(BUILDINGS_KEY, this.data.buildings)
  },

  // 记录用户新增的类型（店铺/建筑）
  addType(kind, type) {
    const extra = wx.getStorageSync(EXTRA_TYPES_KEY) || { store: [], building: [] }
    const list = extra[kind] || []
    if (type && list.indexOf(type) < 0) {
      extra[kind] = list.concat([type])
      wx.setStorageSync(EXTRA_TYPES_KEY, extra)
    }
  },

  /* ============ 标签切换 ============ */

  onTabTap(e) {
    const tab = e.currentTarget.dataset.tab
    if (tab === this.data.activeTab) return
    this.setData({ activeTab: tab })
  },

  /* ============ 建店成本 ============ */

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [field]: e.detail.value })
    this.saveSetup()
    this.recalc()
  },

  onPeriodChange(e) {
    this.setData({ rentPeriod: RENT_PERIODS[Number(e.detail.value)] })
    this.saveSetup()
    this.recalc()
  },

  recalc() {
    const d = this.data
    const rentTotal = num(d.rentMonth) * num(d.rentPeriod)
    const buildCost = rentTotal + num(d.deposit) + num(d.transfer) + num(d.franchise)
      + num(d.decoration) + num(d.equipment) + num(d.material)

    const staffCost = num(d.staffCount) * num(d.staffWage)
    const rentMonthly = num(d.rentPeriod) ? rentTotal / num(d.rentPeriod) : 0
    const monthlyFixed = staffCost + rentMonthly + num(d.utility)

    const dailyFixed = monthlyFixed / 30
    const mr = num(d.marginRate) / 100
    const dailyBreakEven = mr ? dailyFixed / mr : 0
    const monthlyBreakEven = mr ? monthlyFixed / mr : 0

    this.setData({
      summary: {
        rentTotal: r2(rentTotal), buildCost: r2(buildCost), staffCost: r2(staffCost),
        rentMonthly: r2(rentMonthly), monthlyFixed: r2(monthlyFixed), dailyFixed: r2(dailyFixed),
        dailyBreakEven: r2(dailyBreakEven), monthlyBreakEven: r2(monthlyBreakEven),
        rentTotalText: fmt(rentTotal), buildCostText: fmt(buildCost), staffCostText: fmt(staffCost),
        rentMonthlyText: fmt(rentMonthly), monthlyFixedText: fmt(monthlyFixed), dailyFixedText: fmt(dailyFixed),
        dailyBreakEvenText: fmt(dailyBreakEven), monthlyBreakEvenText: fmt(monthlyBreakEven)
      }
    })
  },

  /* ============ 周边店铺 CRUD ============ */

  onAddStore() {
    this.setData({ showStoreForm: true, storeForm: { id: '', type: '', people: '', takeout: '', avgPrice: '', revenue: '' } })
  },
  onEditStore(e) {
    const id = e.currentTarget.dataset.id
    const s = this.data.stores.find(x => x.id === id)
    if (!s) return
    this.setData({
      showStoreForm: true,
      storeForm: {
        id: s.id,
        type: s.type,
        people: String(s.people || ''),
        takeout: String(s.takeout || ''),
        avgPrice: String(s.avgPrice || ''),
        revenue: String(s.revenue || '')
      }
    })
  },
  onStoreCancel() {
    this.setData({ showStoreForm: false })
  },
  noop() {},

  onStoreTypeChip(e) {
    this.setData({ 'storeForm.type': e.currentTarget.dataset.type })
  },

  // 店铺表单输入（人数/外卖数/客单价变更时自动生成营业额 =（进店+外卖）×客单价）
  onStoreInput(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    const patch = { ['storeForm.' + field]: value }
    if (field === 'people' || field === 'takeout' || field === 'avgPrice') {
      const people = num(this.data.storeForm.people || value)
      const takeout = num(this.data.storeForm.takeout || value)
      const avgPrice = num(this.data.storeForm.avgPrice || value)
      if ((people + takeout) > 0 && avgPrice > 0) {
        patch['storeForm.revenue'] = String(Math.round((people + takeout) * avgPrice))
      }
    }
    this.setData(patch)
  },

  onStoreSubmit() {
    const f = this.data.storeForm
    const type = (f.type || '').trim()
    if (!type) return wx.showToast({ title: '请输入店铺类型', icon: 'none' })
    const revenue = num(f.revenue)
    if (!f.revenue || isNaN(revenue) || revenue < 0) return wx.showToast({ title: '请填写营业额', icon: 'none' })

    const item = {
      id: f.id || genId('s'),
      type,
      people: f.people,
      takeout: f.takeout,
      avgPrice: f.avgPrice,
      revenue: String(revenue)
    }
    const stores = this.data.stores
    const idx = stores.findIndex(x => x.id === item.id)
    if (idx >= 0) stores[idx] = item
    else stores.push(item)

    this.setData({ stores, showStoreForm: false })
    this.addType('store', type)
    this.saveStores()
    // 刷新类型选项
    this.loadAll()
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  onDeleteStore(e) {
    const id = e.currentTarget.dataset.id
    const s = this.data.stores.find(x => x.id === id)
    wx.showModal({
      title: '删除店铺',
      content: `确定删除「${s ? s.type : '该店铺'}」吗？`,
      confirmText: '删除',
      confirmColor: '#D64545',
      success: (res) => {
        if (!res.confirm) return
        this.setData({ stores: this.data.stores.filter(x => x.id !== id) })
        this.saveStores()
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  /* ============ 周边商圈（建筑）CRUD ============ */

  onAddBuilding() {
    this.setData({ showBuildingForm: true, buildingForm: { id: '', type: '', total: '', target: '', power: '高' }, powerIdx: 0 })
  },
  onEditBuilding(e) {
    const id = e.currentTarget.dataset.id
    const b = this.data.buildings.find(x => x.id === id)
    if (!b) return
    this.setData({
      showBuildingForm: true,
      buildingForm: { id: b.id, type: b.type, total: String(b.total || ''), target: String(b.target || ''), power: b.power || '高' },
      powerIdx: Math.max(0, POWERS.indexOf(b.power))
    })
  },
  onBuildingCancel() {
    this.setData({ showBuildingForm: false })
  },

  onBuildingTypeChip(e) {
    this.setData({ 'buildingForm.type': e.currentTarget.dataset.type })
  },

  onBuildingInput(e) {
    this.setData({ ['buildingForm.' + e.currentTarget.dataset.field]: e.detail.value })
  },

  onPowerChange(e) {
    const idx = Number(e.detail.value)
    this.setData({ powerIdx: idx, 'buildingForm.power': POWERS[idx] })
  },

  onBuildingSubmit() {
    const f = this.data.buildingForm
    const type = (f.type || '').trim()
    if (!type) return wx.showToast({ title: '请输入建筑类型', icon: 'none' })

    const item = {
      id: f.id || genId('b'),
      type,
      total: f.total,
      target: f.target,
      power: f.power || '高'
    }
    const buildings = this.data.buildings
    const idx = buildings.findIndex(x => x.id === item.id)
    if (idx >= 0) buildings[idx] = item
    else buildings.push(item)

    this.setData({ buildings, showBuildingForm: false })
    this.addType('building', type)
    this.saveBuildings()
    this.loadAll()
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  onDeleteBuilding(e) {
    const id = e.currentTarget.dataset.id
    const b = this.data.buildings.find(x => x.id === id)
    wx.showModal({
      title: '删除建筑',
      content: `确定删除「${b ? b.type : '该建筑'}」吗？`,
      confirmText: '删除',
      confirmColor: '#D64545',
      success: (res) => {
        if (!res.confirm) return
        this.setData({ buildings: this.data.buildings.filter(x => x.id !== id) })
        this.saveBuildings()
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  }
})

function r2(n) {
  return Math.round(n * 100) / 100
}

function fmt(n) {
  return (Math.round(Number(n) || 0)).toLocaleString()
}

// 消费能力 → 样式类（WXSS 不支持中文类名）
function powerClassOf(p) {
  return { 高: 'ph', 中: 'pz', 低: 'pd', 无: 'pw' }[p] || 'pw'
}
