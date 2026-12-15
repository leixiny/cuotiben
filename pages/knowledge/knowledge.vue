<template>
  <view class="page">
    <view class="card add-card">
      <view class="form-label">手动添加知识点</view>
      <view class="row">
        <input class="form-input grow" v-model="name" placeholder="知识点名称" />
        <picker :range="subjects" :value="subjectIdx" @change="onSubject">
          <view class="subject-pick">{{ subject }}</view>
        </picker>
      </view>
      <view class="btn-primary add-btn" @tap="add">添加</view>
    </view>

    <view v-if="grouped.length === 0" class="empty">
      <view class="empty-icon">🏷️</view>
      <view class="empty-title">还没有知识点</view>
      <view class="empty-desc">录入错题时 AI 会自动归类知识点，也可以在这里手动添加</view>
    </view>

    <view v-else>
      <view class="card group" v-for="g in grouped" :key="g.subject">
        <view class="group-title row between">
          <text>{{ g.subject }}</text>
          <text class="light small">{{ g.items.length }} 个</text>
        </view>
        <view class="tag-list">
          <view class="kp" v-for="k in g.items" :key="k.id">
            <text class="kp-name">{{ k.name }}</text>
            <text class="kp-del" @tap="remove(k)">×</text>
          </view>
        </view>
      </view>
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
      name: '',
      subject: '数学',
      subjects: ai.SUBJECTS
    }
  },
  computed: {
    subjectIdx() { return this.subjects.indexOf(this.subject) },
    grouped() {
      const map = {}
      this.list.forEach(k => {
        const s = k.subject || '其他'
        if (!map[s]) map[s] = { subject: s, items: [] }
        map[s].items.push(k)
      })
      return Object.values(map)
    }
  },
  onShow() { this.load() },
  methods: {
    load() {
      db.init().then(() => db.knowledgeList()).then(list => { this.list = list || [] })
    },
    onSubject(e) { this.subject = this.subjects[Number(e.detail.value)] },
    add() {
      const name = this.name.trim()
      if (!name) {
        uni.showToast({ title: '请输入知识点名称', icon: 'none' })
        return
      }
      db.addKnowledge(name, this.subject).then(() => {
        this.name = ''
        uni.showToast({ title: '已添加', icon: 'success' })
        this.load()
      })
    },
    remove(k) {
      uni.showModal({
        title: '删除知识点',
        content: '只删除知识点标签，不影响已录入的错题。确认删除？',
        success: res => {
          if (res.confirm) db.removeKnowledge(k.id).then(() => this.load())
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.page { padding-bottom: 60rpx; }
.add-card { padding: 28rpx; }
.subject-pick { background: $primary-light; color: $primary; padding: 18rpx 20rpx; border-radius: 12rpx; font-size: 26rpx; margin-left: 16rpx; }
.add-btn { margin-top: 20rpx; }
.group { padding: 28rpx; }
.group-title { font-size: 30rpx; font-weight: 600; margin-bottom: 20rpx; }
.small { font-size: 22rpx; }
.tag-list { display: flex; flex-wrap: wrap; }
.kp { display: flex; align-items: center; background: $primary-light; color: $primary; border-radius: 100rpx; padding: 12rpx 20rpx; margin: 0 16rpx 16rpx 0; }
.kp-name { font-size: 26rpx; }
.kp-del { font-size: 32rpx; margin-left: 12rpx; line-height: 1; opacity: 0.6; }
</style>
