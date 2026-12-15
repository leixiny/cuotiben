<template>
  <view class="page">
    <view class="hero">
      <view class="hero-title">我的错题本</view>
      <view class="hero-sub">拍照录入 · AI 归类 · 间隔复习</view>
      <view class="hero-stats">
        <view class="stat">
          <text class="stat-num">{{ stats.total }}</text>
          <text class="stat-label">总错题</text>
        </view>
        <view class="stat">
          <text class="stat-num">{{ stats.pending }}</text>
          <text class="stat-label">待掌握</text>
        </view>
        <view class="stat">
          <text class="stat-num">{{ stats.mastered }}</text>
          <text class="stat-label">已掌握</text>
        </view>
      </view>
    </view>

    <view class="toolbar">
      <view class="search-box">
        <text class="search-icon">🔍</text>
        <input class="search-input" v-model="keyword" placeholder="搜索题干或知识点" @input="applyFilter" />
        <text v-if="keyword" class="search-clear" @tap="keyword='';applyFilter()">×</text>
      </view>
      <scroll-view scroll-x class="filter-row">
        <view
          v-for="s in subjects"
          :key="s"
          class="filter-chip"
          :class="{ active: subject === s }"
          @tap="subject = s; applyFilter()"
        >{{ s }}</view>
      </scroll-view>
    </view>

    <view v-if="filtered.length === 0" class="empty">
      <view class="empty-icon">📷</view>
      <view class="empty-title">{{ list.length === 0 ? '还没有错题' : '没有找到相关内容' }}</view>
      <view class="empty-desc">{{ list.length === 0 ? '还没有错题，点右下角拍照添加第一道吧' : '换个关键词或科目试试' }}</view>
    </view>

    <view v-else class="list">
      <view
        class="card item"
        v-for="item in filtered"
        :key="item.id"
        @tap="openDetail(item.id)"
      >
        <view class="row between">
          <view class="row">
            <text class="tag">{{ item.subject }}</text>
            <text class="tag tag-gray">{{ item.qtype }}</text>
            <text v-if="item.mastery" class="tag tag-green">已掌握</text>
            <text v-else-if="item.confidence < 0.7" class="tag tag-orange">待确认</text>
          </view>
          <text class="light date">{{ shortDate(item.created_at) }}</text>
        </view>
        <view class="question ellipsis-2">{{ item.question }}</view>
        <view class="row knowledge-row">
          <text v-for="k in item.knowledge" :key="k" class="k-tag">#{{ k }}</text>
        </view>
      </view>
    </view>

    <view class="fab" @tap="goAdd">
      <text class="fab-plus">＋</text>
    </view>
  </view>
</template>

<script>
import db from '../../utils/db.js'

export default {
  data() {
    return {
      list: [],
      filtered: [],
      keyword: '',
      subject: '全部',
      subjects: ['全部', '数学', '语文', '英语', '物理', '化学', '其他'],
      stats: { total: 0, mastered: 0, pending: 0 }
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    load() {
      db.init().then(() => Promise.all([db.list(), db.stats()])).then(([list, stats]) => {
        this.list = list
        this.stats = stats
        this.applyFilter()
      })
    },
    applyFilter() {
      const kw = this.keyword.trim().toLowerCase()
      this.filtered = this.list.filter(item => {
        const subjectOk = this.subject === '全部' || item.subject === this.subject
        const kwOk = !kw ||
          item.question.toLowerCase().includes(kw) ||
          item.knowledge.some(k => k.toLowerCase().includes(kw))
        return subjectOk && kwOk
      })
    },
    openDetail(id) {
      uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
    },
    goAdd() {
      uni.navigateTo({ url: '/pages/add/add' })
    },
    shortDate(s) {
      if (!s) return ''
      return String(s).slice(5, 10)
    }
  }
}
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; padding-bottom: 140rpx; }
.hero {
  background: linear-gradient(135deg, #4A6CF7, #6C8CFB);
  padding: 40rpx 32rpx 120rpx;
  color: #fff;
  border-radius: 0 0 40rpx 40rpx;
}
.hero-title { font-size: 44rpx; font-weight: 600; }
.hero-sub { font-size: 24rpx; opacity: 0.85; margin-top: 8rpx; }
.hero-stats { display: flex; margin-top: 36rpx; }
.stat { flex: 1; display: flex; flex-direction: column; }
.stat-num { font-size: 44rpx; font-weight: 600; }
.stat-label { font-size: 22rpx; opacity: 0.85; margin-top: 4rpx; }
.toolbar { margin-top: -70rpx; padding: 0 24rpx; position: relative; z-index: 2; }
.search-box {
  display: flex; align-items: center;
  background: #fff; border-radius: 16rpx;
  padding: 0 24rpx; height: 88rpx;
  box-shadow: 0 4rpx 20rpx rgba(17,24,39,0.08);
}
.search-icon { font-size: 28rpx; margin-right: 16rpx; }
.search-input { flex: 1; font-size: 28rpx; }
.search-clear { font-size: 40rpx; color: $text-light; padding: 0 8rpx; }
.filter-row { white-space: nowrap; margin-top: 20rpx; }
.filter-chip {
  display: inline-block; padding: 12rpx 28rpx;
  background: #fff; color: $text-sub;
  border-radius: 100rpx; font-size: 26rpx;
  margin-right: 16rpx; border: 1rpx solid $border;
}
.filter-chip.active { background: $primary; color: #fff; border-color: $primary; }
.list { margin-top: 12rpx; }
.item { padding: 28rpx; }
.question { font-size: 30rpx; line-height: 1.6; margin: 20rpx 0 16rpx; color: $text-main; }
.ellipsis-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.date { font-size: 22rpx; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 22rpx; color: $primary; margin-right: 14rpx; }
.fab {
  position: fixed; right: 40rpx; bottom: 60rpx;
  width: 108rpx; height: 108rpx; border-radius: 50%;
  background: $primary; color: #fff;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(74,108,247,0.4);
  z-index: 10;
}
.fab-plus { font-size: 64rpx; line-height: 1; font-weight: 300; }
</style>
