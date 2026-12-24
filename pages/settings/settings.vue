<template>
  <view class="page">
    <view class="card">
      <view class="group-title">AI 识别设置</view>

      <view v-if="builtin" class="builtin-box">
        <view class="builtin-head">
          <text class="builtin-check">✓</text>
          <text class="builtin-title">识别服务已内置</text>
        </view>
        <view class="builtin-row"><text class="builtin-k">服务商</text><text class="builtin-v">{{ cfg.provider === 'deepseek' ? 'DeepSeek' : cfg.provider === 'qwen' ? '通义千问 qwen-vl' : cfg.provider }}</text></view>
        <view class="builtin-row"><text class="builtin-k">模型</text><text class="builtin-v">{{ cfg.model }}</text></view>
        <view class="builtin-note">识别服务由开发者统一配置，无需填写 API Key。拍照后即可直接识别，所有字段仍可手动修正。</view>
      </view>

      <block v-else>
        <view class="switch-row">
          <view class="grow">
            <view class="switch-label">演示模式</view>
            <view class="switch-desc">开启后不调用接口，识别改为手动填写，不会生成无关样题</view>
          </view>
          <switch :checked="cfg.demoMode" @change="onDemo" color="#B87F6C" />
        </view>

        <view v-if="!cfg.demoMode">
          <view class="form-item">
            <text class="form-label">服务商</text>
            <picker :range="providerLabels" :value="providerIdx" @change="onProvider">
              <view class="form-input">{{ currentProviderLabel }}</view>
            </picker>
          </view>
          <view class="form-item">
            <text class="form-label">接口地址</text>
            <input class="form-input" v-model="cfg.endpoint" placeholder="https://..." />
          </view>
          <view class="form-item">
            <text class="form-label">模型名称</text>
            <input class="form-input" v-model="cfg.model" placeholder="例如 qwen-vl-max" />
          </view>
          <view class="form-item">
            <text class="form-label">API Key</text>
            <input class="form-input" v-model="cfg.apiKey" password placeholder="仅保存在本机" />
          </view>
          <view class="btn-primary save-btn" @tap="saveConfig">保存设置</view>
        </view>
        <view v-else class="demo-note">
          演示模式已开启：拍照后不会调用识别接口，点「手动填写」自行录入题干、科目等信息，不会出现与照片无关的题目。关闭后可填入自己的 API Key 使用真实识别。
        </view>
      </block>
    </view>

    <view class="card">
      <view class="group-title">数据管理</view>
      <view class="menu-row" @tap="exportData">
        <text class="menu-icon">📤</text>
        <view class="grow">
          <view class="menu-label">导出数据</view>
          <view class="menu-desc">打包所有错题、知识点和复习记录</view>
        </view>
        <text class="arrow">›</text>
      </view>
      <view class="menu-row" @tap="importData">
        <text class="menu-icon">📥</text>
        <view class="grow">
          <view class="menu-label">导入数据</view>
          <view class="menu-desc">从备份文件恢复数据</view>
        </view>
        <text class="arrow">›</text>
      </view>
      <view class="menu-row" @tap="showStats">
        <text class="menu-icon">📊</text>
        <view class="grow">
          <view class="menu-label">数据统计</view>
          <view class="menu-desc">按科目、掌握情况查看分布</view>
        </view>
        <text class="arrow">›</text>
      </view>
    </view>

    <view class="card">
      <view class="group-title">权限与安全说明</view>
      <view class="security-item"><text class="sec-k">摄像头</text><text class="sec-v">仅在拍照时调用，不后台常开</text></view>
      <view class="security-item"><text class="sec-k">本地存储</text><text class="sec-v">只读写应用自身数据目录，不扫描其他文件</text></view>
      <view class="security-item"><text class="sec-k">网络</text><text class="sec-v">仅 AI 识别时连接，只发送当前题目图片</text></view>
      <view class="security-item"><text class="sec-k">不申请</text><text class="sec-v">通讯录、位置、麦克风等无关权限</text></view>
      <view class="security-item"><text class="sec-k">数据去向</text><text class="sec-v">历史错题只存本机；只发送当前题目图片用于识别</text></view>
    </view>

    <view class="footer">温故 v1.0.0 · 个人标志性成果</view>
  </view>
</template>

<script>
import config from '../../utils/config.js'
import db from '../../utils/db.js'

export default {
  data() {
    return {
      cfg: config.get(),
      providers: config.providers
    }
  },
  computed: {
    builtin() { return config.builtinActive() },
    providerLabels() { return this.providers.map(p => p.label) },
    providerIdx() {
      const i = this.providers.findIndex(p => p.id === this.cfg.provider)
      return i < 0 ? 0 : i
    },
    currentProviderLabel() { return this.providers[this.providerIdx].label }
  },
  methods: {
    onDemo(e) {
      this.cfg.demoMode = e.detail.value
      config.set({ demoMode: this.cfg.demoMode })
    },
    onProvider(e) {
      const p = this.providers[Number(e.detail.value)]
      this.cfg.provider = p.id
      if (p.endpoint) {
        this.cfg.endpoint = p.endpoint
        this.cfg.model = p.model
      }
    },
    saveConfig() {
      config.set({
        demoMode: this.cfg.demoMode,
        provider: this.cfg.provider,
        endpoint: this.cfg.endpoint,
        model: this.cfg.model,
        apiKey: this.cfg.apiKey
      })
      uni.showToast({ title: '设置已保存', icon: 'success' })
    },
    exportData() {
      db.exportAll().then(payload => {
        const content = JSON.stringify(payload, null, 2)
        // #ifdef APP-PLUS
        plus.io.resolveLocalFileSystemURL('_doc/', dir => {
          dir.getFile('mistakebook-backup.json', { create: true }, file => {
            file.createWriter(writer => {
              writer.write(content)
              writer.onwriteend = () => {
                uni.showModal({
                  title: '导出成功',
                  content: '备份文件已保存到应用文档目录：mistakebook-backup.json\n可通过文件管理器或数据线取出。',
                  showCancel: false
                })
              }
            })
          })
        })
        // #endif
        // #ifdef H5
        const blob = new Blob([content], { type: 'application/json' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'mistakebook-backup.json'
        a.click()
        // #endif
      })
    },
    importData() {
      uni.showModal({
        title: '导入数据',
        content: '请将备份文件内容粘贴到下方，导入会覆盖当前所有数据。',
        editable: true,
        placeholderText: '在此粘贴 JSON 内容',
        success: res => {
          if (!res.confirm || !res.content) return
          try {
            const payload = JSON.parse(res.content)
            db.importAll(payload).then(() => {
              uni.showToast({ title: '导入成功', icon: 'success' })
            }).catch(err => {
              uni.showToast({ title: err.message || '导入失败', icon: 'none' })
            })
          } catch (err) {
            uni.showToast({ title: 'JSON 格式不正确', icon: 'none' })
          }
        }
      })
    },
    showStats() {
      db.stats().then(s => {
        const lines = Object.keys(s.bySubject).map(k => k + '：' + s.bySubject[k] + ' 道')
        uni.showModal({
          title: '数据统计',
          content: '总错题 ' + s.total + ' 道\n已掌握 ' + s.byMastery.mastered + ' 道\n待掌握 ' + s.byMastery.pending + ' 道\n\n' + lines.join('\n'),
          showCancel: false
        })
      })
    }
  }
}
</script>

<style scoped>
.page { padding-bottom: 60rpx; }
.group-title { font-size: 30rpx; font-weight: 600; margin-bottom: 24rpx; }
.switch-row { display: flex; align-items: center; padding: 10rpx 0 24rpx; border-bottom: 1rpx solid #EDE4DA; }
.switch-label { font-size: 28rpx; }
.switch-desc { font-size: 22rpx; color: #7A7068; margin-top: 6rpx; }
.demo-note { font-size: 24rpx; color: #7A7068; line-height: 1.7; background: #F7EBE4; padding: 20rpx; border-radius: 12rpx; }
.builtin-box { background: #F1F4F0; border: 1rpx solid #E3E9E1; border-radius: 16rpx; padding: 24rpx; }
.builtin-head { display: flex; align-items: center; margin-bottom: 20rpx; }
.builtin-check { width: 40rpx; height: 40rpx; border-radius: 50%; background: #8FA397; color: #fff; font-size: 24rpx; display: flex; align-items: center; justify-content: center; margin-right: 14rpx; }
.builtin-title { font-size: 28rpx; font-weight: 600; color: #4F5B53; }
.builtin-row { display: flex; padding: 8rpx 0; font-size: 24rpx; }
.builtin-k { width: 120rpx; color: #7A847C; }
.builtin-v { flex: 1; color: #3D463F; }
.builtin-note { font-size: 22rpx; color: #7A847C; line-height: 1.6; margin-top: 14rpx; padding-top: 14rpx; border-top: 1rpx solid #E3E9E1; }
.save-btn { margin-top: 12rpx; }
.menu-row { display: flex; align-items: center; padding: 24rpx 0; border-bottom: 1rpx solid #EDE4DA; }
.menu-row:last-child { border-bottom: none; }
.menu-icon { font-size: 40rpx; margin-right: 20rpx; }
.menu-label { font-size: 28rpx; }
.menu-desc { font-size: 22rpx; color: #7A7068; margin-top: 6rpx; }
.arrow { font-size: 40rpx; color: #A79D94; }
.security-item { display: flex; padding: 14rpx 0; font-size: 24rpx; }
.sec-k { width: 140rpx; color: #3D352F; }
.sec-v { flex: 1; color: #7A7068; line-height: 1.5; }
.footer { text-align: center; color: #A79D94; font-size: 22rpx; padding: 40rpx 0; }
</style>
