import config from './config.js'

const QTYPES = ['选择题', '填空题', '解答题', '判断题', '实验题', '其他']
const CAUSE_TYPES = ['概念不清', '审题失误', '计算失误', '思路卡壳', '记忆不牢', '粗心大意', '方法不熟', '其他']

const SYSTEM_PROMPT = `你是错题整理助手。用户上传的是已经裁剪好的单道题图片，图片中原则上只有这一道题。只输出一个JSON对象，不要输出任何解释文字，格式为：
{"question":"题目文字的完整转写","subject":"高等数学","qtype":"选择题","knowledge":["知识点1","知识点2"],"answer":"最终答案","explanation":"参考解析","confidence":0.9,"status":"success"}
规则：
1. 只转写图片中这一道题的题干，不要读取页面上其他题目的内容，不要把相邻题目混进来。如果图片里明显有多道题且无法判断哪一道是目标题，status 给 failed。
2. subject 是根据题干判断的课程名或科目名，不超过12个字，例如高等数学、数据结构、微观经济学、大学英语。无法判断时填空字符串，不要猜测，也不要套用中小学科目。
3. qtype 只能从这些值中选一个：选择题、填空题、解答题、判断题、实验题、其他。无法判断时选"其他"。
4. knowledge 是不超过3个的知识点短语数组，必须从题干实际涉及的内容归纳，不要写与题目无关的知识点。
5. answer 是这道题的最终答案（如选项字母、填空内容或简短结论），不超过30字；图片里没有答案时填空字符串，不要编造答案。
6. explanation 是这道题的解题过程讲解，用简短的中文说明关键步骤和用到的公式/知识点，不超过200字。如果用户拍的是标准答案图片，就按图片内容转写；如果图片里没有解析过程，就根据你的推理给出参考步骤，但你可能在计算上出错，所以要在开头加上"参考解析（AI 生成，请核对）："。
7. confidence 是0到1之间的数字，表示你对识别结果的把握程度。图片模糊、题干不完整、看不清科目或出现多道题时给低于0.7的值。
8. status 为 success 或 failed。完全无法辨认或无法确认唯一题目时 status 给 failed，confidence 给低值，question 填空字符串。
9. 绝对不要编造题目内容、答案或知识点。看不清就留空并降低 confidence。`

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
  const subject = String(raw.subject || '').trim().slice(0, 24) || '其他'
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
    answer: String(raw.answer || '').trim().slice(0, 200),
    explanation: String(raw.explanation || '').trim().slice(0, 500),
    confidence,
    status
  }
}

function demoResult(questionText) {
  return normalize({
    question: questionText || '',
    subject: '',
    qtype: '其他',
    knowledge: [],
    answer: '',
    explanation: '',
    confidence: 0,
    status: 'failed'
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
    ? `请只识别并整理图片中这一道题。如果用户补充的文字与图片冲突，以图片为准，不要把补充文字当成另一道题。补充文字：${questionText}`
    : '请只识别并整理图片中这一道题，忽略图片里其他内容。'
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
      timeout: 60000,
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + cfg.apiKey
      },
      data: cfg.provider === 'deepseek'
        ? { model: cfg.model, messages }
        : { model: cfg.model, messages, temperature: 0.1, max_tokens: 800 },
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
  QTYPES,
  CAUSE_TYPES,

  recognize(imageBase64, questionText) {
    const cfg = config.get()
    if (cfg.demoMode || !cfg.apiKey || !cfg.endpoint) {
      return Promise.resolve(demoResult(questionText))
    }
    const messages = buildMessages(imageBase64, questionText)
    return request(cfg, messages).catch(() => Promise.resolve(demoResult(questionText)))
  },

  recognizeWithError(imageBase64, questionText) {
    const cfg = config.get()
    if (cfg.demoMode || !cfg.apiKey || !cfg.endpoint) {
      return Promise.resolve(demoResult(questionText))
    }
    return request(cfg, buildMessages(imageBase64, questionText))
  },

  isDemo() {
    const cfg = config.get()
    return cfg.demoMode || !cfg.apiKey || !cfg.endpoint
  }
}

export default ai
