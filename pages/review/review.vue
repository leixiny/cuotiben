<template>
  <view class="page">
    <view class="hero">
      <view class="hero-title">今日复习</view>
      <view class="hero-sub">先回想，再翻看答案，效果更好</view>
    </view>

    <view v-if="mode === 'list'">
      <view class="card summary">
        <view class="row between">
          <view>
            <view class="summary-num">{{ pending.length }}</view>
            <view class="summary-label">待复习错题</view>
          </view>
          <view class="btn-primary start-btn" @tap="startAll">开始复习</view>
        </view>
      </view>

      <view v-if="pending.length === 0" class="empty">
        <view class="empty-icon">✅</view>
        <view class="empty-title">今天没有待复习的错题</view>
        <view class="empty-desc">所有错题都掌握了，或者还没有录入错题</view>
      </view>

      <view v-else class="list">
        <view class="card item" v-for="item in pending" :key="item.id" @tap="startOne(item.id)">
          <view class="row between">
            <view class="row">
              <text class="tag">{{ item.subject }}</text>
              <text class="tag tag-gray">{{ item.qtype }}</text>
            </view>
            <text class="light small">{{ item.knowledge[0] || '' }}</text>
          </view>
          <view class="question ellipsis-2">{{ item.question }}</view>
        </view>
      </view>
    </view>

    <view v-else class="study">
      <view class="progress">第 {{ current + 1 }} / {{ queue.length }} 题</view>
      <view class="card question-card">
        <view class="row between mb">
          <text class="tag">{{ currentItem.subject }}</text>
          <text class="tag tag-gray">{{ currentItem.qtype }}</text>
        </view>
        <view class="question">{{ currentItem.question }}</view>
        <view v-if="!showAnswer" class="think-tip">先在心里回想答案，想好后再点下方按钮</view>
      </view>

      <view v-if="!showAnswer" class="btn-primary action" @tap="showAnswer = true">查看答案</view>
      <view v-else class="answer-panel">
        <view class="card answer-card">
          <view class="answer-head">
            <text class="answer-title">最终答案</text>
          </view>
          <view class="final-answer">{{ currentItem.answer || '还没有填写最终答案' }}</view>
          <view class="answer-label">参考解析</view>
          <view class="explanation-box">{{ currentItem.explanation || '还没有解析，可在错题详情里补充或修改' }}</view>
          <view class="answer-label">知识点</view>
          <view class="row knowledge-row">
            <text v-for="k in currentItem.knowledge" :key="k" class="k-tag">#{{ k }}</text>
            <text v-if="currentItem.knowledge.length === 0" class="light">未标注知识点</text>
          </view>
          <view class="answer-label">错因分析</view>
          <view v-if="currentItem.causes && currentItem.causes.length" class="cause-list">
            <view v-for="c in currentItem.causes" :key="c.id" class="cause-item">
              <view class="cause-item-head">
                <text class="cause-type">{{ c.type || '未分类' }}</text>
                <text class="cause-time">{{ fmtTime(c.created_at) }}</text>
                <text class="cause-del" @tap="removeCause(c.id)">×</text>
              </view>
              <view class="cause-content">{{ c.content }}</view>
            </view>
          </view>
          <view v-else class="light cause-empty">还没有错因分析，可在下方追加</view>
          <view class="cause-add">
            <picker :value="causeTypeIndex" :range="causeTypes" @change="onCauseType">
              <view class="cause-type-pick">{{ causeType || '选择错因类型' }} ▾</view>
            </picker>
            <textarea class="cause-input" v-model="causeContent" placeholder="按模板写：① 当时怎么想 ② 正确思路 ③ 下次怎么避免" />
            <view class="cause-add-btn" @tap="appendCause">＋ 追加错因分析</view>
          </view>
          <view class="open-btn" @tap="preview('question')">
            <text class="open-icon">📷</text>
            <text class="open-text">查看原题照片</text>
            <text class="open-arrow">›</text>
          </view>
          <view class="open-btn" @tap="preview('analysis')">
            <text class="open-icon">📝</text>
            <text class="open-text">查看解析图</text>
            <text class="open-arrow">›</text>
          </view>
        </view>
        <view class="grade-row">
          <view class="grade-btn grade-red" @tap="mark('未掌握')">
            <text class="grade-ic">✕</text>
            <text>未掌握</text>
          </view>
          <view class="grade-btn grade-yellow" @tap="mark('模糊')">
            <text class="grade-ic">～</text>
            <text>模糊</text>
          </view>
          <view class="grade-btn grade-green" @tap="mark('已掌握')">
            <text class="grade-ic">✓</text>
            <text>已掌握</text>
          </view>
        </view>
      </view>
      <view class="quit" @tap="mode = 'list'">退出复习</view>
    </view>
  </view>
</template>

<script>
import db from '../../utils/db.js'
import ai from '../../utils/ai.js'

export default {
  data() {
    return {
      pending: [],
      mode: 'list',
      queue: [],
      current: 0,
      showAnswer: false,
      causeType: '',
      causeContent: '',
      causeTypes: ai.CAUSE_TYPES
    }
  },
  computed: {
    currentItem() {
      return this.queue[this.current] || { subject: '', qtype: '', question: '', knowledge: [], causes: [], image: '' }
    },
    causeTypeIndex() { return this.causeTypes.indexOf(this.causeType) }
  },
  onShow() {
    this.load()
  },
  methods: {
    load() {
      db.init().then(() => db.list()).then(list => {
        this.pending = list.filter(x => !x.mastery)
      })
    },
    startAll() {
      if (this.pending.length === 0) return
      this.queue = this.pending.slice()
      this.current = 0
      this.showAnswer = false
      this.resetCause()
      this.mode = 'study'
    },
    startOne(id) {
      const item = this.pending.find(x => String(x.id) === String(id))
      if (!item) return
      this.queue = [item]
      this.current = 0
      this.showAnswer = false
      this.resetCause()
      this.mode = 'study'
    },
    mark(result) {
      const item = this.currentItem
      const mastered = result === '已掌握'
      db.addReview(item.id, result).then(() => {
        if (mastered) return db.update(item.id, { mastery: 1 })
      }).then(() => {
        if (this.current < this.queue.length - 1) {
          this.current++
          this.showAnswer = false
          this.resetCause()
        } else {
          uni.showToast({ title: '复习完成', icon: 'success' })
          this.mode = 'list'
          this.load()
        }
      })
    },
    preview(target) {
      const url = target === 'analysis' ? this.currentItem.analysis : this.currentItem.image
      const label = target === 'analysis' ? '解析图' : '原题照片'
      if (url) {
        uni.previewImage({ urls: [url] })
      } else {
        uni.showToast({ title: '还没有' + label, icon: 'none' })
      }
    },
    fmtTime(s) {
      if (!s) return ''
      return String(s).slice(0, 16).replace('T', ' ')
    },
    onCauseType(e) {
      this.causeType = this.causeTypes[Number(e.detail.value)]
    },
    resetCause() {
      this.causeType = ''
      this.causeContent = ''
    },
    appendCause() {
      const content = this.causeContent.trim()
      if (!content) {
        uni.showToast({ title: '请先填写错因分析', icon: 'none' })
        return
      }
      const item = this.currentItem
      db.addCause(item.id, { type: this.causeType || '未分类', content }).then(() => {
        return db.byId(item.id)
      }).then(fresh => {
        if (fresh) this.$set(this.queue, this.current, fresh)
        this.resetCause()
        uni.showToast({ title: '已追加错因', icon: 'success' })
      })
    },
    removeCause(causeId) {
      const item = this.currentItem
      uni.showModal({
        title: '删除错因分析',
        content: '删除后这条分析无法恢复，确认删除？',
        confirmColor: '#DE6B5B',
        success: res => {
          if (!res.confirm) return
          db.removeCause(item.id, causeId).then(() => db.byId(item.id)).then(fresh => {
            if (fresh) this.$set(this.queue, this.current, fresh)
            uni.showToast({ title: '已删除', icon: 'success' })
          })
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.hero { background: $primary; padding: 40rpx 32rpx; color: #fff; border-radius: 0 0 40rpx 40rpx; }
.hero-title { font-size: 40rpx; font-weight: 600; }
.hero-sub { font-size: 24rpx; opacity: 0.85; margin-top: 8rpx; }
.summary { margin-top: -40rpx; position: relative; z-index: 2; }
.summary-num { font-size: 56rpx; font-weight: 600; color: $primary; }
.summary-label { font-size: 24rpx; color: $text-sub; }
.start-btn { width: 240rpx; }
.list { margin-top: 12rpx; }
.item { padding: 28rpx; }
.question { font-size: 30rpx; line-height: 1.6; margin-top: 16rpx; }
.ellipsis-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.small { font-size: 22rpx; }
.study { padding: 30rpx 24rpx; }
.progress { text-align: center; color: $text-sub; font-size: 26rpx; margin-bottom: 20rpx; }
.question-card { min-height: 200rpx; }
.mb { margin-bottom: 24rpx; }
.think-tip { font-size: 24rpx; color: $text-light; text-align: center; margin-top: 60rpx; }
.answer-panel { margin-top: 20rpx; }
.answer-card { padding: 28rpx; }
.answer-head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 16rpx; border-bottom: 1rpx solid $border; }
.answer-title { font-size: 28rpx; font-weight: 600; }
.answer-note { font-size: 22rpx; color: $text-light; }
.final-answer { font-size: 32rpx; font-weight: 600; line-height: 1.5; color: $primary-deep; margin-top: 16rpx; padding: 20rpx 24rpx; background: $primary-light; border-radius: 14rpx; }
.explanation-box { font-size: 26rpx; line-height: 1.7; color: $text-main; background: #FFF9F2; border-radius: 12rpx; padding: 18rpx 20rpx; }
.answer-label { font-size: 24rpx; color: $text-sub; margin-top: 24rpx; margin-bottom: 12rpx; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 24rpx; color: $primary; margin-right: 16rpx; }
.cause-list { margin-top: 4rpx; }
.cause-item { background: #F5F6F3; border-radius: 12rpx; padding: 16rpx 18rpx; margin-bottom: 14rpx; }
.cause-item-head { display: flex; align-items: center; }
.cause-type { font-size: 22rpx; color: #6F7B74; background: #E3E7E1; border-radius: 100rpx; padding: 4rpx 16rpx; }
.cause-time { font-size: 20rpx; color: $text-light; margin-left: auto; }
.cause-del { font-size: 30rpx; color: $text-light; margin-left: 16rpx; line-height: 1; }
.cause-content { font-size: 24rpx; color: $text-main; line-height: 1.7; margin-top: 10rpx; white-space: pre-line; }
.cause-empty { font-size: 22rpx; }
.cause-add { margin-top: 16rpx; background: #FBF7F0; border-radius: 12rpx; padding: 16rpx; }
.cause-type-pick { display: inline-block; font-size: 22rpx; color: #6F7B74; background: #fff; border: 1rpx solid $border; border-radius: 100rpx; padding: 8rpx 20rpx; }
.cause-input { width: 100%; min-height: 120rpx; font-size: 24rpx; color: $text-main; margin-top: 12rpx; background: #fff; border-radius: 10rpx; padding: 14rpx; line-height: 1.6; box-sizing: border-box; }
.cause-add-btn { text-align: center; font-size: 24rpx; color: #6F7B74; background: #E3E7E1; border-radius: 100rpx; padding: 12rpx 0; margin-top: 12rpx; }
.open-btn { display: flex; align-items: center; height: 96rpx; padding: 0 24rpx; background: #F8F2EB; border-radius: 12rpx; margin-top: 20rpx; }
.open-icon { font-size: 36rpx; margin-right: 20rpx; }
.open-text { flex: 1; font-size: 28rpx; color: $text-main; }
.open-arrow { font-size: 40rpx; color: $text-light; }
.action { margin-top: 20rpx; }
.grade-row { display: flex; margin-top: 24rpx; gap: 16rpx; }
.grade-btn { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 120rpx; border-radius: 16rpx; font-size: 26rpx; font-weight: 500; }
.grade-ic { font-size: 36rpx; line-height: 1; margin-bottom: 8rpx; }
.grade-red { background: #FAEAE5; color: $danger; }
.grade-yellow { background: #FBF1DE; color: #A97C37; }
.grade-green { background: #E7EFE9; color: $success; }
.quit { text-align: center; color: $text-light; font-size: 24rpx; margin-top: 30rpx; }
</style>
