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
        <view v-if="!showAnswer" class="think-tip">先在心里回想答案，再点击下方按钮</view>
        <view v-else class="answer">
          <view class="answer-label">知识点</view>
          <view class="row knowledge-row">
            <text v-for="k in currentItem.knowledge" :key="k" class="k-tag">#{{ k }}</text>
            <text v-if="currentItem.knowledge.length === 0" class="light">未标注知识点</text>
          </view>
          <view class="answer-label answer-gap">原题照片</view>
          <view v-if="currentItem.image" class="image-wrap" @tap="preview('question')">
            <image :src="currentItem.image" mode="aspectFit" class="image" />
            <view class="image-hint">点击放大</view>
          </view>
          <view v-else class="light small">未拍摄原题</view>
          <view class="answer-label answer-gap">解析图</view>
          <view v-if="currentItem.analysis" class="image-wrap" @tap="preview('analysis')">
            <image :src="currentItem.analysis" mode="aspectFit" class="image" />
            <view class="image-hint">点击放大</view>
          </view>
          <view v-else class="light small">还没有解析图</view>
        </view>
      </view>

      <view v-if="!showAnswer" class="btn-primary action" @tap="showAnswer = true">显示答案</view>
      <view v-else class="btn-row">
        <view class="half-btn btn-ghost" @tap="mark(false)">再复习</view>
        <view class="half-btn btn-primary" @tap="mark(true)">已掌握</view>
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
      if (url) uni.previewImage({ urls: [url] })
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
.answer { margin-top: 30rpx; padding-top: 24rpx; border-top: 1rpx solid $border; }
.answer-label { font-size: 24rpx; color: $text-sub; margin-bottom: 12rpx; }
.answer-gap { margin-top: 24rpx; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 24rpx; color: $primary; margin-right: 16rpx; }
.image-wrap { margin-top: 12rpx; }
.image { width: 100%; height: 280rpx; background: #F3F4F6; border-radius: 12rpx; }
.image-hint { font-size: 20rpx; color: $text-light; text-align: center; margin-top: 6rpx; }
.action { margin-top: 20rpx; }
.btn-row { display: flex; margin-top: 20rpx; }
.half-btn { flex: 1; text-align: center; border-radius: 12rpx; height: 88rpx; line-height: 88rpx; font-size: 28rpx; }
.half-btn:first-child { margin-right: 20rpx; }
.quit { text-align: center; color: $text-light; font-size: 24rpx; margin-top: 30rpx; }
</style>
