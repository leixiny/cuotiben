<template>
  <view class="page">
    <view v-if="!item">
      <view class="empty">
        <view class="empty-icon">📄</view>
        <view class="empty-title">加载中...</view>
      </view>
    </view>

    <view v-else>
      <view class="card">
        <view class="row between">
          <view class="row">
            <text class="tag">{{ item.subject }}</text>
            <text class="tag tag-gray">{{ item.qtype }}</text>
            <text v-if="item.mastery" class="tag tag-green">已掌握</text>
            <text v-else class="tag tag-orange">待复习</text>
          </view>
          <text class="light small">录入 {{ item.entry_date || shortDate(item.created_at) }}</text>
        </view>
        <view class="question">{{ item.question }}</view>
        <view class="row knowledge-row">
          <text v-for="k in item.knowledge" :key="k" class="k-tag">#{{ k }}</text>
        </view>
        <view class="confidence">
          识别置信度 {{ Math.round(item.confidence * 100) }}%
          <text v-if="item.confidence < 0.7" class="confidence-warn">（较低，建议核对）</text>
        </view>
      </view>

      <view class="card">
        <view class="section-title">原题复现</view>
        <view v-if="item.image" class="image-wrap" @tap="previewImage('question')">
          <image :src="item.image" mode="aspectFit" class="image" />
          <view class="image-hint">点击放大查看拍摄时的原始照片</view>
        </view>
        <view v-else class="empty-mini">录入时未拍摄原题，只有手动输入的题干</view>
      </view>

      <view class="card">
        <view class="section-title row between">
          <text>解析图</text>
          <text v-if="item.analysis" class="link" @tap="previewImage('analysis')">放大查看</text>
        </view>
        <view v-if="item.analysis" class="image-wrap" @tap="previewImage('analysis')">
          <image :src="item.analysis" mode="aspectFit" class="image" />
        </view>
        <view v-else class="empty-mini">还没有解析图，可在编辑区上传答案或讲解照片</view>
        <view class="re-upload" @tap="uploadAnalysis">＋ 上传 / 更换解析图</view>
      </view>

      <view class="card">
        <view class="section-title">参考解析（文字）</view>
        <view class="explanation-box">{{ item.explanation || '还没有文字解析，可在下方编辑补充' }}</view>
        <view v-if="item.explanation" class="ai-note">解析由 AI 生成或手动编辑，请核对后再用于复习</view>
      </view>

      <view class="card">
        <view class="section-title">错因分析</view>
        <view v-if="item.causes && item.causes.length" class="cause-list">
          <view v-for="c in item.causes" :key="c.id" class="cause-item">
            <view class="cause-item-head">
              <text class="cause-type">{{ c.type || '未分类' }}</text>
              <text class="cause-time">{{ fmtTime(c.created_at) }}</text>
              <text class="cause-del" @tap="removeCause(c.id)">×</text>
            </view>
            <view class="cause-content">{{ c.content }}</view>
          </view>
        </view>
        <view v-else class="empty-mini">还没有错因分析，可在下方追加</view>
        <view class="cause-add">
          <picker :value="causeTypeIndex" :range="causeTypes" @change="onCauseType">
            <view class="cause-type-pick">{{ causeType || '选择错因类型' }} ▾</view>
          </picker>
          <textarea class="cause-input" v-model="causeContent" placeholder="按模板写：① 当时怎么想 ② 正确思路 ③ 下次怎么避免" />
          <view class="cause-add-btn" @tap="appendCause">＋ 追加错因分析</view>
        </view>
      </view>

      <view class="card">
        <view class="section-title">编辑内容（识别结果都可修正）</view>
        <view class="form-item">
          <text class="form-label">题干</text>
          <textarea class="form-input form-textarea" v-model="edit.question" />
        </view>
        <view class="form-item">
          <text class="form-label">科目（自行填写）</text>
          <input class="form-input" v-model="edit.subject" placeholder="请输入课程名或科目名" />
        </view>
        <view class="form-item">
          <text class="form-label">题型</text>
          <picker :range="qtypes" :value="qtypeIdx" @change="onQtype">
            <view class="form-input">{{ edit.qtype }}</view>
          </picker>
        </view>
        <view class="form-item">
          <text class="form-label">知识点（用逗号分隔）</text>
          <input class="form-input" v-model="edit.knowledgeText" />
        </view>
        <view class="form-item">
          <text class="form-label">录入日期</text>
          <picker mode="date" :value="edit.entryDate" @change="onDate">
            <view class="form-input">{{ edit.entryDate }}</view>
          </picker>
        </view>
        <view class="form-item">
          <text class="form-label">最终答案（复习时直接显示）</text>
          <input class="form-input" v-model="edit.answer" />
        </view>
        <view class="form-item">
          <text class="form-label">参考解析（文字，可修改）</text>
          <textarea class="form-input form-textarea" v-model="edit.explanation" placeholder="解题步骤讲解" />
        </view>
        <view class="btn-primary" @tap="save">保存修改</view>
      </view>

      <view class="card">
        <view class="section-title">复习管理</view>
        <view class="row btn-row">
          <view class="half-btn" :class="item.mastery ? 'btn-primary' : 'btn-ghost'" @tap="toggleMastery">
            {{ item.mastery ? '标记为待复习' : '标记为已掌握' }}
          </view>
          <view class="half-btn btn-ghost" @tap="goReview">加入今日复习</view>
        </view>
        <view class="review-history">
          <view class="section-title sub">复习记录</view>
          <view v-if="reviews.length === 0" class="light small">还没有复习记录</view>
          <view v-for="r in reviews" :key="r.id" class="review-row">
            <text class="small">{{ r.reviewed_at | date }}</text>
            <text :class="r.result === '已掌握' ? 'ok' : 'again'">{{ r.result }}</text>
          </view>
        </view>
      </view>

      <view class="card btn-danger delete-btn" @tap="confirmDelete">删除这道错题</view>
    </view>
  </view>
</template>

<script>
import db from '../../utils/db.js'
import ai from '../../utils/ai.js'

export default {
  data() {
    return {
      id: null,
      item: null,
      reviews: [],
      edit: { question: '', subject: '', qtype: '解答题', knowledgeText: '', entryDate: '', answer: '', explanation: '' },
      qtypes: ai.QTYPES,
      causeType: '',
      causeContent: '',
      causeTypes: ai.CAUSE_TYPES
    }
  },
  filters: {
    date(s) { return s ? String(s).slice(0, 16).replace('T', ' ') : '' }
  },
  computed: {
    qtypeIdx() { return this.qtypes.indexOf(this.edit.qtype) },
    causeTypeIndex() { return this.causeTypes.indexOf(this.causeType) }
  },
  onLoad(options) {
    this.id = options.id
  },
  onShow() {
    this.load()
  },
  methods: {
    shortDate(s) {
      return s ? String(s).slice(0, 10) : ''
    },
    load() {
      db.init().then(() => Promise.all([db.byId(this.id), db.reviewList()])).then(([item, reviews]) => {
        this.item = item
        this.reviews = (reviews || []).filter(r => String(r.mistake_id) === String(this.id))
        if (item) {
          this.edit = {
            question: item.question,
            subject: item.subject,
            qtype: item.qtype,
            knowledgeText: item.knowledge.join(','),
            entryDate: item.entry_date || this.shortDate(item.created_at),
            answer: item.answer || '',
            explanation: item.explanation || ''
          }
        }
      })
    },
    onQtype(e) { this.edit.qtype = this.qtypes[Number(e.detail.value)] },
    onDate(e) { this.edit.entryDate = e.detail.value },
    previewImage(target) {
      const url = target === 'analysis' ? this.item.analysis : this.item.image
      if (url) uni.previewImage({ urls: [url] })
    },
    uploadAnalysis() {
      uni.chooseImage({
        count: 1,
        sourceType: ['camera', 'album'],
        success: res => {
          db.update(this.id, { analysis: res.tempFilePaths[0] }).then(() => {
            uni.showToast({ title: '解析图已保存', icon: 'success' })
            this.load()
          })
        }
      })
    },
    save() {
      if (!this.edit.question.trim()) {
        uni.showToast({ title: '题干不能为空', icon: 'none' })
        return
      }
      if (!this.edit.subject.trim()) {
        uni.showToast({ title: '请填写科目或课程名', icon: 'none' })
        return
      }
      const knowledge = this.edit.knowledgeText.split(/[,，]/).map(x => x.trim()).filter(Boolean).slice(0, 3)
      db.update(this.id, {
        question: this.edit.question,
        subject: this.edit.subject.trim(),
        qtype: this.edit.qtype,
        knowledge,
        entry_date: this.edit.entryDate,
        answer: this.edit.answer,
        explanation: this.edit.explanation
      }).then(() => {
        uni.showToast({ title: '已保存', icon: 'success' })
        this.load()
      })
    },
    toggleMastery() {
      const next = this.item.mastery ? 0 : 1
      db.update(this.id, { mastery: next }).then(() => {
        db.addReview(this.id, next ? '已掌握' : '再复习')
        uni.showToast({ title: next ? '已标记为掌握' : '已放回待复习', icon: 'success' })
        this.load()
      })
    },
    goReview() {
      uni.navigateTo({ url: '/pages/review/review?id=' + this.id })
    },
    fmtTime(s) {
      if (!s) return ''
      return String(s).slice(0, 16).replace('T', ' ')
    },
    onCauseType(e) {
      this.causeType = this.causeTypes[Number(e.detail.value)]
    },
    appendCause() {
      const content = this.causeContent.trim()
      if (!content) {
        uni.showToast({ title: '请先填写错因分析', icon: 'none' })
        return
      }
      db.addCause(this.id, { type: this.causeType || '未分类', content }).then(() => {
        this.causeType = ''
        this.causeContent = ''
        uni.showToast({ title: '已追加错因', icon: 'success' })
        this.load()
      })
    },
    removeCause(causeId) {
      uni.showModal({
        title: '删除错因分析',
        content: '删除后这条分析无法恢复，确认删除？',
        confirmColor: '#DE6B5B',
        success: res => {
          if (!res.confirm) return
          db.removeCause(this.id, causeId).then(() => {
            uni.showToast({ title: '已删除', icon: 'success' })
            this.load()
          })
        }
      })
    },
    confirmDelete() {
      uni.showModal({
        title: '确认删除',
        content: '删除后这道错题和它的复习记录都会消失，且无法恢复。',
        confirmColor: '#DE6B5B',
        success: res => {
          if (res.confirm) {
            db.remove(this.id).then(() => {
              uni.showToast({ title: '已删除', icon: 'success' })
              setTimeout(() => uni.navigateBack(), 500)
            })
          }
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page { padding-bottom: 60rpx; }
.small { font-size: 22rpx; }
.question { font-size: 32rpx; line-height: 1.7; margin: 28rpx 0; }
.image-wrap { margin: 20rpx 0; position: relative; }
.image { width: 100%; height: 400rpx; background: #F3ECE3; border-radius: 12rpx; }
.image-hint { font-size: 22rpx; color: $text-light; text-align: center; margin-top: 8rpx; }
.empty-mini { font-size: 24rpx; color: $text-light; background: #FFF9F2; border-radius: 12rpx; padding: 32rpx 24rpx; text-align: center; line-height: 1.6; }
.re-upload { font-size: 26rpx; color: $primary; text-align: center; padding: 24rpx 0 4rpx; }
.explanation-box { font-size: 26rpx; line-height: 1.7; color: $text-main; background: #FFF9F2; border-radius: 12rpx; padding: 20rpx; }
.ai-note { font-size: 21rpx; color: $text-light; margin-top: 10rpx; line-height: 1.5; }
.link { font-size: 24rpx; color: $primary; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 24rpx; color: $primary; margin-right: 16rpx; }
.confidence { font-size: 22rpx; color: $text-sub; margin-top: 20rpx; }
.confidence-warn { color: $warning; }
.section-title { font-size: 30rpx; font-weight: 600; margin-bottom: 24rpx; }
.section-title.sub { font-size: 26rpx; margin-top: 24rpx; margin-bottom: 12rpx; }
.btn-row { gap: 20rpx; }
.half-btn { flex: 1; text-align: center; border-radius: 12rpx; height: 80rpx; line-height: 80rpx; font-size: 26rpx; }
.half-btn:first-child { margin-right: 20rpx; }
.cause-list { margin-top: 4rpx; }
.cause-item { background: #F5F6F3; border-radius: 12rpx; padding: 16rpx 18rpx; margin-bottom: 14rpx; }
.cause-item-head { display: flex; align-items: center; }
.cause-type { font-size: 22rpx; color: #6F7B74; background: #E3E7E1; border-radius: 100rpx; padding: 4rpx 16rpx; }
.cause-time { font-size: 20rpx; color: $text-light; margin-left: auto; }
.cause-del { font-size: 30rpx; color: $text-light; margin-left: 16rpx; line-height: 1; }
.cause-content { font-size: 24rpx; color: $text-main; line-height: 1.7; margin-top: 10rpx; white-space: pre-line; }
.cause-add { margin-top: 16rpx; background: #FBF7F0; border-radius: 12rpx; padding: 16rpx; }
.cause-type-pick { display: inline-block; font-size: 22rpx; color: #6F7B74; background: #fff; border: 1rpx solid $border; border-radius: 100rpx; padding: 8rpx 20rpx; }
.cause-input { width: 100%; min-height: 120rpx; font-size: 24rpx; color: $text-main; margin-top: 12rpx; background: #fff; border-radius: 10rpx; padding: 14rpx; line-height: 1.6; box-sizing: border-box; }
.cause-add-btn { text-align: center; font-size: 24rpx; color: #6F7B74; background: #E3E7E1; border-radius: 100rpx; padding: 12rpx 0; margin-top: 12rpx; }
.review-history { margin-top: 30rpx; border-top: 1rpx solid $border; padding-top: 10rpx; }
.review-row { display: flex; justify-content: space-between; padding: 12rpx 0; font-size: 24rpx; }
.ok { color: $success; }
.again { color: $warning; }
.delete-btn { text-align: center; font-size: 28rpx; }
</style>
