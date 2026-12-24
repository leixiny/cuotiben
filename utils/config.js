const KEY = 'mb_ai_config'

const BUILTIN = {
  provider: 'deepseek',
  endpoint: 'https://api.deepseek.com/chat/completions',
  model: 'deepseek-flash',
  apiKey: ''
}

const defaults = {
  provider: 'deepseek',
  endpoint: 'https://api.deepseek.com/chat/completions',
  model: 'deepseek-flash',
  apiKey: '',
  demoMode: true
}

const config = {
  builtinActive() {
    return !!(BUILTIN.apiKey && BUILTIN.endpoint)
  },

  get() {
    if (this.builtinActive()) {
      return {
        provider: BUILTIN.provider,
        endpoint: BUILTIN.endpoint,
        model: BUILTIN.model,
        apiKey: BUILTIN.apiKey,
        demoMode: false
      }
    }
    const saved = uni.getStorageSync(KEY)
    return saved ? Object.assign({}, defaults, saved) : Object.assign({}, defaults)
  },

  set(patch) {
    if (this.builtinActive()) return this.get()
    const next = Object.assign({}, this.get(), patch)
    uni.setStorageSync(KEY, next)
    return next
  },

  reset() {
    if (this.builtinActive()) return this.get()
    uni.setStorageSync(KEY, Object.assign({}, defaults))
    return Object.assign({}, defaults)
  },

  providers: [
    { id: 'deepseek', label: 'DeepSeek（视觉识别）', endpoint: 'https://api.deepseek.com/chat/completions', model: 'deepseek-flash' },
    { id: 'qwen', label: '通义千问 qwen-vl', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', model: 'qwen-vl-max-latest' },
    { id: 'openai', label: 'OpenAI', endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
    { id: 'custom', label: '自定义接口', endpoint: '', model: '' }
  ]
}

export default config
