// utils/store.js
// 本地数据存取层：按店铺类型存储多套数据集，优先读写本地缓存，首次使用从模板初始化。
// 以后迁移云开发时，只需替换本文件的读写实现（storage -> wx.cloud），页面代码无需改动。

const Data = require('./data.js')
const Templates = require('./templates.js')

const TYPE_KEY = 'bbq_store_type'        // 当前店铺类型
const CUSTOM_TYPES_KEY = 'bbq_custom_types' // 自定义店铺类型
const dishKey = t => 'store_dishes_' + t // 菜品基础信息缓存键
const salesKey = t => 'store_sales_' + t // 月度销量缓存键

// 深拷贝（避免引用污染模板数据 / 多次 reset 后数据膨胀）
function clone(v) {
  return JSON.parse(JSON.stringify(v))
}

// ---------- 自定义店铺类型 ----------
function getCustomTypes() {
  return wx.getStorageSync(CUSTOM_TYPES_KEY) || []
}

/** 新增自定义店铺类型（同名返回 null） */
function addCustomType(name, address) {
  const list = getCustomTypes()
  if (list.some(c => c.name === name)) return null
  const item = {
    id: 'ct' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name,
    address: address || ''
  }
  list.push(item)
  wx.setStorageSync(CUSTOM_TYPES_KEY, clone(list))
  return item
}

/** 删除自定义店铺类型（若当前正用该类型则切回烧烤模板） */
function deleteCustomType(id) {
  wx.setStorageSync(CUSTOM_TYPES_KEY, getCustomTypes().filter(c => c.id !== id))
  if (getStoreType() === id) wx.setStorageSync(TYPE_KEY, 'bbq')
}

function isCustomType(t) {
  return getCustomTypes().some(c => c.id === t)
}

// ---------- 店铺类型地址 ----------
const ADDR_KEY = 'bbq_type_addresses' // 模板类型地址映射

/** 获取店铺类型地址（自定义类型存于自身，模板类型存映射） */
function getTypeAddress(type) {
  const c = getCustomTypes().find(x => x.id === type)
  if (c) return c.address || ''
  const map = wx.getStorageSync(ADDR_KEY) || {}
  return map[type] || ''
}

/** 设置店铺类型地址 */
function setTypeAddress(type, address) {
  const addr = (address || '').trim()
  const customs = getCustomTypes()
  const c = customs.find(x => x.id === type)
  if (c) {
    c.address = addr
    wx.setStorageSync(CUSTOM_TYPES_KEY, clone(customs))
    return
  }
  const map = wx.getStorageSync(ADDR_KEY) || {}
  map[type] = addr
  wx.setStorageSync(ADDR_KEY, clone(map))
}

// ---------- 店铺类型 ----------
function getStoreType() {
  const t = wx.getStorageSync(TYPE_KEY)
  if (Templates.TEMPLATES[t]) return t
  if (isCustomType(t)) return t
  return 'bbq'
}

/**
 * 切换店铺类型（自动初始化该类型数据集）
 * @returns {string|null} 切换后的类型；类型不存在返回 null
 */
function setStoreType(type) {
  if (!Templates.TEMPLATES[type] && !isCustomType(type)) return null
  initType(type)
  wx.setStorageSync(TYPE_KEY, type)
  return type
}

// 初始化单个类型：缓存为空写入模板；旧缓存缺新字段时迁移补齐
function initType(type) {
  const dk = dishKey(type)
  const sk = salesKey(type)
  const template = Templates.TEMPLATES[type]

  // 自定义类型：空数据集（菜品由用户自行添加）
  if (!template) {
    if (!wx.getStorageSync(dk)) wx.setStorageSync(dk, [])
    if (!wx.getStorageSync(sk)) wx.setStorageSync(sk, [])
    return
  }

  if (!wx.getStorageSync(dk)) {
    wx.setStorageSync(dk, clone(template.dishes))
  } else {
    const dishes = getDishesOf(type)
    if (dishes.length && (dishes[0].grams === undefined || dishes[0].speed === undefined)) {
      const def = {}
      template.dishes.forEach(d => { def[d.id] = d })
      const migrated = dishes.map(x => {
        const base = def[x.id] || {}
        return {
          ...x,
          netWeight: x.netWeight !== undefined ? x.netWeight : (base.netWeight || ''),
          grams: x.grams !== undefined ? x.grams : (base.grams || 0),
          speed: x.speed !== undefined ? x.speed : (base.speed || 10)
        }
      })
      wx.setStorageSync(dk, clone(migrated))
    }
  }
  if (!wx.getStorageSync(sk)) {
    wx.setStorageSync(sk, clone(template.monthly))
  }
}

// ---------- 初始化 ----------
function init() {
  // 旧版本迁移：bbq_dishes/bbq_sales -> store_dishes_bbq/store_sales_bbq
  const oldD = wx.getStorageSync('bbq_dishes')
  if (oldD && !wx.getStorageSync(dishKey('bbq'))) wx.setStorageSync(dishKey('bbq'), clone(oldD))
  const oldS = wx.getStorageSync('bbq_sales')
  if (oldS && !wx.getStorageSync(salesKey('bbq'))) wx.setStorageSync(salesKey('bbq'), clone(oldS))
  wx.removeStorageSync('bbq_dishes')
  wx.removeStorageSync('bbq_sales')

  // 初始化当前店铺类型数据集
  const type = getStoreType()
  initType(type)
  return { dishes: getDishes(), monthly: getMonthly() }
}

// ---------- 读取当前类型数据 ----------
function getDishesOf(type) {
  const v = wx.getStorageSync(dishKey(type))
  return v ? clone(v) : []
}

function getMonthlyOf(type) {
  const v = wx.getStorageSync(salesKey(type))
  return v ? clone(v) : []
}

function getDishes() {
  return getDishesOf(getStoreType())
}

function getMonthly() {
  return getMonthlyOf(getStoreType())
}

// 当前类型的类别列表（从菜品去重，前置"全部"）
function getCategories() {
  const cats = getDishes().map(d => d.category).filter((v, i, a) => a.indexOf(v) === i)
  return ['全部'].concat(cats)
}

function saveDishesOf(type, list) {
  wx.setStorageSync(dishKey(type), clone(list))
}

function saveMonthlyOf(type, list) {
  wx.setStorageSync(salesKey(type), clone(list))
}

// ---------- CRUD（作用于当前类型） ----------
function genId() {
  return 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function addDish(d, month) {
  const type = getStoreType()
  const m = month || Templates.DEFAULT_MONTH
  const dishes = getDishesOf(type)
  const monthly = getMonthlyOf(type)
  const id = genId()
  const dish = {
    id,
    name: d.name,
    category: d.category || '其他',
    cost: Number(d.cost) || 0,
    price: Number(d.price) || 0,
    unit: '份',
    netWeight: d.netWeight || '',
    grams: Number(d.grams) || 0,
    speed: Number(d.speed) || 10
  }
  dishes.push(dish)

  Templates.MONTHS.forEach(mm => {
    monthly.push({
      month: mm,
      name: dish.name,
      id,
      sales: mm === m ? (Number(d.sales) || 0) : 0,
      orders: mm === m ? (Number(d.orders) || 0) : 0
    })
  })

  saveDishesOf(type, dishes)
  saveMonthlyOf(type, monthly)
  return dish
}

function updateDish(d, month) {
  const type = getStoreType()
  const m = month || Templates.DEFAULT_MONTH
  const dishes = getDishesOf(type)
  const monthly = getMonthlyOf(type)
  const idx = dishes.findIndex(x => x.id === d.id)
  if (idx < 0) return

  const old = dishes[idx]
  dishes[idx] = {
    ...old,
    name: d.name,
    category: d.category || old.category,
    cost: Number(d.cost) || old.cost,
    price: Number(d.price) || old.price,
    netWeight: d.netWeight !== undefined ? d.netWeight : old.netWeight,
    grams: d.grams !== undefined ? (Number(d.grams) || 0) : old.grams,
    speed: d.speed !== undefined ? (Number(d.speed) || 10) : old.speed
  }

  monthly.forEach(r => {
    if (r.id !== d.id) return
    r.name = d.name
    if (r.month === m) {
      r.sales = Number(d.sales) || 0
      r.orders = Number(d.orders) || 0
    }
  })

  saveDishesOf(type, dishes)
  saveMonthlyOf(type, monthly)
}

function deleteDish(id) {
  const type = getStoreType()
  saveDishesOf(type, getDishesOf(type).filter(x => x.id !== id))
  saveMonthlyOf(type, getMonthlyOf(type).filter(x => x.id !== id))
}

function resetData() {
  const type = getStoreType()
  wx.removeStorageSync(dishKey(type))
  wx.removeStorageSync(salesKey(type))
  initType(type)
}

// ---------- 已保存套餐（按店铺类型独立存储） ----------
const combosKey = t => 'store_combos_' + t

function getCombos() {
  const t = getStoreType()
  const v = wx.getStorageSync(combosKey(t))
  return v ? clone(v) : []
}

/** 保存套餐（同 id 覆盖更新，否则新增） */
function saveCombo(data) {
  const t = getStoreType()
  const list = getCombos()
  const idx = list.findIndex(x => x.id === data.id)
  if (idx >= 0) list[idx] = clone(data)
  else list.push(clone(data))
  wx.setStorageSync(combosKey(t), clone(list))
  return data
}

/** 删除套餐 */
function deleteCombo(id) {
  const t = getStoreType()
  wx.setStorageSync(combosKey(t), getCombos().filter(x => x.id !== id))
}

module.exports = {
  init,
  getStoreType,
  setStoreType,
  getDishes,
  getMonthly,
  getCategories,
  addDish,
  updateDish,
  deleteDish,
  resetData,
  getCombos,
  saveCombo,
  deleteCombo,
  getCustomTypes,
  addCustomType,
  deleteCustomType,
  isCustomType,
  getTypeAddress,
  setTypeAddress
}
