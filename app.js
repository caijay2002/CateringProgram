// app.js
const Data = require('./utils/data.js')
const Analysis = require('./utils/analysis.js')
const Store = require('./utils/store.js')
const Cloud = require('./utils/cloud.js')

const USER_KEY = 'bbq_user' // 微信绑定信息本地缓存键

App({
  onLaunch() {
    // 初始化本地数据（优先读缓存，首次写入模拟数据）
    Store.init()

    // 初始化云开发（未配置环境 ID 时静默跳过，不报错）
    Cloud.init()

    // 预计算一次分析结果，供各页面共享
    this.globalData = {
      dishes: Data.DISHES,
      monthly: Data.MONTHLY,
      months: Data.MONTHS,
      summary: Analysis.summarize(Data.DISHES, Data.MONTHLY),
      dishStats: Analysis.dishStats(Data.DISHES, Data.MONTHLY),
      suggestions: Analysis.suggest(Data.DISHES, Data.MONTHLY),
      // 微信账号绑定信息（本地缓存恢复）
      user: wx.getStorageSync(USER_KEY) || null,
      // 静默登录态：未绑定时自动获取的 code（可发送后端换 openid）
      pendingCode: null,
      // 会话内"已跳过绑定"标记：本次运行不再自动弹绑定页（冷启动重置）
      skipAutoBind: false,
      // 只读预览模式：通过分享进入时置 true（隐藏全部修改入口与"我的"页）
      readonly: false
    }

    // 打开系统自动获取微信账号：未绑定时先静默登录（wx.login 拿 code）
    if (!this.globalData.user) {
      wx.login({
        success: (res) => {
          if (res.code) this.globalData.pendingCode = res.code
        },
        fail: () => {}
      })
    }
  },

  // 绑定微信账号：写入缓存 + 全局状态
  bindWechatUser(user) {
    wx.setStorageSync(USER_KEY, user)
    this.globalData.user = user
  },

  // 解绑微信账号：清除缓存 + 全局状态
  unbindWechatUser() {
    wx.removeStorageSync(USER_KEY)
    this.globalData.user = null
  }
})

