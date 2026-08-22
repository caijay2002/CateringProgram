// utils/data.js
// 开店毛利分析 - 模拟数据
// 字段说明：
//   cost       单位成本（元）
//   price      单位售价（元）
//   unit       计量单位
//   netWeight  净重（展示用，点餐时展示给顾客，如 "10串/200g"）
//   grams      克重（不展示，仅新增/编辑时填写，数据分析用：计算一人能吃的分量）
//   MONTHLY: { month, name, sales(月销量/份), orders(单量/次) }

// ---------- 菜品基础信息 ----------
const DISHES = [
  { id: 'd01', name: '羊肉串',   category: '烤串类', cost: 0.90, price: 4.00, unit: '串', netWeight: '10串/200g', grams: 200, speed: 8 },
  { id: 'd02', name: '烤鸡翅',   category: '烤串类', cost: 2.50, price: 8.00, unit: '份', netWeight: '2只/150g',  grams: 150, speed: 10 },
  { id: 'd03', name: '烤生蚝',   category: '海鲜类', cost: 3.00, price: 10.00, unit: '只', netWeight: '6只/240g',  grams: 240, speed: 12 },
  { id: 'd04', name: '烤鱿鱼',   category: '海鲜类', cost: 4.00, price: 12.00, unit: '份', netWeight: '1条/300g',  grams: 300, speed: 12 },
  { id: 'd05', name: '烤五花肉', category: '烤串类', cost: 1.50, price: 5.00, unit: '串', netWeight: '10串/250g', grams: 250, speed: 8 },
  { id: 'd06', name: '烤茄子',   category: '蔬菜类', cost: 1.20, price: 6.00, unit: '份', netWeight: '1个/250g',  grams: 250, speed: 10 },
  { id: 'd07', name: '烤韭菜',   category: '蔬菜类', cost: 0.60, price: 4.00, unit: '份', netWeight: '1把/100g',  grams: 100, speed: 6 },
  { id: 'd08', name: '烤玉米',   category: '蔬菜类', cost: 1.00, price: 5.00, unit: '份', netWeight: '1根/200g',  grams: 200, speed: 10 },
  { id: 'd09', name: '烤香菇',   category: '蔬菜类', cost: 1.00, price: 4.00, unit: '份', netWeight: '4朵/120g',  grams: 120, speed: 8 },
  { id: 'd10', name: '烤豆腐',   category: '豆制品', cost: 0.80, price: 3.50, unit: '份', netWeight: '6块/180g',  grams: 180, speed: 8 },
  { id: 'd11', name: '烤面包片', category: '主食类', cost: 0.50, price: 3.00, unit: '份', netWeight: '2片/70g',   grams: 70, speed: 6 },
  { id: 'd12', name: '烤馒头片', category: '主食类', cost: 0.40, price: 2.50, unit: '份', netWeight: '4片/120g',  grams: 120, speed: 6 },
  { id: 'd13', name: '烤鸡胗',   category: '烤串类', cost: 1.80, price: 6.00, unit: '串', netWeight: '6串/120g',  grams: 120, speed: 10 },
  { id: 'd14', name: '烤羊腰',   category: '烤串类', cost: 6.00, price: 15.00, unit: '份', netWeight: '2个/150g',  grams: 150, speed: 15 },
  { id: 'd15', name: '烤扇贝',   category: '海鲜类', cost: 3.50, price: 9.00, unit: '只', netWeight: '6只/240g',  grams: 240, speed: 12 }
]

const CATEGORIES = ['全部', '烤串类', '海鲜类', '蔬菜类', '豆制品', '主食类']

// ---------- 月度销量数据（2026-02 ~ 2026-07，共 6 个月）----------
// 各菜品的月度基准销量（份），随后乘以季节系数
const BASE_SALES = {
  d01: 1500, d02: 900, d03: 650, d04: 460, d05: 720,
  d06: 560, d07: 490, d08: 390, d09: 310, d10: 360,
  d11: 270, d12: 210, d13: 300, d14: 185, d15: 215
}
// 每单平均份数（用于由销量推算单量）
const ORDER_SIZE = {
  d01: 3, d02: 2.4, d03: 2.6, d04: 2.2, d05: 2.4,
  d06: 2.1, d07: 2.1, d08: 1.9, d09: 2.0, d10: 2.0,
  d11: 2.0, d12: 2.0, d13: 2.1, d14: 2.0, d15: 2.1
}

// 月份季节系数：烧烤夏季旺
const MONTHS = ['2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07']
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

const MONTHLY = []
MONTHS.forEach((month, mi) => {
  const rand = mulberry32(1000 + mi * 97)
  DISHES.forEach(d => {
    const wave = 0.9 + rand() * 0.2            // ±10% 波动
    const sales = Math.round(BASE_SALES[d.id] * SEASON[month] * wave)
    const orders = Math.round(sales / ORDER_SIZE[d.id])
    MONTHLY.push({ month, name: d.name, id: d.id, sales, orders })
  })
})

module.exports = { DISHES, CATEGORIES, MONTHS, MONTHLY }
