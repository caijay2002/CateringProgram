// utils/cloud.js
// 云端数据同步（微信云开发 CloudBase）
// 把本地业务数据（bbq_* 缓存）打包上传到云数据库，或从云端恢复到本地。
// 使用前需在开发者工具开通云开发环境，并在"我的"页填写云环境 ID（bbq_cloud_env）。

const COLLECTION = 'bbq_user_data' // 云数据库集合
const DOC_ID = 'master'            // 单文档（同一微信用户跨设备可读写）
// 默认云环境 ID：发布到 GitHub 前请留空（防泄露）；本地使用请在「我的 → 云端备份」填写，或通过 bbq_cloud_env 本地缓存读取
const DEFAULT_ENV = ''

let db = null

/**
 * 初始化云开发（未配置环境时使用默认环境 ID，静默跳过不报错）
 * @returns {{ok:boolean, reason?:string}}
 */
function init() {
  const env = getEnv()
  if (!env) return { ok: false, reason: 'no-env' }
  if (!wx.cloud) return { ok: false, reason: 'no-cloud' }
  try {
    if (!db) {
      wx.cloud.init({ env, traceUser: true })
      db = wx.cloud.database()
    }
    return { ok: true }
  } catch (e) {
    return { ok: false, reason: e && e.message ? e.message : 'init-fail' }
  }
}

// 环境 ID：优先取本地配置，其次默认环境
function getEnv() {
  return (wx.getStorageSync('bbq_cloud_env') || '').trim() || DEFAULT_ENV
}

// 收集所有业务数据（bbq_ 前缀，排除绑定信息/环境配置/备份时间标记）
function collectAll() {
  const keys = wx.getStorageInfoSync().keys.filter(k =>
    k.indexOf('bbq_') === 0 &&
    k !== 'bbq_user' &&
    k !== 'bbq_cloud_env' &&
    k !== 'bbq_cloud_last'
  )
  const payload = {}
  keys.forEach(k => {
    const v = wx.getStorageSync(k)
    if (v !== '' && v !== null && v !== undefined) payload[k] = v
  })
  return payload
}

/** 上传本地数据到云端 @returns {Promise<string>} 上传时间 */
function backup() {
  const r = init()
  if (!r.ok) return Promise.reject(new Error(r.reason === 'no-env' ? '未配置云环境 ID' : '云开发不可用'))
  const payload = collectAll()
  return db.collection(COLLECTION).doc(DOC_ID).set({
    data: {
      payload,
      updateTime: Date.now()
    }
  }).then(() => formatTime(new Date()))
}

/** 从云端恢复数据到本地 @returns {Promise<number>} 恢复的字段数量 */
function restore() {
  const r = init()
  if (!r.ok) return Promise.reject(new Error(r.reason === 'no-env' ? '未配置云环境 ID' : '云开发不可用'))
  return db.collection(COLLECTION).doc(DOC_ID).get().then(res => {
    const payload = (res.data && res.data.payload) || {}
    const keys = Object.keys(payload)
    if (!keys.length) throw new Error('云端暂无备份数据')
    keys.forEach(k => wx.setStorageSync(k, payload[k]))
    return keys.length
  })
}

function formatTime(d) {
  const p = n => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

module.exports = { init, backup, restore, DEFAULT_ENV }
