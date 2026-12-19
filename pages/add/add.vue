<template>
  <view class="page">
    <view class="card">
      <view class="section-title">1. 拍摄原题</view>
      <view v-if="!imagePath" class="picker" @tap="chooseImage('question')">
        <view class="picker-icon">📷</view>
        <view class="picker-title">点击拍照或从相册选择</view>
        <view class="picker-desc">原图会完整保存在本机，之后可在错题里随时复现查看</view>
      </view>
      <view v-else class="preview-wrap">
        <image :src="imagePath" class="preview" mode="aspectFit" @tap="previewImage('question')" />
        <view v-if="cropPath" class="crop-tag">✓ 已确认使用裁剪区域：AI 只识别框内这一道题，原图完整保留用于复现</view>
        <view v-else class="crop-tag">✓ 已确认使用整张照片</view>
        <view class="preview-actions">
          <text class="link" @tap="openCrop('question')">重新裁剪</text>
          <text class="link" @tap="chooseImage('question')">重新拍摄</text>
          <text class="link danger" @tap="clearImage('question')">删除原题</text>
        </view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">2. 上传解析图（可选）</view>
      <view v-if="!analysisPath" class="picker picker-analysis" @tap="chooseImage('analysis')">
        <view class="picker-icon">📝</view>
        <view class="picker-title">拍照上传答案或讲解</view>
        <view class="picker-desc">拍下标准答案、老师板书或解题过程，复习时可查看</view>
      </view>
      <view v-else class="preview-wrap">
        <image :src="analysisPath" class="preview" mode="aspectFit" @tap="previewImage('analysis')" />
        <view class="preview-actions">
          <text class="link" @tap="openCrop('analysis')">裁剪</text>
          <text class="link" @tap="chooseImage('analysis')">重新选择</text>
          <text class="link danger" @tap="clearImage('analysis')">删除解析图</text>
        </view>
      </view>
    </view>

    <view class="card">
      <view class="section-title row between">
        <text>3. AI 识别结果（均可手动修正）</text>
        <text v-if="ai.isDemo()" class="demo-badge">演示模式</text>
      </view>

      <view v-if="!recognized">
        <view class="hint">照片确认后，点下方按钮只识别裁剪框内的这一道题。未接入接口时可直接点「手动填写」，所有字段都能改，以你保存的内容为准。</view>
        <view class="btn-primary" @tap="doRecognize">开始 AI 识别</view>
        <view class="btn-ghost re-btn" @tap="manualFill">手动填写</view>
      </view>

      <view v-else>
        <view v-if="notice" class="demo-box">
          <view class="demo-title">未接入识别接口</view>
          <view class="demo-desc">{{ notice }}</view>
        </view>
        <view v-else-if="needConfirm" class="warn-box">
          <view class="warn-title">识别把握不大，请确认以下内容</view>
          <view class="warn-desc">图片可能模糊或超出范围。请核对题干，并填写科目、确认题型和知识点后再保存。你没有输入的内容会保留。</view>
        </view>
        <view v-else class="success-box">✓ 识别完成，置信度 {{ Math.round(confidence * 100) }}%，可直接保存</view>

        <view class="form-item">
          <text class="form-label">题干</text>
          <textarea class="form-input form-textarea" v-model="question" placeholder="识别出的题目文字，可修改" />
        </view>

        <view class="form-item">
          <text class="form-label">科目（自行填写，例如：高等数学 / 数据结构 / 微观经济学）</text>
          <input class="form-input" v-model="subject" placeholder="请输入课程名或科目名" />
          <view v-if="subjectHistory.length" class="subject-history">
            <text class="history-label">你填过的科目</text>
            <text v-for="s in subjectHistory" :key="s" class="history-chip" @tap="subject = s">{{ s }}</text>
          </view>
        </view>

        <view class="form-item">
          <text class="form-label">题型</text>
          <picker :value="qtypeIndex" :range="qtypes" @change="onQtype">
            <view class="form-input picker-value">{{ qtype }}</view>
          </picker>
        </view>

        <view class="form-item">
          <text class="form-label">知识点（最多3个，逗号分隔）</text>
          <input class="form-input" v-model="knowledgeText" placeholder="例如：二次函数,函数图像,最值" />
        </view>

        <view class="form-item">
          <text class="form-label">录入日期（默认今天，可修改）</text>
          <picker mode="date" :value="entryDate" @change="onDate">
            <view class="form-input picker-value">{{ entryDate }}</view>
          </picker>
        </view>

        <view class="form-item">
          <text class="form-label">最终答案（复习时直接显示，可修改）</text>
          <input class="form-input" v-model="answer" placeholder="例如：选项 C，或最终计算结果" />
        </view>

        <view class="form-item">
          <text class="form-label">参考解析（AI 生成，请核对修改）</text>
          <textarea class="form-input form-textarea" v-model="explanation" placeholder="解题步骤讲解，AI 可能算错，请核对" />
          <text class="form-note">AI 生成的解析可能不准确，建议对照你的解析图核对后再保存。</text>
        </view>

        <view class="btn-primary" @tap="save">保存到温故</view>
        <view class="btn-ghost re-btn" @tap="doRecognize">重新识别</view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">4. 错因分析（可选，模板填写）</view>
      <view class="cause-tpl">
        <view class="cause-tpl-title">填写模板</view>
        <view class="cause-tpl-line">① 当时我是怎么想的：</view>
        <view class="cause-tpl-line">② 正确思路 / 关键知识点：</view>
        <view class="cause-tpl-line">③ 下次遇到同类题怎么避免：</view>
      </view>
      <view class="form-item">
        <text class="form-label">错因类型</text>
        <picker :value="causeTypeIndex" :range="causeTypes" @change="onCauseType">
          <view class="form-input picker-value">{{ causeType || '请选择错因类型' }}</view>
        </picker>
      </view>
      <view class="form-item">
        <text class="form-label">具体分析（按上面模板填写）</text>
        <textarea class="form-input form-textarea" v-model="causeContent" placeholder="① 当时我…… ② 正确思路是…… ③ 下次我会……" />
        <text class="form-note">这条分析会作为第一条错因记录保存，之后复习时还能继续追加新的分析。</text>
      </view>
    </view>

    <view v-if="errorMsg" class="error-toast">
      <text>{{ errorMsg }}</text>
      <text class="error-close" @tap="errorMsg=''">×</text>
    </view>
  </view>
</template>

<script>
import db from '../../utils/db.js'
import ai from '../../utils/ai.js'

function localDate() {
  const d = new Date()
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

export default {
  data() {
    return {
      imagePath: '',
      imageBase64: '',
      cropPath: '',
      analysisPath: '',
      question: '',
      subject: '',
      qtype: '解答题',
      knowledgeText: '',
      entryDate: localDate(),
      answer: '',
      explanation: '',
      causeType: '',
      causeContent: '',
      confidence: 1,
      recognized: false,
      needConfirm: false,
      recognizing: false,
      notice: '',
      errorMsg: '',
      subjectHistory: [],
      qtypes: ai.QTYPES,
      causeTypes: ai.CAUSE_TYPES
    }
  },
  computed: {
    qtypeIndex() { return this.qtypes.indexOf(this.qtype) },
    causeTypeIndex() { return this.causeTypes.indexOf(this.causeType) }
  },
  onLoad() {
    uni.$on('cropDone', this.onCropDone)
    db.init().then(() => db.list()).then(list => {
      this.subjectHistory = Array.from(new Set((list || []).map(x => String(x.subject || '').trim()).filter(Boolean))).slice(0, 12)
    }).catch(() => {})
  },
  onUnload() {
    uni.$off('cropDone', this.onCropDone)
  },
  methods: {
    onCropDone(res) {
      if (res.target === 'analysis') {
        this.analysisPath = res.path
        return
      }
      this.imagePath = res.original || res.path
      this.cropPath = res.cropped ? res.path : ''
      this.imageBase64 = ''
      this.recognized = false
      this.notice = ''
      this.errorMsg = ''
      this.readBase64(this.cropPath || this.imagePath)
    },
    openCrop(target) {
      const src = target === 'analysis' ? this.analysisPath : this.imagePath
      if (!src) { this.errorMsg = '请先拍照或选择图片'; return }
      uni.navigateTo({ url: '/pages/crop/crop?src=' + encodeURIComponent(src) + '&original=' + encodeURIComponent(src) + '&target=' + target })
    },
    chooseImage(target) {
      uni.chooseImage({
        count: 1,
        sourceType: ['camera', 'album'],
        success: res => {
          const src = res.tempFilePaths[0]
          if (target === 'analysis') {
            this.analysisPath = src
          } else {
            uni.navigateTo({
              url: '/pages/crop/crop?src=' + encodeURIComponent(src) + '&original=' + encodeURIComponent(src) + '&target=question'
            })
          }
        }
      })
    },
    readBase64(path) {
      return new Promise(resolve => {
        let settled = false
        const finish = value => {
          if (settled) return
          settled = true
          this.imageBase64 = value || ''
          resolve(this.imageBase64)
        }
        // #ifdef APP-PLUS
        plus.io.resolveLocalFileSystemURL(path, entry => {
          entry.file(file => {
            const reader = new plus.io.FileReader()
            reader.onloadend = e => {
              const result = String(e.target.result || '')
              finish(result.indexOf(',') >= 0 ? result.split(',')[1] : result)
            }
            reader.onerror = () => finish('')
            reader.readAsDataURL(file)
          }, () => finish(''))
        }, () => finish(''))
        // #endif
        // #ifdef H5
        fetch(path).then(r => r.blob()).then(blob => {
          const reader = new FileReader()
          reader.onloadend = e => {
            const result = String(e.target.result || '')
            finish(result.indexOf(',') >= 0 ? result.split(',')[1] : result)
          }
          reader.onerror = () => finish('')
          reader.readAsDataURL(blob)
        }).catch(() => finish(''))
        // #endif
      })
    },
    previewImage(target) {
      const url = target === 'analysis' ? this.analysisPath : this.imagePath
      if (url) uni.previewImage({ urls: [url] })
    },
    clearImage(target) {
      if (target === 'analysis') {
        this.analysisPath = ''
      } else {
        this.imagePath = ''
        this.cropPath = ''
        this.imageBase64 = ''
        this.recognized = false
      }
    },
    onQtype(e) {
      this.qtype = this.qtypes[Number(e.detail.value)]
    },
    onCauseType(e) {
      this.causeType = this.causeTypes[Number(e.detail.value)]
    },
    onDate(e) {
      this.entryDate = e.detail.value
    },
    manualFill() {
      if (!this.imagePath && !this.question) {
        this.errorMsg = '请先拍照或输入题干'
        return
      }
      this.recognized = true
      this.needConfirm = true
      this.confidence = 0
      this.notice = '当前是演示模式，预览不会调用真实的图片识别接口，因此不会生成可能与照片无关的题目。请手动填写下方信息；在设置中关闭演示模式并填好 API Key 后，即可自动识别裁剪区域内的这道题。'
      this.errorMsg = ''
    },
    doRecognize() {
      if (!this.imagePath && !this.question) {
        this.errorMsg = '请先拍照或输入题干'
        return
      }
      if (ai.isDemo()) {
        this.manualFill()
        return
      }
      this.recognizing = true
      this.errorMsg = ''
      this.notice = ''
      const source = this.cropPath || this.imagePath
      const ready = source && !this.imageBase64 ? this.readBase64(source) : Promise.resolve()
      ready.then(() => ai.recognizeWithError(this.imageBase64, this.question)).then(result => {
        this.recognizing = false
        this.question = result.question || this.question
        this.subject = result.subject
        this.qtype = result.qtype
        this.knowledgeText = (result.knowledge || []).join(',')
        this.answer = result.answer || this.answer
        this.explanation = result.explanation || this.explanation
        this.confidence = result.confidence
        this.recognized = result.status !== 'failed'
        this.needConfirm = result.confidence < 0.7 || result.status === 'failed'
        if (result.status === 'failed') {
          this.errorMsg = '没有识别出文字，请换角度再拍一次，或手动输入题干'
        }
      }).catch(err => {
        this.recognizing = false
        this.errorMsg = err.message || '识别失败，请重试'
        this.recognized = true
        this.needConfirm = true
        this.subject = this.subject || ''
        this.qtype = this.qtype || '解答题'
        this.confidence = 0.3
      })
    },
    save() {
      const question = this.question.trim()
      const subject = this.subject.trim()
      if (!question) {
        this.errorMsg = '题干不能为空，请手动输入'
        return
      }
      if (!subject) {
        this.errorMsg = '请填写科目或课程名'
        return
      }
      if (this.needConfirm) {
        this.qtype = this.qtype || '其他'
      }
      const knowledge = this.knowledgeText.split(/[,，]/).map(x => x.trim()).filter(Boolean).slice(0, 3)
      const causeContent = this.causeContent.trim()
      const causes = causeContent ? [{
        id: Date.now(),
        type: this.causeType || '未分类',
        content: causeContent,
        created_at: new Date().toISOString()
      }] : []
      db.add({
        question,
        subject,
        qtype: this.qtype,
        knowledge,
        entry_date: this.entryDate,
        image: this.imagePath || '',
        analysis: this.analysisPath || '',
        answer: this.answer.trim(),
        explanation: this.explanation.trim(),
        causes,
        confidence: this.confidence
      }).then(() => {
        knowledge.forEach(k => db.addKnowledge(k, subject))
        uni.showToast({ title: '已保存', icon: 'success' })
        setTimeout(() => uni.navigateBack(), 600)
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page { padding-bottom: 60rpx; }
.section-title { font-size: 30rpx; font-weight: 600; margin-bottom: 20rpx; }
.demo-badge { font-size: 20rpx; color: $warning; background: #FBF1DE; padding: 4rpx 12rpx; border-radius: 100rpx; }
.picker {
  border: 2rpx dashed #DCCFC1; border-radius: 16rpx;
  padding: 60rpx 30rpx; text-align: center; background: $primary-light;
}
.picker-analysis { padding: 40rpx 30rpx; border-color: #DCCFC1; }
.picker-icon { font-size: 80rpx; }
.picker-title { font-size: 28rpx; color: $primary; margin-top: 16rpx; }
.picker-desc { font-size: 22rpx; color: $text-sub; margin-top: 12rpx; line-height: 1.5; }
.preview-wrap { text-align: center; }
.preview { width: 100%; height: 400rpx; background: #F3ECE3; border-radius: 12rpx; }
.preview-actions { display: flex; justify-content: space-between; margin-top: 20rpx; }
.crop-tag { font-size: 22rpx; color: $primary; background: $primary-light; padding: 12rpx 16rpx; border-radius: 10rpx; margin-top: 12rpx; line-height: 1.5; }
.crop-tip { font-size: 21rpx; color: $text-light; text-align: center; margin-top: 12rpx; line-height: 1.5; }
.link { font-size: 26rpx; color: $primary; }
.link.danger { color: $danger; }
.hint { font-size: 24rpx; color: $text-sub; line-height: 1.6; margin-bottom: 24rpx; }
.success-box { font-size: 24rpx; color: $success; background: #E7EFE9; padding: 18rpx 20rpx; border-radius: 12rpx; margin-bottom: 24rpx; }
.demo-box { background: $primary-light; border-radius: 12rpx; padding: 20rpx; margin-bottom: 24rpx; }
.demo-title { font-size: 26rpx; color: $primary-deep; font-weight: 600; }
.demo-desc { font-size: 22rpx; color: $text-sub; line-height: 1.6; margin-top: 8rpx; }
.warn-box { background: #FBF1DE; border-radius: 12rpx; padding: 20rpx; margin-bottom: 24rpx; }
.warn-title { font-size: 26rpx; color: #A97C37; font-weight: 600; }
.warn-desc { font-size: 22rpx; color: #8B6236; line-height: 1.6; margin-top: 8rpx; }
.form-note { font-size: 21rpx; color: $text-light; line-height: 1.5; margin-top: 8rpx; display: block; }
.cause-tpl { background: $primary-light; border-radius: 12rpx; padding: 18rpx 20rpx; margin-bottom: 24rpx; }
.cause-tpl-title { font-size: 24rpx; color: $primary-deep; font-weight: 600; margin-bottom: 8rpx; }
.cause-tpl-line { font-size: 22rpx; color: $text-sub; line-height: 1.8; }
.subject-history { display: flex; flex-wrap: wrap; align-items: center; margin-top: 16rpx; }
.history-label { font-size: 21rpx; color: $text-light; margin-right: 12rpx; }
.history-chip { font-size: 22rpx; color: $primary-deep; background: $primary-light; border-radius: 100rpx; padding: 8rpx 18rpx; margin: 0 12rpx 12rpx 0; }
.picker-value { line-height: 52rpx; }
.re-btn { margin-top: 20rpx; }
.error-toast {
  position: fixed; left: 24rpx; right: 24rpx; bottom: 40rpx;
  background: #FAEAE5; color: #B36457; padding: 24rpx;
  border-radius: 12rpx; font-size: 26rpx;
  display: flex; justify-content: space-between; align-items: center;
  box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.1); z-index: 20;
}
.error-close { font-size: 40rpx; padding-left: 20rpx; }
</style>
