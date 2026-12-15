const KEY = 'mb_ai_config'

const defaults = {
  provider: 'qwen',
  endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
  model: 'qwen-vl-max-latest',
  apiKey: '',
  demoMode: true
}

const config = {
  get() {
    const saved = uni.getStorageSync(KEY)
    return saved ? Object.assign({}, defaults, saved) : Object.assign({}, defaults)
  },

  set(patch) {
    const next = Object.assign({}, this.get(), patch)
    uni.setStorageSync(KEY, next)
    return next
  },

  reset() {
    uni.setStorageSync(KEY, Object.assign({}, defaults))
    return Object.assign({}, defaults)
  },

  providers: [
    { id: 'qwen', label: '通义千问 qwen-vl', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', model: 'qwen-vl-max-latest' },
    { id: 'deepseek', label: 'DeepSeek（文本兜底）', endpoint: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-chat' },
    { id: 'openai', label: 'OpenAI', endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
    { id: 'custom', label: '自定义接口', endpoint: '', model: '' }
  ]
}

export default config
