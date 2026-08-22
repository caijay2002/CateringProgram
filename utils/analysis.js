// utils/analysis.js
// 选品分析核心逻辑：汇总统计 / 毛利率 / ABC 分类 / 选品建议

// 取整辅助
function round2(n) { return Math.round(n * 100) / 100 }

// 默认分析月份（最新月）
const DEFAULT_MONTH = '2026-07'

/**
 * 汇总指标（全店维度，按指定月份）
 */
function summarize(dishes, monthly, month = DEFAULT_MONTH) {
  const latest = monthly.filter(m => m.month === month)
  const latestByName = {}
  latest.forEach(m => { latestByName[m.name] = m })

  let revenue = 0, cost = 0, gross = 0, orders = 0, sales = 0
  dishes.forEach(d => {
    const m = latestByName[d.name]
    if (!m) return
    revenue += d.price * m.sales
    cost += d.cost * m.sales
    orders += m.orders
    sales += m.sales
  })
  gross = revenue - cost

  // 各月毛利（用于趋势）
  const monthGross = {}
  monthly.forEach(m => {
    const d = dishes.find(x => x.name === m.name)
    if (!d) return
    monthGross[m.month] = (monthGross[m.month] || 0) + (d.price - d.cost) * m.sales
  })
  const grossTrend = Object.keys(monthGross).sort().map(k => ({ month: k, gross: round2(monthGross[k]) }))

  return {
    month,
    revenue: round2(revenue),
    cost: round2(cost),
    gross: round2(gross),
    orders,
    sales,
    marginRate: revenue ? round2(gross / revenue * 100) : 0,
    grossTrend
  }
}

/**
 * 每个菜品的统计（按指定月份）
 * 含：gross(毛利贡献)、marginRate(毛利率)、avgPerOrder(平均每单份数)
 */
function dishStats(dishes, monthly, month = DEFAULT_MONTH) {
  const latest = monthly.filter(m => m.month === month)
  const mByName = {}
  latest.forEach(m => { mByName[m.name] = m })

  const stats = dishes.map(d => {
    const m = mByName[d.name] || { sales: 0, orders: 0 }
    const unitGross = round2(d.price - d.cost)
    const gross = round2(unitGross * m.sales)
    const marginRate = round2(unitGross / d.price * 100)
    return {
      ...d,
      unitGross,
      sales: m.sales,
      orders: m.orders,
      avgPerOrder: m.orders ? round2(m.sales / m.orders) : 0,
      gross,
      marginRate
    }
  })

  // 帕累托 ABC 分类：按毛利贡献从高到低累计，累计占比 <=80% 为 A，<=95% 为 B，其余 C
  const totalGross = stats.reduce((s, x) => s + x.gross, 0)
  const sorted = [...stats].sort((a, b) => b.gross - a.gross)
  let cum = 0
  sorted.forEach(x => {
    cum += x.gross
    const ratio = totalGross ? cum / totalGross : 0
    x.abc = ratio <= 0.8 ? 'A' : ratio <= 0.95 ? 'B' : 'C'
    x.cumRatio = round2(ratio * 100)
  })

  // 排序：毛利贡献降序
  stats.sort((a, b) => b.gross - a.gross)
  return stats
}

/**
 * 选品建议：基于四象限（销量 x 毛利率）+ ABC 分类
 * 象限阈值：销量取中位数，毛利率取中位数
 */
function suggest(dishes, monthly, month = DEFAULT_MONTH) {
  const stats = dishStats(dishes, monthly, month)
  const salesArr = stats.map(s => s.sales).sort((a, b) => a - b)
  const marginArr = stats.map(s => s.marginRate).sort((a, b) => a - b)
  const medSales = salesArr[Math.floor(salesArr.length / 2)]
  const medMargin = marginArr[Math.floor(marginArr.length / 2)]

  const items = stats.map(s => {
    const highSales = s.sales >= medSales
    const highMargin = s.marginRate >= medMargin
    let type, tag, advice
    if (highSales && highMargin) {
      type = 'star'; tag = '明星菜品'; advice = '销量与毛利双高，全店利润主力。建议稳定供应、保证出品质量，配合招牌推荐持续放大，可尝试小幅提价测试。'
    } else if (!highSales && highMargin) {
      type = 'potential'; tag = '潜力菜品'; advice = '毛利高但销量不足。建议通过套餐搭配、第二份半价、菜单位置置顶等方式引流，扩大出货量。'
    } else if (highSales && !highMargin) {
      type = 'traffic'; tag = '引流菜品'; advice = '销量大但毛利低，承担引流作用。注意供应商比价与损耗控制，避免成为利润黑洞。'
    } else {
      type = 'optimize'; tag = '优化菜品'; advice = '销量与毛利双低。建议优化做法或更换供应商降本，若无起色考虑下架，把档口让给高价值菜品。'
    }
    return { ...s, type, tag, advice }
  })

  const order = { star: 0, potential: 1, traffic: 2, optimize: 3 }
  items.sort((a, b) => order[a.type] - order[b.type] || b.gross - a.gross)

  const count = (t) => items.filter(i => i.type === t).length

  return {
    items,
    medSales,
    medMargin,
    starCount: count('star'),
    potentialCount: count('potential'),
    trafficCount: count('traffic'),
    optimizeCount: count('optimize')
  }
}

module.exports = { summarize, dishStats, suggest, DEFAULT_MONTH }
