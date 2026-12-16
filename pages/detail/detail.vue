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
          <text class="light small">{{ item.created_at | date }}</text>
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
        <view class="section-title">编辑内容</view>
        <view class="form-item">
          <text class="form-label">题干</text>
          <textarea class="form-input form-textarea" v-model="edit.question" />
        </view>
        <view class="form-item">
          <text class="form-label">科目</text>
          <picker :range="subjects" :value="subjectIdx" @change="onSubject">
            <view class="form-input">{{ edit.subject }}</view>
          </picker>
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
      edit: { question: '', subject: '数学', qtype: '解答题', knowledgeText: '' },
      subjects: ai.SUBJECTS,
      qtypes: ai.QTYPES
    }
  },
  filters: {
    date(s) { return s ? String(s).slice(0, 16).replace('T', ' ') : '' }
  },
  computed: {
    subjectIdx() { return this.subjects.indexOf(this.edit.subject) },
    qtypeIdx() { return this.qtypes.indexOf(this.edit.qtype) }
  },
  onLoad(options) {
    this.id = options.id
  },
  onShow() {
    this.load()
  },
  methods: {
    load() {
      db.init().then(() => Promise.all([db.byId(this.id), db.reviewList()])).then(([item, reviews]) => {
        this.item = item
        this.reviews = (reviews || []).filter(r => String(r.mistake_id) === String(this.id))
        if (item) {
          this.edit = {
            question: item.question,
            subject: item.subject,
            qtype: item.qtype,
            knowledgeText: item.knowledge.join(',')
          }
        }
      })
    },
    onSubject(e) { this.edit.subject = this.subjects[Number(e.detail.value)] },
    onQtype(e) { this.edit.qtype = this.qtypes[Number(e.detail.value)] },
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
      const knowledge = this.edit.knowledgeText.split(/[,，]/).map(x => x.trim()).filter(Boolean).slice(0, 3)
      db.update(this.id, {
        question: this.edit.question,
        subject: this.edit.subject,
        qtype: this.edit.qtype,
        knowledge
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
    confirmDelete() {
      uni.showModal({
        title: '确认删除',
        content: '删除后这道错题和它的复习记录都会消失，且无法恢复。',
        confirmColor: '#EF4444',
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
.image { width: 100%; height: 400rpx; background: #F3F4F6; border-radius: 12rpx; }
.image-hint { font-size: 22rpx; color: $text-light; text-align: center; margin-top: 8rpx; }
.empty-mini { font-size: 24rpx; color: $text-light; background: #F9FAFB; border-radius: 12rpx; padding: 32rpx 24rpx; text-align: center; line-height: 1.6; }
.re-upload { font-size: 26rpx; color: $primary; text-align: center; padding: 24rpx 0 4rpx; }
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
.review-history { margin-top: 30rpx; border-top: 1rpx solid $border; padding-top: 10rpx; }
.review-row { display: flex; justify-content: space-between; padding: 12rpx 0; font-size: 24rpx; }
.ok { color: $success; }
.again { color: $warning; }
.delete-btn { text-align: center; font-size: 28rpx; }
</style>
