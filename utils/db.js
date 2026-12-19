const DB_NAME = 'mistakebook'
const DB_PATH = '_doc/mistakebook.db'
const STORE_KEY = 'mb_mistakes'
const KNOWLEDGE_KEY = 'mb_knowledge'
const REVIEW_KEY = 'mb_reviews'

function dateStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}
function todayStr() { return dateStr(new Date()) }
function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return dateStr(d)
}

const isApp = () => {
  return typeof plus !== 'undefined' && plus.sqlite && plus.sqlite.openDatabase
}

let dbReady = null

function openDb() {
  return new Promise((resolve, reject) => {
    plus.sqlite.openDatabase({
      name: DB_NAME,
      path: DB_PATH,
      success: resolve,
      fail: reject
    })
  })
}

function exec(sql, params = []) {
  return new Promise((resolve, reject) => {
    plus.sqlite.executeSql({
      name: DB_NAME,
      sql,
      success: resolve,
      fail: reject
    })
  })
}

function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    plus.sqlite.selectSql({
      name: DB_NAME,
      sql,
      success: resolve,
      fail: reject
    })
  })
}

function esc(v) {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number') return String(v)
  return "'" + String(v).replace(/'/g, "''") + "'"
}

function parseCauses(v) {
  if (!v) return []
  if (Array.isArray(v)) return v
  try {
    const parsed = JSON.parse(v)
    return Array.isArray(parsed) ? parsed : []
  } catch (e) {
    return []
  }
}

function initSchema() {
  return exec(`CREATE TABLE IF NOT EXISTS mistakes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT NOT NULL,
    subject TEXT,
    qtype TEXT,
    knowledge TEXT,
    image TEXT,
    analysis TEXT,
    answer TEXT,
    explanation TEXT,
    causes TEXT,
    entry_date TEXT,
    confidence REAL DEFAULT 1,
    mastery INTEGER DEFAULT 0,
    created_at TEXT,
    updated_at TEXT
  )`).then(() => exec(`CREATE TABLE IF NOT EXISTS knowledge (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    subject TEXT,
    UNIQUE(name)
  )`)).then(() => exec(`CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mistake_id INTEGER,
    result TEXT,
    reviewed_at TEXT
  )`))
}

function migrate() {
  return new Promise(resolve => {
    plus.sqlite.executeSql({
      name: DB_NAME,
      sql: 'ALTER TABLE mistakes ADD COLUMN analysis TEXT',
      success: () => resolve(),
      fail: () => resolve()
    })
  }).then(() => new Promise(resolve => {
    plus.sqlite.executeSql({
      name: DB_NAME,
      sql: 'ALTER TABLE mistakes ADD COLUMN answer TEXT',
      success: () => resolve(),
      fail: () => resolve()
    })
  })).then(() => new Promise(resolve => {
    plus.sqlite.executeSql({
      name: DB_NAME,
      sql: 'ALTER TABLE mistakes ADD COLUMN explanation TEXT',
      success: () => resolve(),
      fail: () => resolve()
    })
  })).then(() => new Promise(resolve => {
    plus.sqlite.executeSql({
      name: DB_NAME,
      sql: 'ALTER TABLE mistakes ADD COLUMN entry_date TEXT',
      success: () => resolve(),
      fail: () => resolve()
    })
  })).then(() => new Promise(resolve => {
    plus.sqlite.executeSql({
      name: DB_NAME,
      sql: 'ALTER TABLE mistakes ADD COLUMN causes TEXT',
      success: () => resolve(),
      fail: () => resolve()
    })
  })).then(() => exec("UPDATE mistakes SET entry_date = substr(created_at, 1, 10) WHERE entry_date IS NULL OR entry_date = ''"))
}

function seed() {
  return query('SELECT COUNT(*) AS c FROM mistakes').then(res => {
    if (res && res[0] && res[0].c > 0) return
    const now = new Date().toISOString()
    const seeds = [
      ['已知函数 f(x)=x²-2x，求 f(x) 在区间 [0,3] 上的最小值。', '高等数学', '解答题', '函数,二次函数,最值', 0.96, 0, '最小值为 -1（当 x=1 时取得）', '配方得 f(x)=(x-1)²-1。抛物线开口向上，顶点 x=1 在区间 [0,3] 内，此时取最小值 -1。', daysAgo(0), [{ id: 1, type: '概念不清', content: '开始时没注意区间限制，直接把顶点当全局最小值，忽略了要先判断顶点是否在区间内。', created_at: now }]],
      ['一棵二叉树的前序遍历为 ABC，中序遍历为 BAC，写出它的后序遍历。', '数据结构', '解答题', '二叉树,遍历', 0.92, 1, 'BCA', '由前序遍历可知根结点为 A；中序遍历 BAC 中 A 左边是 B、右边是 C，因此后序遍历为先左子树 B、再右子树 C、最后根结点 A，即 BCA。', daysAgo(1), [{ id: 1, type: '思路卡壳', content: '一开始混淆了前序和中序的定位作用，应先用前序确定根，再用中序划分左右子树。', created_at: now }]],
      ['设二阶矩阵 A = [[1,2],[3,4]]，求行列式 |A|。', '线性代数', '解答题', '矩阵,行列式', 0.88, 0, '-2', '二阶行列式按 ad-bc 计算，1×4-2×3=4-6=-2。', daysAgo(3)],
      ['Ian 喜欢 photography，他 often takes photos。选出划线部分发音不同的一项。', '大学英语', '选择题', '语音,元音字母', 0.73, 0, 'B', '比较各选项划线部分的元音发音，photography 与 photos 中字母组合发音不同，注意词性变化引起的读音差异。', daysAgo(5)]
    ]
    let chain = Promise.resolve()
    seeds.forEach(s => {
      chain = chain.then(() => exec(`INSERT INTO mistakes
        (question,subject,qtype,knowledge,answer,explanation,causes,entry_date,confidence,mastery,created_at,updated_at)
        VALUES (${esc(s[0])},${esc(s[1])},${esc(s[2])},${esc(s[3])},${esc(s[6])},${esc(s[7])},${esc(JSON.stringify(s[9] || []))},${esc(s[8])},${s[4]},${s[5]},${esc(now)},${esc(now)})`))
    })
    return chain
  })
}

function webInit() {
  if (!uni.getStorageSync(STORE_KEY)) {
    const now = new Date().toISOString()
    const seeds = [
      { id: 1, question: '已知函数 f(x)=x²-2x，求 f(x) 在区间 [0,3] 上的最小值。', subject: '高等数学', qtype: '解答题', knowledge: ['函数', '二次函数', '最值'], image: '', analysis: '', answer: '最小值为 -1（当 x=1 时取得）', explanation: '配方得 f(x)=(x-1)²-1。抛物线开口向上，顶点 x=1 在区间 [0,3] 内，此时取最小值 -1。', causes: [{ id: 1, type: '概念不清', content: '开始时没注意区间限制，直接把顶点当全局最小值，忽略了要先判断顶点是否在区间内。', created_at: now }], confidence: 0.96, mastery: 0, entry_date: daysAgo(0), created_at: now, updated_at: now },
      { id: 2, question: '一棵二叉树的前序遍历为 ABC，中序遍历为 BAC，写出它的后序遍历。', subject: '数据结构', qtype: '解答题', knowledge: ['二叉树', '遍历'], image: '', analysis: '', answer: 'BCA', explanation: '由前序遍历可知根结点为 A；中序遍历 BAC 中 A 左边是 B、右边是 C，因此后序遍历为先左子树 B、再右子树 C、最后根结点 A，即 BCA。', causes: [{ id: 1, type: '思路卡壳', content: '一开始混淆了前序和中序的定位作用，应先用前序确定根，再用中序划分左右子树。', created_at: now }], confidence: 0.92, mastery: 1, entry_date: daysAgo(1), created_at: now, updated_at: now },
      { id: 3, question: '设二阶矩阵 A = [[1,2],[3,4]]，求行列式 |A|。', subject: '线性代数', qtype: '解答题', knowledge: ['矩阵', '行列式'], image: '', analysis: '', answer: '-2', explanation: '二阶行列式按 ad-bc 计算，1×4-2×3=4-6=-2。', confidence: 0.88, mastery: 0, entry_date: daysAgo(3), created_at: now, updated_at: now },
      { id: 4, question: 'Ian 喜欢 photography，他 often takes photos。选出划线部分发音不同的一项。', subject: '大学英语', qtype: '选择题', knowledge: ['语音', '元音字母'], image: '', analysis: '', answer: 'B', confidence: 0.73, mastery: 0, entry_date: daysAgo(5), created_at: now, updated_at: now }
    ]
    uni.setStorageSync(STORE_KEY, seeds)
    uni.setStorageSync(KNOWLEDGE_KEY, [
      { id: 1, name: '二次函数', subject: '高等数学' },
      { id: 2, name: '二叉树遍历', subject: '数据结构' },
      { id: 3, name: '行列式', subject: '线性代数' }
    ])
    uni.setStorageSync(REVIEW_KEY, [])
  }
}

function webList() {
  const list = uni.getStorageSync(STORE_KEY) || []
  return list.map(x => Object.assign({}, x, {
    entry_date: x.entry_date || (x.created_at ? String(x.created_at).slice(0, 10) : todayStr())
  }))
}

function webSave(list) {
  uni.setStorageSync(STORE_KEY, list)
}

function rowToItem(r) {
  return {
    id: r.id,
    question: r.question,
    subject: r.subject || '其他',
    qtype: r.qtype || '其他',
    knowledge: r.knowledge ? String(r.knowledge).split(',') : [],
    image: r.image || '',
    analysis: r.analysis || '',
    answer: r.answer || '',
    explanation: r.explanation || '',
    causes: parseCauses(r.causes),
    confidence: Number(r.confidence || 1),
    mastery: Number(r.mastery || 0),
    entry_date: r.entry_date || (r.created_at ? String(r.created_at).slice(0, 10) : todayStr()),
    created_at: r.created_at,
    updated_at: r.updated_at
  }
}

const db = {
  init() {
    if (dbReady) return dbReady
    if (!isApp()) {
      webInit()
      dbReady = Promise.resolve()
      return dbReady
    }
    dbReady = openDb()
      .then(initSchema)
      .then(migrate)
      .then(seed)
      .catch(err => {
        console.error('db init failed', err)
      })
    return dbReady
  },

  list() {
    if (!isApp()) return Promise.resolve(webList())
    return query('SELECT * FROM mistakes ORDER BY id DESC').then(rows => (rows || []).map(rowToItem))
  },

  byId(id) {
    if (!isApp()) {
      const item = webList().find(x => String(x.id) === String(id))
      return Promise.resolve(item || null)
    }
    return query(`SELECT * FROM mistakes WHERE id = ${Number(id)}`).then(rows => rows && rows[0] ? rowToItem(rows[0]) : null)
  },

  add(item) {
    const now = new Date().toISOString()
    const data = {
      question: item.question || '',
      subject: item.subject || '其他',
      qtype: item.qtype || '其他',
      knowledge: (item.knowledge || []).join(','),
      image: item.image || '',
      analysis: item.analysis || '',
      answer: item.answer || '',
      explanation: item.explanation || '',
      causes: Array.isArray(item.causes) ? item.causes : [],
      confidence: Number(item.confidence || 1),
      mastery: Number(item.mastery || 0),
      entry_date: item.entry_date || todayStr(),
      created_at: now,
      updated_at: now
    }
    if (!isApp()) {
      const list = webList()
      const id = list.length ? Math.max(...list.map(x => x.id)) + 1 : 1
      const record = Object.assign({}, data, { id, knowledge: data.knowledge ? data.knowledge.split(',') : [] })
      list.unshift(record)
      webSave(list)
      return Promise.resolve(id)
    }
    return exec(`INSERT INTO mistakes
      (question,subject,qtype,knowledge,image,analysis,answer,explanation,causes,entry_date,confidence,mastery,created_at,updated_at)
      VALUES (${esc(data.question)},${esc(data.subject)},${esc(data.qtype)},${esc(data.knowledge)},${esc(data.image)},${esc(data.analysis)},${esc(data.answer)},${esc(data.explanation)},${esc(JSON.stringify(data.causes))},${esc(data.entry_date)},${data.confidence},${data.mastery},${esc(now)},${esc(now)})`)
      .then(() => query('SELECT last_insert_rowid() AS id'))
      .then(res => res[0].id)
  },

  update(id, patch) {
    const now = new Date().toISOString()
    if (!isApp()) {
      const list = webList()
      const idx = list.findIndex(x => String(x.id) === String(id))
      if (idx >= 0) {
        const merged = Object.assign({}, list[idx], patch, { updated_at: now })
        if (Array.isArray(merged.knowledge)) merged.knowledge = merged.knowledge.join(',')
        list[idx] = rowToItem(Object.assign({}, merged, { knowledge: merged.knowledge }))
        webSave(list)
      }
      return Promise.resolve()
    }
    const fields = []
    if (patch.question !== undefined) fields.push(`question=${esc(patch.question)}`)
    if (patch.subject !== undefined) fields.push(`subject=${esc(patch.subject)}`)
    if (patch.qtype !== undefined) fields.push(`qtype=${esc(patch.qtype)}`)
    if (patch.knowledge !== undefined) fields.push(`knowledge=${esc(Array.isArray(patch.knowledge) ? patch.knowledge.join(',') : patch.knowledge)}`)
    if (patch.image !== undefined) fields.push(`image=${esc(patch.image)}`)
    if (patch.analysis !== undefined) fields.push(`analysis=${esc(patch.analysis)}`)
    if (patch.answer !== undefined) fields.push(`answer=${esc(patch.answer)}`)
    if (patch.explanation !== undefined) fields.push(`explanation=${esc(patch.explanation)}`)
    if (patch.causes !== undefined) fields.push(`causes=${esc(JSON.stringify(patch.causes))}`)
    if (patch.entry_date !== undefined) fields.push(`entry_date=${esc(patch.entry_date)}`)
    if (patch.confidence !== undefined) fields.push(`confidence=${Number(patch.confidence)}`)
    if (patch.mastery !== undefined) fields.push(`mastery=${Number(patch.mastery)}`)
    fields.push(`updated_at=${esc(now)}`)
    return exec(`UPDATE mistakes SET ${fields.join(',')} WHERE id=${Number(id)}`)
  },

  addCause(id, cause) {
    const entry = {
      id: cause.id || Date.now(),
      type: cause.type || '未分类',
      content: cause.content || '',
      created_at: new Date().toISOString()
    }
    const now = new Date().toISOString()
    if (!isApp()) {
      const list = webList()
      const idx = list.findIndex(x => String(x.id) === String(id))
      if (idx >= 0) {
        const causes = parseCauses(list[idx].causes)
        causes.unshift(entry)
        list[idx] = Object.assign({}, list[idx], { causes, updated_at: now })
        webSave(list)
      }
      return Promise.resolve(entry)
    }
    return query(`SELECT causes FROM mistakes WHERE id=${Number(id)}`).then(rows => {
      const causes = rows && rows[0] ? parseCauses(rows[0].causes) : []
      causes.unshift(entry)
      return exec(`UPDATE mistakes SET causes=${esc(JSON.stringify(causes))}, updated_at=${esc(now)} WHERE id=${Number(id)}`)
    }).then(() => entry)
  },

  removeCause(id, causeId) {
    const now = new Date().toISOString()
    if (!isApp()) {
      const list = webList()
      const idx = list.findIndex(x => String(x.id) === String(id))
      if (idx >= 0) {
        const causes = parseCauses(list[idx].causes).filter(c => String(c.id) !== String(causeId))
        list[idx] = Object.assign({}, list[idx], { causes, updated_at: now })
        webSave(list)
      }
      return Promise.resolve()
    }
    return query(`SELECT causes FROM mistakes WHERE id=${Number(id)}`).then(rows => {
      const causes = rows && rows[0] ? parseCauses(rows[0].causes) : []
      const next = causes.filter(c => String(c.id) !== String(causeId))
      return exec(`UPDATE mistakes SET causes=${esc(JSON.stringify(next))}, updated_at=${esc(now)} WHERE id=${Number(id)}`)
    })
  },

  remove(id) {
    if (!isApp()) {
      webSave(webList().filter(x => String(x.id) !== String(id)))
      return Promise.resolve()
    }
    return exec(`DELETE FROM mistakes WHERE id=${Number(id)}`)
      .then(() => exec(`DELETE FROM reviews WHERE mistake_id=${Number(id)}`))
  },

  addReview(mistakeId, result) {
    const now = new Date().toISOString()
    if (!isApp()) {
      const list = uni.getStorageSync(REVIEW_KEY) || []
      list.unshift({ id: Date.now(), mistake_id: mistakeId, result, reviewed_at: now })
      uni.setStorageSync(REVIEW_KEY, list)
      return Promise.resolve()
    }
    return exec(`INSERT INTO reviews (mistake_id,result,reviewed_at) VALUES (${Number(mistakeId)},${esc(result)},${esc(now)})`)
  },

  reviewList() {
    if (!isApp()) return Promise.resolve(uni.getStorageSync(REVIEW_KEY) || [])
    return query('SELECT * FROM reviews ORDER BY id DESC')
  },

  knowledgeList() {
    if (!isApp()) return Promise.resolve(uni.getStorageSync(KNOWLEDGE_KEY) || [])
    return query('SELECT * FROM knowledge ORDER BY id DESC')
  },

  addKnowledge(name, subject) {
    if (!isApp()) {
      const list = uni.getStorageSync(KNOWLEDGE_KEY) || []
      if (!list.find(x => x.name === name)) {
        list.unshift({ id: Date.now(), name, subject: subject || '其他' })
        uni.setStorageSync(KNOWLEDGE_KEY, list)
      }
      return Promise.resolve()
    }
    return exec(`INSERT OR IGNORE INTO knowledge (name,subject) VALUES (${esc(name)},${esc(subject || '其他')})`)
  },

  removeKnowledge(id) {
    if (!isApp()) {
      uni.setStorageSync(KNOWLEDGE_KEY, (uni.getStorageSync(KNOWLEDGE_KEY) || []).filter(x => String(x.id) !== String(id)))
      return Promise.resolve()
    }
    return exec(`DELETE FROM knowledge WHERE id=${Number(id)}`)
  },

  stats() {
    return db.list().then(list => {
      const bySubject = {}
      const byMastery = { mastered: 0, pending: 0 }
      list.forEach(x => {
        bySubject[x.subject] = (bySubject[x.subject] || 0) + 1
        if (x.mastery) byMastery.mastered++
        else byMastery.pending++
      })
      return { total: list.length, bySubject, byMastery }
    })
  },

  exportAll() {
    return Promise.all([db.list(), db.knowledgeList(), db.reviewList()]).then(([mistakes, knowledge, reviews]) => ({
      app: '温故',
      version: '1.0.0',
      exported_at: new Date().toISOString(),
      mistakes, knowledge, reviews
    }))
  },

  importAll(payload) {
    if (!payload || !Array.isArray(payload.mistakes)) return Promise.reject(new Error('文件格式不正确'))
    if (!isApp()) {
      const mistakes = payload.mistakes.map(m => Object.assign({}, m, {
        entry_date: m.entry_date || (m.created_at ? String(m.created_at).slice(0, 10) : todayStr())
      }))
      webSave(mistakes)
      uni.setStorageSync(KNOWLEDGE_KEY, payload.knowledge || [])
      uni.setStorageSync(REVIEW_KEY, payload.reviews || [])
      return Promise.resolve()
    }
    return Promise.resolve().then(() => {
      let chain = exec('DELETE FROM mistakes').then(() => exec('DELETE FROM reviews'))
      payload.mistakes.forEach(m => {
        chain = chain.then(() => exec(`INSERT INTO mistakes
          (question,subject,qtype,knowledge,image,analysis,answer,explanation,causes,entry_date,confidence,mastery,created_at,updated_at)
          VALUES (${esc(m.question)},${esc(m.subject)},${esc(m.qtype)},${esc((m.knowledge || []).join(','))},${esc(m.image)},${esc(m.analysis)},${esc(m.answer)},${esc(m.explanation)},${esc(JSON.stringify(parseCauses(m.causes)))},${esc(m.entry_date || (m.created_at ? String(m.created_at).slice(0, 10) : todayStr()))},${Number(m.confidence || 1)},${Number(m.mastery || 0)},${esc(m.created_at)},${esc(m.updated_at)})`))
      })
      return chain
    })
  }
}

export default db
