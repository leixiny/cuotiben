<template>
  <view class="page">
    <view class="hero">
      <view class="hero-deco hero-ring"></view>
      <view class="hero-deco hero-star">✦</view>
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
      <view class="date-filter">
        <text class="date-filter-label">录入日期</text>
        <picker mode="date" :value="dateFilter" @change="onDateFilter">
          <view class="date-filter-value">{{ dateFilter || '全部日期' }}</view>
        </picker>
        <text v-if="dateFilter" class="date-filter-clear" @tap="dateFilter = ''; applyFilter()">清除</text>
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
      <view class="empty-desc">{{ list.length === 0 ? '还没有错题，点右下角拍照添加第一道吧' : '换个关键词、日期或科目试试' }}</view>
    </view>

    <view v-else class="list">
      <block v-for="g in grouped" :key="g.subject">
        <view class="group-head">
          <text class="group-name">{{ g.subject }}</text>
          <text class="group-count">{{ g.items.length }} 道</text>
        </view>
        <view
          class="card item"
          v-for="item in g.items"
          :key="item.id"
          @tap="openDetail(item.id)"
        >
          <view class="row between">
            <view class="row">
              <text class="tag tag-gray">{{ item.qtype }}</text>
              <text v-if="item.mastery" class="tag tag-green">已掌握</text>
              <text v-else-if="item.confidence < 0.7" class="tag tag-orange">待确认</text>
            </view>
            <text class="light date">录入 {{ item.entry_date || shortDate(item.created_at) }}</text>
          </view>
          <view class="question ellipsis-2">{{ item.question }}</view>
          <view class="row knowledge-row">
            <text v-for="k in item.knowledge" :key="k" class="k-tag">#{{ k }}</text>
          </view>
        </view>
      </block>
    </view>

    <view class="fab" @tap="goAdd">
      <text class="fab-plus">＋</text>
    </view>
  </view>
</template>

<script>
import db from '../../utils/db.js'
import ai from '../../utils/ai.js'

export default {
  data() {
    return {
      list: [],
      filtered: [],
      keyword: '',
      subject: '全部',
      dateFilter: '',
      stats: { total: 0, mastered: 0, pending: 0 }
    }
  },
  computed: {
    subjects() {
      const present = Array.from(new Set(this.list.map(x => x.subject).filter(Boolean)))
      return ['全部'].concat(Array.from(new Set(ai.SUBJECTS.concat(present))))
    },
    grouped() {
      const map = {}
      this.filtered.forEach(item => {
        const key = item.subject || '其他'
        if (!map[key]) map[key] = []
        map[key].push(item)
      })
      return Object.keys(map).sort((a, b) => {
        const ia = ai.SUBJECTS.indexOf(a)
        const ib = ai.SUBJECTS.indexOf(b)
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
      }).map(key => ({ subject: key, items: map[key] }))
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
        const dateOk = !this.dateFilter || (item.entry_date || String(item.created_at || '').slice(0, 10)) === this.dateFilter
        const kwOk = !kw ||
          item.question.toLowerCase().includes(kw) ||
          item.knowledge.some(k => k.toLowerCase().includes(kw))
        return subjectOk && dateOk && kwOk
      })
    },
    onDateFilter(e) {
      this.dateFilter = e.detail.value
      this.applyFilter()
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
  position: relative;
  overflow: hidden;
  background: linear-gradient(112deg, #DFE8E1 0%, #EFE3D5 48%, #F4DACE 100%);
  padding: 40rpx 32rpx 120rpx;
  color: #4A3F38;
  border-radius: 0 0 48rpx 48rpx;
}
.hero-deco { position: absolute; pointer-events: none; }
.hero-ring {
  width: 240rpx; height: 240rpx;
  border: 32rpx solid rgba(255, 255, 255, 0.28);
  border-radius: 50%; right: -60rpx; top: -110rpx;
}
.hero-star { right: 60rpx; top: 38rpx; font-size: 34rpx; color: rgba(158, 118, 82, 0.5); }
.hero-title { position: relative; z-index: 1; font-size: 44rpx; font-weight: 600; letter-spacing: 1rpx; }
.hero-sub { position: relative; z-index: 1; font-size: 24rpx; opacity: 0.72; margin-top: 8rpx; }
.hero-stats { position: relative; z-index: 1; display: flex; margin-top: 36rpx; }
.stat { flex: 1; display: flex; flex-direction: column; }
.stat-num { font-size: 44rpx; font-weight: 600; }
.stat-label { font-size: 22rpx; opacity: 0.72; margin-top: 4rpx; }
.toolbar { margin-top: -70rpx; padding: 0 24rpx; position: relative; z-index: 2; }
.search-box {
  display: flex; align-items: center;
  background: $card; border-radius: 24rpx;
  padding: 0 24rpx; height: 88rpx;
  border: 1rpx solid rgba(255,255,255,0.9);
  box-shadow: 0 10rpx 30rpx rgba(112,82,58,0.1);
}
.search-icon { font-size: 28rpx; margin-right: 16rpx; }
.search-input { flex: 1; font-size: 28rpx; }
.search-clear { font-size: 40rpx; color: $text-light; padding: 0 8rpx; }
.date-filter {
  display: flex; align-items: center;
  margin-top: 16rpx; padding: 0 20rpx;
  height: 72rpx; background: $card;
  border: 1rpx solid $border; border-radius: 100rpx;
}
.date-filter-label { font-size: 24rpx; color: $text-sub; margin-right: 16rpx; }
.date-filter-value { flex: 1; font-size: 26rpx; color: $text-main; }
.date-filter-clear { font-size: 24rpx; color: $primary-deep; padding-left: 16rpx; }
.filter-row { white-space: nowrap; margin-top: 20rpx; }
.filter-chip {
  display: inline-block; padding: 12rpx 28rpx;
  background: $card; color: $text-sub;
  border-radius: 100rpx; font-size: 26rpx;
  margin-right: 16rpx; border: 1rpx solid $border;
}
.filter-chip.active { background: linear-gradient(100deg, #C88D78, #B87F6C); color: #fff; border-color: transparent; }
.list { margin-top: 20rpx; }
.group-head {
  display: flex; align-items: center; justify-content: space-between;
  margin: 24rpx 24rpx 4rpx; padding-left: 8rpx;
}
.group-name { font-size: 26rpx; font-weight: 600; color: $primary-deep; }
.group-count { font-size: 22rpx; color: $text-light; }
.item { padding: 28rpx; }
.question { font-size: 30rpx; line-height: 1.6; margin: 20rpx 0 16rpx; color: $text-main; }
.ellipsis-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.date { font-size: 22rpx; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 22rpx; color: $primary-deep; margin-right: 14rpx; }
.fab {
  position: fixed; right: 40rpx; bottom: 60rpx;
  width: 108rpx; height: 108rpx; border-radius: 50%;
  background: linear-gradient(135deg, #CB927D, #B87F6C);
  color: #fff; border: 6rpx solid rgba(255,255,255,0.75);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 10rpx 28rpx rgba(184,127,108,0.32);
  z-index: 10;
}
.fab-plus { font-size: 64rpx; line-height: 1; font-weight: 300; }
</style>
