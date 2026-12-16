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
            <text class="answer-title">答案区</text>
            <text class="answer-note">点击各项打开查看</text>
          </view>
          <view class="answer-label">知识点</view>
          <view class="row knowledge-row">
            <text v-for="k in currentItem.knowledge" :key="k" class="k-tag">#{{ k }}</text>
            <text v-if="currentItem.knowledge.length === 0" class="light">未标注知识点</text>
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
        <view class="btn-row">
          <view class="half-btn btn-ghost" @tap="mark(false)">再复习</view>
          <view class="half-btn btn-primary" @tap="mark(true)">已掌握</view>
        </view>
      </view>
      <view class="quit" @tap="mode = 'list'">退出复习</view>
    </view>
  </view>
</template>

<script>
import db from '../../utils/db.js'

export default {
  data() {
    return {
      pending: [],
      mode: 'list',
      queue: [],
      current: 0,
      showAnswer: false
    }
  },
  computed: {
    currentItem() {
      return this.queue[this.current] || { subject: '', qtype: '', question: '', knowledge: [], image: '' }
    }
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
      this.mode = 'study'
    },
    startOne(id) {
      const item = this.pending.find(x => String(x.id) === String(id))
      if (!item) return
      this.queue = [item]
      this.current = 0
      this.showAnswer = false
      this.mode = 'study'
    },
    mark(mastered) {
      const item = this.currentItem
      db.addReview(item.id, mastered ? '已掌握' : '再复习').then(() => {
        if (mastered) return db.update(item.id, { mastery: 1 })
      }).then(() => {
        if (this.current < this.queue.length - 1) {
          this.current++
          this.showAnswer = false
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
.question-card { min-height: 400rpx; }
.mb { margin-bottom: 24rpx; }
.think-tip { font-size: 24rpx; color: $text-light; text-align: center; margin-top: 60rpx; }
.answer-panel { margin-top: 20rpx; }
.answer-card { padding: 28rpx; }
.answer-head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 16rpx; border-bottom: 1rpx solid $border; }
.answer-title { font-size: 28rpx; font-weight: 600; }
.answer-note { font-size: 22rpx; color: $text-light; }
.answer-label { font-size: 24rpx; color: $text-sub; margin-top: 24rpx; margin-bottom: 12rpx; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 24rpx; color: $primary; margin-right: 16rpx; }
.open-btn { display: flex; align-items: center; height: 96rpx; padding: 0 24rpx; background: #F7F8FA; border-radius: 12rpx; margin-top: 20rpx; }
.open-icon { font-size: 36rpx; margin-right: 20rpx; }
.open-text { flex: 1; font-size: 28rpx; color: $text-main; }
.open-arrow { font-size: 40rpx; color: $text-light; }
.action { margin-top: 20rpx; }
.btn-row { display: flex; margin-top: 20rpx; }
.half-btn { flex: 1; text-align: center; border-radius: 12rpx; height: 88rpx; line-height: 88rpx; font-size: 28rpx; }
.half-btn:first-child { margin-right: 20rpx; }
.quit { text-align: center; color: $text-light; font-size: 24rpx; margin-top: 30rpx; }
</style>
