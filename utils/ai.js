import config from './config.js'

const SUBJECTS = ['数学', '物理', '化学', '英语', '语文', '生物', '历史', '地理', '政治', '其他']
const QTYPES = ['选择题', '填空题', '解答题', '判断题', '实验题', '其他']

const SYSTEM_PROMPT = `你是错题整理助手。识别图片中的题目，只输出一个JSON对象，不要输出任何解释文字，格式为：
{"question":"题目文字的完整转写","subject":"数学","qtype":"选择题","knowledge":["知识点1","知识点2"],"confidence":0.9,"status":"success"}
规则：
1. subject 只能从这些值中选一个：数学、物理、化学、英语、语文、生物、历史、地理、政治、其他。
2. qtype 只能从这些值中选一个：选择题、填空题、解答题、判断题、实验题、其他。
3. knowledge 是不超过3个的知识点短语数组。
4. confidence 是0到1之间的数字，表示你对识别结果的把握程度。图片模糊或无法辨认时给低于0.7的值。
5. status 为 success 或 failed。完全无法辨认时 status 给 failed，confidence 给低值，question 填空字符串。
6. 不要编造题目内容。`

function extractJson(text) {
  if (!text) return null
  const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(cleaned.slice(start, end + 1))
  } catch (e) {
    return null
  }
}

function normalize(raw) {
  const subject = SUBJECTS.includes(raw.subject) ? raw.subject : '其他'
  const qtype = QTYPES.includes(raw.qtype) ? raw.qtype : '其他'
  let knowledge = Array.isArray(raw.knowledge) ? raw.knowledge : []
  knowledge = knowledge.filter(Boolean).slice(0, 3).map(x => String(x).trim())
  let confidence = Number(raw.confidence)
  if (isNaN(confidence)) confidence = 0.5
  confidence = Math.max(0, Math.min(1, confidence))
  const status = raw.status === 'failed' || !raw.question ? 'failed' : 'success'
  return {
    question: String(raw.question || '').trim(),
    subject,
    qtype,
    knowledge,
    confidence,
    status
  }
}

function demoRecognize() {
  return new Promise(resolve => {
    setTimeout(() => {
      const samples = [
        { question: '已知二次函数 y=x²-4x+3，求它的图像与 x 轴的交点坐标。', subject: '数学', qtype: '解答题', knowledge: ['二次函数', '函数图像', '一元二次方程'], confidence: 0.94 },
        { question: '下列物质中，属于电解质的是（  ） A.蔗糖 B.酒精 C.氯化钠 D.二氧化碳', subject: '化学', qtype: '选择题', knowledge: ['电解质', '物质分类'], confidence: 0.89 },
        { question: 'It is important for us ___ English every day. A. learn B. to learn C. learning', subject: '英语', qtype: '选择题', knowledge: ['不定式', '固定句型'], confidence: 0.91 }
      ]
      const pick = samples[Math.floor(Math.random() * samples.length)]
      resolve(normalize(Object.assign({ status: 'success' }, pick)))
    }, 1200)
  })
}

function buildMessages(imageBase64, questionText) {
  const userContent = []
  if (imageBase64) {
    userContent.push({
      type: 'image_url',
      image_url: { url: imageBase64.startsWith('data:') ? imageBase64 : 'data:image/jpeg;base64,' + imageBase64 }
    })
  }
  const text = questionText
    ? `请识别并整理这道题。如果用户补充的文字与图片冲突，以图片为准。补充文字：${questionText}`
    : '请识别并整理图片中的这道题。'
  userContent.push({ type: 'text', text })
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: imageBase64 ? userContent : text }
  ]
}

function request(cfg, messages) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: cfg.endpoint,
      method: 'POST',
      timeout: 30000,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + cfg.apiKey
      },
      data: {
        model: cfg.model,
        messages,
        temperature: 0.1,
        max_tokens: 800
      },
      success: res => {
        const data = res.data
        if (res.statusCode !== 200) {
          reject(new Error('接口返回 ' + res.statusCode + (data && data.error ? '：' + (data.error.message || '') : '')))
          return
        }
        const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
        if (!content) {
          reject(new Error('接口未返回识别结果'))
          return
        }
        const parsed = extractJson(content)
        if (!parsed) {
          reject(new Error('识别结果格式无法解析'))
          return
        }
        resolve(normalize(parsed))
      },
      fail: err => {
        reject(new Error('网络连接失败，请检查后重试'))
      }
    })
  })
}

const ai = {
  SUBJECTS,
  QTYPES,

  recognize(imageBase64, questionText) {
    const cfg = config.get()
    if (cfg.demoMode || !cfg.apiKey || !cfg.endpoint) {
      return demoRecognize()
    }
    const messages = buildMessages(imageBase64, questionText)
    return request(cfg, messages).catch(err => {
      return normalize({
        question: questionText || '',
        subject: '其他',
        qtype: '其他',
        knowledge: [],
        confidence: 0.3,
        status: 'failed'
      })
    })
  },

  recognizeWithError(imageBase64, questionText) {
    const cfg = config.get()
    if (cfg.demoMode || !cfg.apiKey || !cfg.endpoint) {
      return demoRecognize()
    }
    return request(cfg, buildMessages(imageBase64, questionText))
  },

  isDemo() {
    const cfg = config.get()
    return cfg.demoMode || !cfg.apiKey || !cfg.endpoint
  }
}

export default ai
