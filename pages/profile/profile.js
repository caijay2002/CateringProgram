// pages/profile/profile.js
// 我的页：微信绑定信息 / 店铺类型切换与新增 / 云端备份 / 关于
const Templates = require('../../utils/templates.js')
const Store = require('../../utils/store.js')
const Cloud = require('../../utils/cloud.js')

const APP_NAME = '建店模拟助手（勇哥学生）'
const APP_VERSION = 'v1.1.0'

Page({
  data: {
    user: null,
    storeTypes: [],
    currentType: '',
    appVersion: APP_NAME + ' ' + APP_VERSION,
    // 新增店铺类型弹层
    showTypeForm: false,
    typeForm: { name: '', address: '' },
    customTypes: [],
    // 切换确认弹层
    showTypeConfirm: false,
    confirmForm: { type: '', name: '', icon: '', address: '' },
    // 云端备份
    cloudEnv: '',
    cloudLast: '',
    cloudBusy: false
  },

  onLoad() {
    this.buildStoreTypes()
  },

  onShow() {
    this.buildStoreTypes()
    this.setData({
      user: getApp().globalData.user,
      cloudEnv: (wx.getStorageSync('bbq_cloud_env') || '').trim() || Cloud.DEFAULT_ENV,
      cloudLast: wx.getStorageSync('bbq_cloud_last') || ''
    })
  },

  // 合并模板类型 + 自定义类型
  buildStoreTypes() {
    const customs = Store.getCustomTypes()
    const storeTypes = Templates.TYPE_LIST.concat(
      customs.map(c => ({
        type: c.id,
        name: c.name,
        icon: '🏪',
        desc: c.address ? c.address : '自定义店铺'
      }))
    )
    this.setData({
      storeTypes,
      customTypes: customs,
      currentType: Store.getStoreType()
    })
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  // 切换店铺类型：弹出确认面板（含店铺类型名 + 店铺地址确认/修改）
  onTypeTap(e) {
    const type = e.currentTarget.dataset.type
    if (type === this.data.currentType) return
    let name = ''
    let icon = ''
    const tpl = Templates.TEMPLATES[type]
    if (tpl) {
      name = tpl.name
      icon = tpl.icon
    } else {
      const c = this.data.customTypes.find(x => x.id === type)
      if (c) {
        name = c.name
        icon = '🏪'
      }
    }
    if (!name) return
    this.setData({
      showTypeConfirm: true,
      confirmForm: { type, name, icon, address: Store.getTypeAddress(type) }
    })
  },

  // 确认弹层操作
  onConfirmCancel() {
    this.setData({ showTypeConfirm: false })
  },

  onConfirmAddressInput(e) {
    this.setData({ 'confirmForm.address': e.detail.value })
  },

  // 确认弹层内定位获取地址
  onLocateConfirm() {
    wx.chooseLocation({
      success: (res) => {
        const addr = res.address || res.name || ''
        if (addr) this.setData({ 'confirmForm.address': addr })
      },
      fail: (err) => {
        const msg = (err && err.errMsg) || ''
        if (msg.indexOf('auth deny') >= 0 || msg.indexOf('auth denied') >= 0) {
          wx.showToast({ title: '请在设置中授权定位', icon: 'none' })
        } else if (msg.indexOf('cancel') < 0) {
          wx.showToast({ title: '定位失败，可手动输入', icon: 'none' })
        }
      }
    })
  },

  // 确认切换：保存地址并切换店铺类型
  onTypeConfirmSubmit() {
    const { type, name, address } = this.data.confirmForm
    Store.setTypeAddress(type, address)
    Store.setStoreType(type)
    this.setData({ showTypeConfirm: false, currentType: type })
    this.buildStoreTypes()
    wx.showToast({ title: `已切换至${name}`, icon: 'success' })
  },

  /* ============ 新增店铺类型 ============ */

  onAddType() {
    this.setData({ showTypeForm: true, typeForm: { name: '', address: '' } })
  },
  onTypeFormCancel() {
    this.setData({ showTypeForm: false })
  },
  noop() {},

  onTypeNameInput(e) {
    this.setData({ 'typeForm.name': e.detail.value })
  },
  onTypeAddressInput(e) {
    this.setData({ 'typeForm.address': e.detail.value })
  },

  // 从定位中获取店铺地址（地图自动定位当前位置，确认后返回地址）
  onLocate() {
    wx.chooseLocation({
      success: (res) => {
        const addr = res.address || res.name || ''
        if (addr) this.setData({ 'typeForm.address': addr })
      },
      fail: (err) => {
        const msg = (err && err.errMsg) || ''
        if (msg.indexOf('auth deny') >= 0 || msg.indexOf('auth denied') >= 0) {
          wx.showToast({ title: '请在设置中授权定位', icon: 'none' })
        } else if (msg.indexOf('cancel') < 0) {
          wx.showToast({ title: '定位失败，可手动输入', icon: 'none' })
        }
      }
    })
  },

  onAddTypeSubmit() {
    const name = (this.data.typeForm.name || '').trim()
    if (!name) return wx.showToast({ title: '请输入店铺类型名称', icon: 'none' })
    const item = Store.addCustomType(name, (this.data.typeForm.address || '').trim())
    if (!item) return wx.showToast({ title: '该店铺类型已存在', icon: 'none' })

    this.setData({ showTypeForm: false, typeForm: { name: '', address: '' } })
    this.buildStoreTypes()
    wx.showToast({ title: '已新增店铺类型', icon: 'success' })
  },

  // 删除自定义店铺类型
  onDeleteCustomType(e) {
    const id = e.currentTarget.dataset.id
    const c = this.data.customTypes.find(x => x.id === id)
    wx.showModal({
      title: '删除店铺类型',
      content: `确定删除「${c ? c.name : '该类型'}」吗？其本地数据将保留，仅移除类型入口。`,
      confirmText: '删除',
      confirmColor: '#D64545',
      success: (res) => {
        if (!res.confirm) return
        Store.deleteCustomType(id)
        this.buildStoreTypes()
        wx.showToast({ title: '已删除', icon: 'success' })
      }
    })
  },

  onUnbind() {
    wx.showModal({
      title: '确认解绑',
      content: '解绑后本机将清除账号信息，需重新授权绑定，确定继续吗？',
      confirmText: '确认解绑',
      confirmColor: '#D64545',
      success: (res) => {
        if (!res.confirm) return
        getApp().unbindWechatUser()
        this.setData({ user: null })
        wx.showToast({ title: '已解绑', icon: 'success' })
      }
    })
  },

  /* ============ 云端备份 ============ */

  onCloudEnvInput(e) {
    const env = e.detail.value
    this.setData({ cloudEnv: env })
    wx.setStorageSync('bbq_cloud_env', env.trim())
  },

  // 上传本地数据到云端
  onCloudBackup() {
    if (this.data.cloudBusy) return
    const env = (this.data.cloudEnv || '').trim()
    if (!env) return wx.showToast({ title: '请先填写云环境 ID', icon: 'none' })

    this.setData({ cloudBusy: true })
    wx.showLoading({ title: '上传中...', mask: true })
    Cloud.backup().then(t => {
      wx.hideLoading()
      this.setData({ cloudBusy: false, cloudLast: t })
      wx.setStorageSync('bbq_cloud_last', t)
      wx.showToast({ title: '已上传云端', icon: 'success' })
    }).catch(e => {
      wx.hideLoading()
      this.setData({ cloudBusy: false })
      wx.showModal({
        title: '上传失败',
        content: e.message || '请检查云环境 ID 是否正确、云开发是否已开通',
        showCancel: false
      })
    })
  },

  // 从云端恢复数据到本地
  onCloudRestore() {
    if (this.data.cloudBusy) return
    const env = (this.data.cloudEnv || '').trim()
    if (!env) return wx.showToast({ title: '请先填写云环境 ID', icon: 'none' })

    wx.showModal({
      title: '从云端恢复',
      content: '将用云端备份覆盖本机数据，确定继续吗？',
      confirmText: '恢复',
      success: (res) => {
        if (!res.confirm) return
        this.setData({ cloudBusy: true })
        wx.showLoading({ title: '恢复中...', mask: true })
        Cloud.restore().then(count => {
          wx.hideLoading()
          this.setData({ cloudBusy: false })
          wx.showToast({ title: `已恢复 ${count} 项数据`, icon: 'success' })
        }).catch(e => {
          wx.hideLoading()
          this.setData({ cloudBusy: false })
          wx.showModal({
            title: '恢复失败',
            content: e.message || '云端可能暂无备份，请先上传',
            showCancel: false
          })
        })
      }
    })
  }
})
