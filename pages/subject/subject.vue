<template>
  <view class="page">
    <view class="head">
      <view class="head-title">{{ subject }}</view>
      <view class="head-sub">共 {{ list.length }} 道错题</view>
      <view class="head-back" @tap="goHome">‹ 返回全部分类</view>
    </view>

    <view v-if="!list.length" class="empty">
      <view class="empty-icon">📷</view>
      <view class="empty-title">这个科目还没有错题</view>
      <view class="empty-desc">返回首页，点右下角拍照录入一道吧</view>
    </view>

    <view v-else class="list">
      <view class="card item" v-for="item in list" :key="item.id" @tap="openDetail(item.id)">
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
    </view>
  </view>
</template>

<script>
import db from '../../utils/db.js'

export default {
  data() {
    return {
      subject: '全部',
      list: []
    }
  },
  onLoad(options) {
    const raw = options && options.subject ? options.subject : '全部'
    try {
      this.subject = decodeURIComponent(raw)
    } catch (e) {
      this.subject = raw
    }
    this.load()
  },
  methods: {
    load() {
      db.init().then(() => db.list()).then(list => {
        const target = this.subject
        this.list = list.filter(item => {
          const name = String(item.subject || '其他').trim() || '其他'
          return target === '全部' || name === target
        }).sort((a, b) => {
          const da = String(a.entry_date || String(a.created_at || '').slice(0, 10))
          const db2 = String(b.entry_date || String(b.created_at || '').slice(0, 10))
          if (da !== db2) return da > db2 ? -1 : 1
          const ca = String(a.created_at || '')
          const cb = String(b.created_at || '')
          if (ca !== cb) return ca > cb ? -1 : 1
          return Number(b.id || 0) - Number(a.id || 0)
        })
      })
    },
    openDetail(id) {
      uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
    },
    goHome() {
      uni.navigateBack()
    },
    shortDate(s) {
      if (!s) return ''
      return String(s).slice(5, 10)
    }
  }
}
</script>

<style scoped>
.page { min-height: 100vh; padding-bottom: 60rpx; }
.head {
  padding: 48rpx 32rpx 36rpx;
  background: linear-gradient(112deg, #DFE8E1 0%, #EFE3D5 52%, #F4DACE 100%);
  border-radius: 0 0 48rpx 48rpx;
  color: #4A3F38;
}
.head-title { font-size: 44rpx; font-weight: 600; letter-spacing: 1rpx; }
.head-sub { font-size: 24rpx; opacity: 0.72; margin-top: 8rpx; }
.head-back { display: inline-block; margin-top: 28rpx; font-size: 24rpx; color: #8F5C4C; }
.list { margin-top: 8rpx; }
.item { padding: 28rpx; }
.question { font-size: 30rpx; line-height: 1.6; margin: 20rpx 0 16rpx; color: #3D352F; }
.ellipsis-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.date { font-size: 22rpx; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 22rpx; color: #8F5C4C; margin-right: 14rpx; }
</style>
