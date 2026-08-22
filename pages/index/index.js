// pages/index/index.js
// 数据报表页：汇总 建店小白（成本保本）/ 菜品列表（经营）/ 套餐搭配（套餐） 数据，支持分享微信好友
const Analysis = require('../../utils/analysis.js')
const Data = require('../../utils/data.js')
const Store = require('../../utils/store.js')
const Templates = require('../../utils/templates.js')
const Cloud = require('../../utils/cloud.js')

const FIXED_MONTH = '2026-07' // 报表固定使用最新月数据
const SETUP_KEY = 'bbq_setup'

function num(v) {
  const n = parseFloat(v)
  return isNaN(n) ? 0 : n
}
function r2(n) {
  return Math.round(n * 100) / 100
}
function fmt(n) {
  return (Math.round(Number(n) || 0)).toLocaleString()
}

Page({
  data: {
    user: null,
    readonly: false,
    storeName: '',
    storeIcon: '',
    storeAddress: '',
    // 菜品报表
    dishReport: {
      count: 0, revenue: '0', gross: '0', marginRate: '0',
      top3: []
    },
    // 建店报表
    setupReport: {
      area: '-', buildCost: '0', monthlyFixed: '0', dailyFixed: '0',
      dailyBreakEven: '0', monthlyBreakEven: '0', marginRate: '-'
    },
    // 套餐报表
    combos: []
  },

  onLoad(options) {
    // 通过分享进入（readonly=1）：只读预览，隐藏全部 tab
    if (options && options.readonly === '1') {
      getApp().globalData.readonly = true
      wx.hideTabBar({ animation: false })
    }
    this.compute()
  },

  onShow() {
    const app = getApp()
    const readonly = !!app.globalData.readonly
    this.setData({ readonly })
    if (readonly) wx.hideTabBar({ animation: false })

    // 打开系统自动获取微信账号：未绑定且本次未跳过时，自动跳转绑定页
    const user = app.globalData.user
    this.setData({ user })
    if (!user && !app.globalData.skipAutoBind && !readonly) {
      clearTimeout(this._bindTimer)
      this._bindTimer = setTimeout(() => {
        wx.navigateTo({ url: '/pages/login/login' })
      }, 600)
    }
    // 数据可能在其它页面变化，回到报表页时重算
    this.compute()
  },

  onHide() {
    clearTimeout(this._bindTimer)
  },

  onUnload() {
    clearTimeout(this._bindTimer)
  },

  compute() {
    // 1. 当前店铺信息
    const type = Store.getStoreType()
    const tpl = Templates.TEMPLATES[type]
    let storeName = '自定义店铺'
    let storeIcon = '🏪'
    if (tpl) {
      storeName = tpl.name
      storeIcon = tpl.icon
    } else {
      const c = Store.getCustomTypes().find(x => x.id === type)
      if (c) storeName = c.name
    }
    const storeAddress = Store.getTypeAddress(type)

    // 2. 菜品报表
    const dishes = Store.getDishes()
    const monthly = Store.getMonthly()
    const summary = Analysis.summarize(dishes, monthly, FIXED_MONTH)
    const stats = Analysis.dishStats(dishes, monthly, FIXED_MONTH)
    const dishReport = {
      count: dishes.length,
      revenue: fmt(summary.revenue),
      gross: fmt(summary.gross),
      marginRate: summary.marginRate,
      top3: stats.slice(0, 3).map(x => ({ name: x.name, gross: fmt(x.gross), margin: x.marginRate }))
    }

    // 3. 建店报表
    const setup = wx.getStorageSync(SETUP_KEY) || {}
    const rentTotal = num(setup.rentMonth) * num(setup.rentPeriod)
    const buildCost = rentTotal + num(setup.deposit) + num(setup.transfer) + num(setup.franchise)
      + num(setup.decoration) + num(setup.equipment) + num(setup.material)
    const staffCost = num(setup.staffCount) * num(setup.staffWage)
    const rentMonthly = num(setup.rentPeriod) ? rentTotal / num(setup.rentPeriod) : 0
    const monthlyFixed = staffCost + rentMonthly + num(setup.utility)
    const dailyFixed = monthlyFixed / 30
    const mr = num(setup.marginRate) / 100
    const setupReport = {
      area: setup.area || '-',
      buildCost: fmt(buildCost),
      monthlyFixed: fmt(monthlyFixed),
      dailyFixed: fmt(dailyFixed),
      dailyBreakEven: fmt(mr ? dailyFixed / mr : 0),
      monthlyBreakEven: fmt(mr ? monthlyFixed / mr : 0),
      marginRate: setup.marginRate || '-'
    }

    // 4. 套餐报表
    const combos = Store.getCombos().map(c => {
      const totalPrice = (c.items || []).reduce((s, x) => s + num(x.price) * num(x.qty), 0)
      const totalCost = (c.items || []).reduce((s, x) => s + num(x.cost) * num(x.qty), 0)
      return {
        id: c.id,
        name: c.name,
        people: c.people,
        count: (c.items || []).length,
        totalPrice: fmt(totalPrice),
        setPrice: fmt(c.setPrice),
        marginRate: totalPrice ? r2((totalPrice - totalCost) / totalPrice * 100) + '%' : '-'
      }
    })

    this.setData({
      storeName,
      storeIcon,
      storeAddress,
      dishReport,
      setupReport,
      combos
    })
  },

  // 分享给微信好友（同时静默推送数据到云端）
  onShareAppMessage() {
    this.pushCloud()
    return {
      title: `建店模拟助手（勇哥学生）｜${this.data.storeName}数据报表`,
      path: '/pages/index/index?readonly=1',
      imageUrl: ''
    }
  },

  // 分享时同步推送到云端（异步、失败静默，不打断分享）
  pushCloud() {
    if (this._pushing) return
    this._pushing = true
    Cloud.backup().then(() => {
      this._pushing = false
    }).catch(() => {
      this._pushing = false
    })
  },

  goDishes() {
    wx.switchTab({ url: '/pages/dishes/dishes' })
  },
  goSetup() {
    wx.switchTab({ url: '/pages/trend/trend' })
  },
  goAnalysis() {
    wx.switchTab({ url: '/pages/analysis/analysis' })
  }
})
