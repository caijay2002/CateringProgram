// components/readonly-tabbar/index.js
// 只读模式专用底部导航：4 个查看 tab（不含"我的"），点击用 switchTab 切换
Component({
  properties: {
    // 当前激活 tab：report / setup / dishes / combo
    active: { type: String, value: '' }
  },

  data: {
    tabs: [
      { key: 'report', name: '数据报表', icon: '📊', path: '/pages/index/index' },
      { key: 'setup',  name: '建店小白', icon: '🏗️', path: '/pages/trend/trend' },
      { key: 'dishes', name: '菜品列表', icon: '🍢', path: '/pages/dishes/dishes' },
      { key: 'combo',  name: '套餐搭配', icon: '🍱', path: '/pages/analysis/analysis' }
    ]
  },

  methods: {
    onTap(e) {
      const key = e.currentTarget.dataset.key
      const path = e.currentTarget.dataset.path
      if (key === this.data.active) return
      wx.switchTab({ url: path })
    }
  }
})
