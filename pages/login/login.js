// pages/login/login.js
// 微信账号绑定页：选头像（chooseAvatar）+ 填昵称（nickname 输入能力）+ wx.login 换取登录态
const STORAGE_KEY = 'bbq_user'

Page({
  data: {
    avatarUrl: '',
    nickname: '',
    binding: false,
    isBound: false,
    existing: null
  },

  onLoad() {
    const user = getApp().globalData.user
    if (user) {
      this.setData({
        isBound: true,
        existing: user,
        avatarUrl: user.avatarUrl || '',
        nickname: user.nickname || ''
      })
    }
  },

  // 微信头像选择回调（open-type="chooseAvatar"）
  onChooseAvatar(e) {
    this.setData({ avatarUrl: e.detail.avatarUrl })
  },

  // 微信昵称输入（input type="nickname" 会唤起微信昵称联想）
  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value })
  },

  // 绑定微信账号
  onBindTap() {
    const { avatarUrl, nickname } = this.data
    if (!avatarUrl) {
      wx.showToast({ title: '请先选择微信头像', icon: 'none' })
      return
    }
    if (!nickname) {
      wx.showToast({ title: '请填写微信昵称', icon: 'none' })
      return
    }
    if (this.data.binding) return
    this.setData({ binding: true })

    wx.login({
      success: (res) => {
        if (!res.code) {
          this.setData({ binding: false })
          wx.showToast({ title: '登录失败，请重试', icon: 'none' })
          return
        }
        // 真实项目中：把 code 发送到你的后端，由后端调用 code2session
        // 换取 openid / session_key 后返回，再把 openid 与本账号绑定。
        // 此处本地演示：用 code 前 10 位模拟生成 userKey，避免敏感信息。
        const user = {
          openid: 'wx_user_' + res.code.slice(0, 10),
          nickname,
          avatarUrl,
          bindTime: formatTime(new Date())
        }
        wx.setStorageSync(STORAGE_KEY, user)
        getApp().globalData.user = user

        this.setData({ binding: false, isBound: true, existing: user })
        getApp().globalData.skipAutoBind = false
        wx.showToast({ title: '绑定成功', icon: 'success' })
        setTimeout(() => {
          // 从哪进来回哪去：有上级页面则返回（首页/我的），否则回首页
          const pages = getCurrentPages()
          if (pages.length > 1) wx.navigateBack()
          else wx.switchTab({ url: '/pages/index/index' })
        }, 600)
      },
      fail: () => {
        this.setData({ binding: false })
        wx.showToast({ title: '微信登录失败', icon: 'none' })
      }
    })
  },

  // 暂不绑定：本次运行不再自动弹绑定页，返回上一页继续浏览
  onSkipTap() {
    getApp().globalData.skipAutoBind = true
    wx.navigateBack()
  }
})

function formatTime(d) {
  const p = n => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
