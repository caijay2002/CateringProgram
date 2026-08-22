// utils/combo.js
// 套餐搭配算法：根据 销量 / 毛利率 / 克重 / 出餐速度 组合套餐，并计算定价与抽成。

const Analysis = require('./analysis.js')

const r2 = n => Math.round(n * 100) / 100

// 人数档位配置：目标克重（一人食量基准 500g）与最多配菜数
const PEOPLE_CONFIG = {
  1: { name: '单人餐', targetGrams: 500,  maxItems: 4 },
  2: { name: '双人餐', targetGrams: 1000, maxItems: 6 },
  4: { name: '四人餐', targetGrams: 1800, maxItems: 8 },
  6: { name: '六人餐', targetGrams: 2600, maxItems: 10 }
}

/**
 * 组合套餐：从当前店铺菜品中按评分挑选
 * 评分 = 销量归一化×40% + 毛利率×30% + 出餐速度归一化×30% + 随机扰动
 * @returns {{items, totalPrice, totalCost, totalGrams, targetGrams, marginRate}}
 */
function generateCombo(dishes, monthly, month, people) {
  const cfg = PEOPLE_CONFIG[people] || PEOPLE_CONFIG[1]
  const stats = Analysis.dishStats(dishes, monthly, month)
  const maxSales = Math.max(...stats.map(s => s.sales)) || 1
  const maxSpeed = Math.max(...stats.map(s => s.speed || 20)) || 1

  const candidates = stats.map(s => {
    const score =
      (s.sales / maxSales) * 0.4 +                                    // 销量：人气优先
      (s.marginRate / 100) * 0.3 +                                    // 毛利率：保证利润
      (1 - (s.speed || 20) / maxSpeed) * 0.3 +                        // 出餐速度：快的优先
      (Math.random() - 0.5) * 0.08                                    // 随机扰动：重新组合有变化
    return { ...s, score }
  }).sort((a, b) => b.score - a.score)

  const picked = []
  let totalGrams = 0
  const minItems = cfg.maxItems - 2 // 克重达标即可截断的最少道数
  for (const c of candidates) {
    // 克重达标且道数足够时截断；大克重菜（面/炖菜）不会超配太多
    if (picked.length >= minItems && totalGrams >= cfg.targetGrams) break
    if (picked.length >= cfg.maxItems + 6) break
    if (!c.grams || c.grams <= 0) continue
    picked.push(c)
    totalGrams += c.grams
  }

  const totalPrice = picked.reduce((s, x) => s + x.price, 0)
  const totalCost = picked.reduce((s, x) => s + x.cost, 0)

  return {
    items: picked,
    totalGrams,
    targetGrams: cfg.targetGrams,
    totalPrice: r2(totalPrice),
    totalCost: r2(totalCost),
    marginRate: totalPrice ? r2((totalPrice - totalCost) / totalPrice * 100) : 0
  }
}

/**
 * 套餐定价与抽成计算
 * @param {object} combo generateCombo 的返回值
 * @param {number} setPrice 手动输入的套餐售价
 * @param {number} commissionRate 平台抽成比例（%）
 */
function calcPricing(combo, setPrice, commissionRate) {
  const price = Number(setPrice) || 0
  const cr = Number(commissionRate) || 0
  const commission = r2(price * cr / 100)
  const netIncome = r2(price - commission)
  return {
    setPrice: r2(price),
    discountRate: combo.totalPrice ? r2(price / combo.totalPrice * 100) : 0,
    discount: r2(combo.totalPrice - price),
    commission,
    netIncome,
    finalMarginRate: netIncome ? r2((netIncome - combo.totalCost) / netIncome * 100) : 0
  }
}

module.exports = { PEOPLE_CONFIG, generateCombo, calcPricing }
