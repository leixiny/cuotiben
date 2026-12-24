<template>
  <view class="page">
    <view class="hero">
      <view class="hero-deco hero-ring"></view>
      <view class="hero-deco hero-star">✦</view>
      <view class="hero-title">温故错题本</view>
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
        <view class="search-icon"><view class="search-icon-handle"></view></view>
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
    </view>

    <view class="subject-section">
      <view class="section-head">
        <view class="section-title">
          <text class="section-bar"></text>
          <text>科目分类</text>
        </view>
        <text class="section-more" @tap="resetSubject">{{ subject === '全部' ? '共 ' + (subjects.length - 1) + ' 类' : '查看全部 ›' }}</text>
      </view>
      <view class="subject-grid">
        <view
          v-for="s in subjects"
          :key="s"
          class="subject-card"
          :class="{ selected: subject === s }"
          @tap="onSubject(s)"
        >
          <view class="subject-cover" :style="{ background: coverOf(s).bg }">
            <view class="sticker-sheet">
              <text class="sticker-symbol sticker-symbol-a">{{ coverOf(s).mark }}</text>
              <text class="sticker-symbol sticker-symbol-b">✦</text>
              <text class="sticker-symbol sticker-symbol-c">✎</text>
              <text class="sticker-symbol sticker-symbol-d">▱</text>
              <text class="sticker-badge">学</text>
              <text class="sticker-word" :style="{ fontSize: coverOf(s).fontSize }">{{ coverOf(s).short }}</text>
            </view>
            <text v-if="subject === s" class="cover-check">✓</text>
          </view>
          <view class="subject-meta">
            <text class="subject-name">{{ s }}</text>
            <view class="subject-meta-right">
              <text class="subject-count">{{ subjectCount(s) }} 道</text>
              <text class="subject-arrow">›</text>
            </view>
          </view>
        </view>
      </view>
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

export default {
  data() {
    return {
      list: [],
      filtered: [],
      keyword: '',
      subject: '全部',
      dateFilter: '',
      stats: { total: 0, mastered: 0, pending: 0 },
      covers: {
        '全部': { bg: 'linear-gradient(135deg,#E4E6E2,#C4C9C1)', mark: '✦', label: '全部错题' },
        '其他': { bg: 'linear-gradient(135deg,#E3E1DC,#C5C1B9)', mark: '✧', label: '其他' }
      },
      palette: [
        'linear-gradient(135deg,#E0E7E1,#B9C9BD)',
        'linear-gradient(135deg,#DAE2E8,#B4C3CE)',
        'linear-gradient(135deg,#E6E1D8,#CBC2B3)',
        'linear-gradient(135deg,#E3DFE4,#C3BAC7)',
        'linear-gradient(135deg,#DDE5E3,#B6C6C3)',
        'linear-gradient(135deg,#E8E3D6,#C9C0AC)',
        'linear-gradient(135deg,#DFE0E5,#BCBEC9)',
        'linear-gradient(135deg,#E5DFD8,#C6BBB0)'
      ],
      subjectStyles: [
        { keys: ['数学', '高数', '高等数学', '线性代数', '代数', '概率', '统计', '离散'], mark: '∑', bg: 'linear-gradient(135deg,#E0E7E1,#B9C9BD)' },
        { keys: ['物理', '力学', '电磁', '量子'], mark: '⌁', bg: 'linear-gradient(135deg,#DAE2E8,#B4C3CE)' },
        { keys: ['化学', '有机', '无机', '分析化学'], mark: '⚗', bg: 'linear-gradient(135deg,#E6E1D8,#CBC2B3)' },
        { keys: ['生物', '遗传', '解剖', '生理', '病理', '药理', '医学'], mark: '❧', bg: 'linear-gradient(135deg,#DDE5E3,#B6C6C3)' },
        { keys: ['计算机', '数据结构', '算法', '操作系统', '计算机网络', '数据库', '编译', '软件', '编程', '机器学习'], mark: '⌘', bg: 'linear-gradient(135deg,#DAE2E8,#B4C3CE)' },
        { keys: ['英语', '外语', '日语', '法语', '德语', '翻译'], mark: 'Aa', bg: 'linear-gradient(135deg,#E8E3D6,#C9C0AC)' },
        { keys: ['语文', '文学', '汉语', '古代', '写作'], mark: '文', bg: 'linear-gradient(135deg,#E3DFE4,#C3BAC7)' },
        { keys: ['经济', '金融', '会计', '财务', '管理', '市场营销', '商科'], mark: '¥', bg: 'linear-gradient(135deg,#E6E1D8,#CBC2B3)' },
        { keys: ['民法', '刑法', '法理', '宪法', '行政法', '法律'], mark: '⚖', bg: 'linear-gradient(135deg,#E5DFD8,#C6BBB0)' },
        { keys: ['历史', '近代史', '党史'], mark: '卷', bg: 'linear-gradient(135deg,#E8E3D6,#C9C0AC)' },
        { keys: ['地理', '测绘', '地图'], mark: '◎', bg: 'linear-gradient(135deg,#DDE5E3,#B6C6C3)' },
        { keys: ['政治', '马原', '毛概', '思修', '马克思', '思想政治'], mark: '§', bg: 'linear-gradient(135deg,#DFE0E5,#BCBEC9)' },
        { keys: ['工程', '机械', '电路', '电子', '信号', '控制', '材料', '土木'], mark: '⚙', bg: 'linear-gradient(135deg,#E4E6E2,#C4C9C1)' }
      ]
    }
  },
  computed: {
    subjects() {
      const present = Array.from(new Set(this.list.map(x => String(x.subject || '其他').trim()).filter(Boolean)))
      return ['全部'].concat(present)
    },
    grouped() {
      const map = {}
      this.filtered.forEach(item => {
        const key = String(item.subject || '其他').trim() || '其他'
        if (!map[key]) map[key] = []
        map[key].push(item)
      })
      const dateOf = x => String(x.entry_date || String(x.created_at || '').slice(0, 10))
      const timeOf = x => String(x.created_at || '')
      const compare = (a, b) => {
        const da = dateOf(a)
        const dbt = dateOf(b)
        if (da !== dbt) return da > dbt ? -1 : 1
        const ca = timeOf(a)
        const cb = timeOf(b)
        if (ca !== cb) return ca > cb ? -1 : 1
        return Number(b.id || 0) - Number(a.id || 0)
      }
      return Object.keys(map).sort((a, b) => {
        const diff = map[b].length - map[a].length
        return diff || a.localeCompare(b, 'zh-CN')
      }).map(key => ({ subject: key, items: map[key].sort(compare) }))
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
    onSubject(s) {
      uni.navigateTo({ url: '/pages/subject/subject?subject=' + encodeURIComponent(s) })
    },
    resetSubject() {
      this.subject = '全部'
      this.applyFilter()
    },
    coverOf(s) {
      let style
      if (this.covers[s]) {
        style = this.covers[s]
      } else {
        const matched = this.subjectStyles.find(item => item.keys.some(key => s.includes(key)))
        if (matched) {
          style = { bg: matched.bg, mark: matched.mark, label: s }
        } else {
          let sum = 0
          for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i)
          style = { bg: this.palette[sum % this.palette.length], mark: s.slice(0, 2).toUpperCase(), label: s }
        }
      }
      const short = style.label.length > 4 ? style.label.slice(0, 4) : style.label
      const fontSize = short.length >= 4 ? '40rpx' : short.length === 3 ? '50rpx' : '58rpx'
      return Object.assign({}, style, { short, fontSize })
    },
    subjectCount(s) {
      if (s === '全部') return this.list.length
      return this.list.filter(item => item.subject === s).length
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

<style scoped>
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
  background: #FFFCF8; border-radius: 24rpx;
  padding: 0 24rpx; height: 88rpx;
  border: 1rpx solid rgba(255,255,255,0.9);
  box-shadow: 0 10rpx 30rpx rgba(112,82,58,0.1);
}
.search-icon { position: relative; width: 28rpx; height: 28rpx; margin-right: 18rpx; border: 3rpx solid #4A403A; border-radius: 50%; flex-shrink: 0; }
.search-icon-handle { position: absolute; right: -9rpx; bottom: -7rpx; width: 3rpx; height: 18rpx; background: #4A403A; border-radius: 3rpx; transform: rotate(-45deg); transform-origin: top center; }
.search-input { flex: 1; font-size: 28rpx; }
.search-clear { font-size: 40rpx; color: #A79D94; padding: 0 8rpx; }
.date-filter {
  display: flex; align-items: center;
  margin-top: 16rpx; padding: 0 20rpx;
  height: 72rpx; background: #FFFCF8;
  border: 1rpx solid #EDE4DA; border-radius: 100rpx;
}
.date-filter-label { font-size: 24rpx; color: #7A7068; margin-right: 16rpx; }
.date-filter-value { flex: 1; font-size: 26rpx; color: #3D352F; }
.date-filter-clear { font-size: 24rpx; color: #8F5C4C; padding-left: 16rpx; }
.filter-row { white-space: nowrap; margin-top: 20rpx; }
.filter-chip {
  display: inline-block; padding: 12rpx 28rpx;
  background: #FFFCF8; color: #7A7068;
  border-radius: 100rpx; font-size: 26rpx;
  margin-right: 16rpx; border: 1rpx solid #EDE4DA;
}
.filter-chip.active { background: linear-gradient(100deg, #E3BCB4, #D6A9A1); color: #fff; border-color: transparent; }
.subject-section { margin-top: 28rpx; }
.section-head {
  display: flex; align-items: center; justify-content: space-between;
  margin: 0 32rpx 16rpx;
}
.section-title { display: flex; align-items: center; font-size: 30rpx; font-weight: 600; color: #3D352F; }
.section-bar { width: 8rpx; height: 32rpx; background: linear-gradient(180deg, #E3BCB4, #D6A9A1); border-radius: 8rpx; margin-right: 14rpx; }
.section-more { font-size: 24rpx; color: #A79D94; }
.subject-grid {
  display: grid; grid-template-columns: repeat(2, 1fr);
  gap: 20rpx; padding: 0 24rpx;
}
.subject-card {
  background: #FFFCF8; border-radius: 24rpx; overflow: hidden;
  border: 2rpx solid transparent;
  box-shadow: 0 8rpx 24rpx rgba(112,82,58,0.08);
}
.subject-card.selected { border-color: #D6A9A1; box-shadow: 0 10rpx 28rpx rgba(214,169,161,0.32); }
.subject-cover {
  position: relative; height: 190rpx; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
}
.subject-cover::before { content: ''; position: absolute; left: -74rpx; bottom: -96rpx; width: 230rpx; height: 230rpx; border: 26rpx solid rgba(255,255,255,0.20); border-radius: 50%; z-index: 0; }
.subject-cover::after { content: ''; position: absolute; right: 28rpx; top: -42rpx; width: 92rpx; height: 92rpx; border-radius: 50%; background: rgba(255,255,255,0.16); z-index: 0; }
.sticker-sheet {
  position: relative; z-index: 1; width: 286rpx; height: 138rpx;
  border-radius: 42rpx 48rpx 40rpx 46rpx;
  background: linear-gradient(160deg, #FFFDF8 0%, #F6F5F0 100%);
  border: 5rpx solid rgba(255,255,255,0.96);
  box-shadow: 0 6rpx 0 rgba(120,132,124,0.10), 0 14rpx 24rpx rgba(100,104,96,0.12);
  transform: rotate(-2deg);
  display: flex; align-items: center; justify-content: center;
}
.sticker-sheet::before {
  content: ''; position: absolute; top: -11rpx; right: -11rpx; bottom: -11rpx; left: -11rpx;
  border: 2rpx dashed rgba(126,138,132,0.45);
  border-radius: 50rpx;
}
.sticker-word {
  position: relative; z-index: 3; max-width: 250rpx;
  color: #6F7B74; font-weight: 800; letter-spacing: 4rpx; line-height: 1.1;
  text-align: center; white-space: nowrap;
  text-shadow: 0 2rpx 8rpx rgba(100,104,96,0.18);
}
.sticker-symbol { position: absolute; z-index: 2; font-weight: 600; line-height: 1; }
.sticker-symbol-a { left: 20rpx; top: 14rpx; font-size: 30rpx; color: #95A6A0; }
.sticker-symbol-b { right: 22rpx; top: 16rpx; font-size: 24rpx; color: #B2A894; }
.sticker-symbol-c { left: 26rpx; bottom: 16rpx; font-size: 24rpx; color: #9BAAB8; }
.sticker-symbol-d { right: 24rpx; bottom: 14rpx; font-size: 28rpx; color: #A9A0A8; }
.sticker-badge {
  position: absolute; z-index: 2; right: 18rpx; top: 48rpx;
  width: 42rpx; height: 42rpx; border-radius: 50%;
  background: rgba(126,138,132,0.16); color: #6C7A72;
  border: 2rpx solid rgba(255,255,255,0.9);
  font-size: 22rpx; display: flex; align-items: center; justify-content: center;
}
.cover-check {
  position: absolute; z-index: 4; right: 18rpx; top: 18rpx;
  width: 40rpx; height: 40rpx; border-radius: 50%;
  background: #D6A9A1; color: #fff;
  font-size: 24rpx; display: flex; align-items: center; justify-content: center;
}
.subject-meta {
  display: flex; align-items: center; justify-content: space-between;
  padding: 18rpx 24rpx;
}
.subject-name { font-size: 28rpx; color: #3D352F; font-weight: 500; }
.subject-meta-right { display: flex; align-items: center; }
.subject-count { font-size: 22rpx; color: #A79D94; }
.subject-arrow { font-size: 30rpx; color: #B87F6C; margin-left: 8rpx; line-height: 1; }
.list { margin-top: 20rpx; }
.group-head {
  display: flex; align-items: center; justify-content: space-between;
  margin: 24rpx 24rpx 4rpx; padding-left: 8rpx;
}
.group-name { font-size: 26rpx; font-weight: 600; color: #8F5C4C; }
.group-count { font-size: 22rpx; color: #A79D94; }
.item { padding: 28rpx; }
.question { font-size: 30rpx; line-height: 1.6; margin: 20rpx 0 16rpx; color: #3D352F; }
.ellipsis-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.date { font-size: 22rpx; }
.knowledge-row { flex-wrap: wrap; }
.k-tag { font-size: 22rpx; color: #8F5C4C; margin-right: 14rpx; }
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
