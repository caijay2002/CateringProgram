// utils/templates.js
// 店铺类型模板库：每种店铺类型一套菜品数据 + 月度销量生成参数。
// 数据结构与 utils/data.js 的烧烤模板一致（cost/price/unit/netWeight/grams/speed），
// speed = 出餐速度（分钟）；月度销量由 baseSales + orderSize + SEASON 确定性生成。

const Data = require('./data.js')

const MONTHS = Data.MONTHS
const DEFAULT_MONTH = '2026-07'
const SEASON = { '2026-02': 0.72, '2026-03': 0.85, '2026-04': 0.92, '2026-05': 1.00, '2026-06': 1.14, '2026-07': 1.26 }

// 确定性伪随机（保证每次运行数据一致）
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

// 按模板参数生成 6 个月销量记录
function buildMonthly(dishes, baseSales, orderSize) {
  const list = []
  MONTHS.forEach((month, mi) => {
    const rand = mulberry32(1000 + mi * 97)
    dishes.forEach(d => {
      const wave = 0.9 + rand() * 0.2 // ±10% 波动
      const sales = Math.round((baseSales[d.id] || 100) * SEASON[month] * wave)
      const orders = Math.round(sales / (orderSize[d.id] || 2))
      list.push({ month, name: d.name, id: d.id, sales, orders })
    })
  })
  return list
}

// ---------- 模板定义 ----------
const TEMPLATES = {
  // 1. 烧烤店（沿用初始模拟数据）
  bbq: {
    name: '烧烤店', icon: '🔥', desc: '烤串·海鲜·烤蔬菜',
    dishes: Data.DISHES,
    monthly: Data.MONTHLY
  },

  // 2. 面馆
  noodle: {
    name: '面馆', icon: '🍜', desc: '汤面·拌面·小吃',
    dishes: [
      { id: 'nd01', name: '牛肉拉面', category: '汤面类', cost: 10.00, price: 15.00, unit: '碗', netWeight: '1碗/450g', grams: 450, speed: 5 },
      { id: 'nd02', name: '炸酱面',   category: '拌面类', cost: 8.00,  price: 13.00, unit: '碗', netWeight: '1碗/400g', grams: 400, speed: 4 },
      { id: 'nd03', name: '刀削面',   category: '汤面类', cost: 9.00,  price: 14.00, unit: '碗', netWeight: '1碗/450g', grams: 450, speed: 6 },
      { id: 'nd04', name: '凉面',     category: '拌面类', cost: 6.00,  price: 10.00, unit: '碗', netWeight: '1碗/350g', grams: 350, speed: 3 },
      { id: 'nd05', name: '阳春面',   category: '汤面类', cost: 5.00,  price: 8.00,  unit: '碗', netWeight: '1碗/400g', grams: 400, speed: 4 },
      { id: 'nd06', name: '酸辣粉',   category: '汤粉类', cost: 7.00,  price: 11.00, unit: '碗', netWeight: '1碗/380g', grams: 380, speed: 5 },
      { id: 'nd07', name: '卤蛋',     category: '小吃类', cost: 1.50,  price: 3.00,  unit: '个', netWeight: '1个/60g',  grams: 60,  speed: 1 },
      { id: 'nd08', name: '凉拌黄瓜', category: '凉菜类', cost: 3.00,  price: 8.00,  unit: '份', netWeight: '1份/200g', grams: 200, speed: 3 },
      { id: 'nd09', name: '豆浆',     category: '饮品类', cost: 1.50,  price: 4.00,  unit: '杯', netWeight: '1杯/300ml', grams: 300, speed: 1 }
    ],
    baseSales: { nd01: 850, nd02: 600, nd03: 480, nd04: 520, nd05: 400, nd06: 550, nd07: 420, nd08: 260, nd09: 380 },
    orderSize: { nd01: 1, nd02: 1, nd03: 1, nd04: 1, nd05: 1, nd06: 1, nd07: 1.2, nd08: 1, nd09: 1 }
  },

  // 3. 东北菜
  dongbei: {
    name: '东北菜', icon: '🥘', desc: '炖菜·热炒·凉菜',
    dishes: [
      { id: 'db01', name: '锅包肉',     category: '热菜类', cost: 12.00, price: 32.00, unit: '份', netWeight: '1份/350g', grams: 350, speed: 12 },
      { id: 'db02', name: '地三鲜',     category: '热菜类', cost: 6.00,  price: 18.00, unit: '份', netWeight: '1份/400g', grams: 400, speed: 10 },
      { id: 'db03', name: '小鸡炖蘑菇', category: '炖菜类', cost: 15.00, price: 38.00, unit: '份', netWeight: '1份/600g', grams: 600, speed: 20 },
      { id: 'db04', name: '酸菜炖白肉', category: '炖菜类', cost: 12.00, price: 30.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 18 },
      { id: 'db05', name: '酱骨架',     category: '热菜类', cost: 10.00, price: 28.00, unit: '份', netWeight: '1份/450g', grams: 450, speed: 15 },
      { id: 'db06', name: '猪肉炖粉条', category: '炖菜类', cost: 10.00, price: 26.00, unit: '份', netWeight: '1份/500g', grams: 500, speed: 18 },
      { id: 'db07', name: '东北大拉皮', category: '凉菜类', cost: 4.00,  price: 12.00, unit: '份', netWeight: '1份/250g', grams: 250, speed: 5 },
      { id: 'db08', name: '拍黄瓜',     category: '凉菜类', cost: 3.00,  price: 9.00,  unit: '份', netWeight: '1份/220g', grams: 220, speed: 4 },
      { id: 'db09', name: '米饭',       category: '主食类', cost: 1.00,  price: 2.00,  unit: '碗', netWeight: '1碗/200g', grams: 200, speed: 2 }
    ],
    baseSales: { db01: 620, db02: 540, db03: 380, db04: 420, db05: 460, db06: 400, db07: 480, db08: 360, db09: 700 },
    orderSize: { db01: 1.8, db02: 1.8, db03: 2, db04: 2, db05: 1.6, db06: 2, db07: 1.5, db08: 1.5, db09: 1 }
  },

  // 4. 日料
  japanese: {
    name: '日料', icon: '🍣', desc: '刺身·寿司·炸物',
    dishes: [
      { id: 'jp01', name: '三文鱼刺身', category: '刺身类', cost: 25.00, price: 58.00, unit: '份', netWeight: '1份/200g', grams: 200, speed: 8 },
      { id: 'jp02', name: '寿司拼盘',   category: '寿司类', cost: 15.00, price: 45.00, unit: '份', netWeight: '1份/350g', grams: 350, speed: 10 },
      { id: 'jp03', name: '鳗鱼饭',     category: '主食类', cost: 18.00, price: 42.00, unit: '份', netWeight: '1份/500g', grams: 500, speed: 8 },
      { id: 'jp04', name: '天妇罗',     category: '炸物类', cost: 12.00, price: 32.00, unit: '份', netWeight: '1份/250g', grams: 250, speed: 12 },
      { id: 'jp05', name: '味增汤',     category: '汤品类', cost: 3.00,  price: 10.00, unit: '碗', netWeight: '1碗/250ml', grams: 250, speed: 5 },
      { id: 'jp06', name: '茶碗蒸',     category: '蒸物类', cost: 4.00,  price: 12.00, unit: '份', netWeight: '1份/180g', grams: 180, speed: 8 },
      { id: 'jp07', name: '章鱼小丸子', category: '小吃类', cost: 8.00,  price: 20.00, unit: '份', netWeight: '1份/220g', grams: 220, speed: 10 },
      { id: 'jp08', name: '日式炸鸡块', category: '炸物类', cost: 10.00, price: 24.00, unit: '份', netWeight: '1份/260g', grams: 260, speed: 12 },
      { id: 'jp09', name: '抹茶冰淇淋', category: '甜品',   cost: 3.00,  price: 9.00,  unit: '份', netWeight: '1份/120g', grams: 120, speed: 3 }
    ],
    baseSales: { jp01: 300, jp02: 420, jp03: 260, jp04: 340, jp05: 380, jp06: 300, jp07: 460, jp08: 360, jp09: 280 },
    orderSize: { jp01: 1.2, jp02: 1.2, jp03: 1, jp04: 1.3, jp05: 1, jp06: 1, jp07: 1.4, jp08: 1.4, jp09: 1 }
  },

  // 5. 中式快餐
  fastfood: {
    name: '中式快餐', icon: '🍱', desc: '盖浇饭·小炒·例汤',
    dishes: [
      { id: 'cf01', name: '宫保鸡丁饭', category: '套餐类', cost: 8.00,  price: 18.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 6 },
      { id: 'cf02', name: '鱼香肉丝饭', category: '套餐类', cost: 8.00,  price: 18.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 6 },
      { id: 'cf03', name: '麻婆豆腐饭', category: '套餐类', cost: 6.00,  price: 14.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 5 },
      { id: 'cf04', name: '番茄炒蛋饭', category: '套餐类', cost: 6.00,  price: 13.00, unit: '份', netWeight: '1份/500g', grams: 500, speed: 5 },
      { id: 'cf05', name: '红烧肉饭',   category: '套餐类', cost: 10.00, price: 22.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 8 },
      { id: 'cf06', name: '回锅肉饭',   category: '套餐类', cost: 9.00,  price: 20.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 7 },
      { id: 'cf07', name: '蛋炒饭',     category: '单点类', cost: 3.50,  price: 9.00,  unit: '份', netWeight: '1份/450g', grams: 450, speed: 4 },
      { id: 'cf08', name: '例汤',       category: '汤品类', cost: 2.00,  price: 5.00,  unit: '碗', netWeight: '1碗/300ml', grams: 300, speed: 3 },
      { id: 'cf09', name: '卤蛋',       category: '小吃类', cost: 1.50,  price: 3.00,  unit: '个', netWeight: '1个/60g',  grams: 60,  speed: 1 }
    ],
    baseSales: { cf01: 720, cf02: 680, cf03: 600, cf04: 580, cf05: 460, cf06: 500, cf07: 560, cf08: 480, cf09: 420 },
    orderSize: { cf01: 1, cf02: 1, cf03: 1, cf04: 1, cf05: 1, cf06: 1, cf07: 1, cf08: 1, cf09: 1 }
  },

  // 6. 猪脚饭
  pigfeet: {
    name: '猪脚饭', icon: '🍖', desc: '猪脚饭·烧腊·配菜',
    dishes: [
      { id: 'pf01', name: '猪脚饭',   category: '招牌类', cost: 8.00,  price: 18.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 3 },
      { id: 'pf02', name: '叉烧饭',   category: '烧腊类', cost: 9.00,  price: 20.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 3 },
      { id: 'pf03', name: '烧鸭饭',   category: '烧腊类', cost: 10.00, price: 22.00, unit: '份', netWeight: '1份/550g', grams: 550, speed: 4 },
      { id: 'pf04', name: '卤蛋',     category: '配菜类', cost: 1.50,  price: 3.00,  unit: '个', netWeight: '1个/60g',  grams: 60,  speed: 1 },
      { id: 'pf05', name: '卤豆腐',   category: '配菜类', cost: 2.00,  price: 5.00,  unit: '份', netWeight: '1份/150g', grams: 150, speed: 1 },
      { id: 'pf06', name: '白灼时蔬', category: '配菜类', cost: 2.50,  price: 6.00,  unit: '份', netWeight: '1份/250g', grams: 250, speed: 3 },
      { id: 'pf07', name: '例汤',     category: '汤品类', cost: 2.00,  price: 5.00,  unit: '碗', netWeight: '1碗/300ml', grams: 300, speed: 2 },
      { id: 'pf08', name: '酸梅汤',   category: '饮品类', cost: 2.50,  price: 6.00,  unit: '杯', netWeight: '1杯/350ml', grams: 350, speed: 1 }
    ],
    baseSales: { pf01: 800, pf02: 520, pf03: 460, pf04: 500, pf05: 380, pf06: 340, pf07: 420, pf08: 360 },
    orderSize: { pf01: 1, pf02: 1, pf03: 1, pf04: 1.2, pf05: 1.2, pf06: 1.2, pf07: 1, pf08: 1 }
  },

  // 7. 包子铺
  baozi: {
    name: '包子铺', icon: '🥟', desc: '包子·馒头·粥品',
    dishes: [
      { id: 'bz01', name: '鲜肉包', category: '包子类', cost: 1.20, price: 3.00,  unit: '个', netWeight: '1个/80g',  grams: 80,  speed: 2 },
      { id: 'bz02', name: '酱肉包', category: '包子类', cost: 1.50, price: 3.50,  unit: '个', netWeight: '1个/85g',  grams: 85,  speed: 2 },
      { id: 'bz03', name: '菜包',   category: '包子类', cost: 1.00, price: 2.50,  unit: '个', netWeight: '1个/80g',  grams: 80,  speed: 2 },
      { id: 'bz04', name: '豆沙包', category: '包子类', cost: 1.00, price: 2.50,  unit: '个', netWeight: '1个/80g',  grams: 80,  speed: 2 },
      { id: 'bz05', name: '馒头',   category: '馒头类', cost: 0.50, price: 1.50,  unit: '个', netWeight: '1个/100g', grams: 100, speed: 1 },
      { id: 'bz06', name: '花卷',   category: '馒头类', cost: 0.80, price: 2.00,  unit: '个', netWeight: '1个/90g',  grams: 90,  speed: 1 },
      { id: 'bz07', name: '小米粥', category: '粥品类', cost: 1.50, price: 4.00,  unit: '碗', netWeight: '1碗/350ml', grams: 350, speed: 3 },
      { id: 'bz08', name: '豆浆',   category: '饮品类', cost: 1.50, price: 4.00,  unit: '杯', netWeight: '1杯/300ml', grams: 300, speed: 1 }
    ],
    baseSales: { bz01: 1200, bz02: 800, bz03: 700, bz04: 500, bz05: 600, bz06: 450, bz07: 550, bz08: 500 },
    orderSize: { bz01: 3, bz02: 3, bz03: 3, bz04: 3, bz05: 4, bz06: 4, bz07: 1, bz08: 1 }
  },

  // 8. 烤鱼
  grilledfish: {
    name: '烤鱼', icon: '🐟', desc: '烤鱼·配菜·烧烤',
    dishes: [
      { id: 'gf01', name: '烤鱼（草鱼）', category: '主菜类', cost: 25.00, price: 68.00, unit: '条', netWeight: '1条/1200g', grams: 1200, speed: 25 },
      { id: 'gf02', name: '烤鱼（黑鱼）', category: '主菜类', cost: 35.00, price: 88.00, unit: '条', netWeight: '1条/1200g', grams: 1200, speed: 25 },
      { id: 'gf03', name: '配菜拼盘',     category: '配菜类', cost: 5.00,  price: 15.00, unit: '份', netWeight: '1份/300g', grams: 300, speed: 3 },
      { id: 'gf04', name: '烤茄子',       category: '烧烤类', cost: 1.50,  price: 8.00,  unit: '个', netWeight: '1个/250g', grams: 250, speed: 10 },
      { id: 'gf05', name: '烤金针菇',     category: '烧烤类', cost: 2.00,  price: 8.00,  unit: '份', netWeight: '1份/200g', grams: 200, speed: 8 },
      { id: 'gf06', name: '凉拌黄瓜',     category: '凉菜类', cost: 3.00,  price: 9.00,  unit: '份', netWeight: '1份/220g', grams: 220, speed: 4 },
      { id: 'gf07', name: '米饭',         category: '主食类', cost: 1.00,  price: 2.00,  unit: '碗', netWeight: '1碗/200g', grams: 200, speed: 2 },
      { id: 'gf08', name: '酸梅汤',       category: '饮品类', cost: 3.00,  price: 8.00,  unit: '杯', netWeight: '1杯/350ml', grams: 350, speed: 1 }
    ],
    baseSales: { gf01: 320, gf02: 260, gf03: 420, gf04: 360, gf05: 300, gf06: 340, gf07: 500, gf08: 400 },
    orderSize: { gf01: 3, gf02: 3, gf03: 2, gf04: 2, gf05: 2, gf06: 1.5, gf07: 1, gf08: 1 }
  }
}

// 为未提供 monthly 的模板生成月度销量
Object.keys(TEMPLATES).forEach(t => {
  if (!TEMPLATES[t].monthly) {
    TEMPLATES[t].monthly = buildMonthly(TEMPLATES[t].dishes, TEMPLATES[t].baseSales, TEMPLATES[t].orderSize)
  }
})

// 店铺类型列表（供"我的"页选择）
const TYPE_LIST = Object.keys(TEMPLATES).map(t => ({
  type: t,
  name: TEMPLATES[t].name,
  icon: TEMPLATES[t].icon,
  desc: TEMPLATES[t].desc
}))

module.exports = { TEMPLATES, TYPE_LIST, MONTHS, DEFAULT_MONTH }
