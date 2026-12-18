<template>
  <view class="page">
    <view class="tip">拖动方框，只框住要识别的这一道题。点「使用此区域」或「使用整张照片」后才会正式使用这张照片，原图只保存在本机用于复现。</view>
    <view class="stage-wrap">
      <view class="stage" id="stage">
        <image :src="src" class="img" mode="widthFix" @load="onImgLoad" />
        <view
          v-if="ready"
          class="box"
          :style="boxStyle"
          @touchstart.stop="onTouch('move', $event)"
        >
          <view class="handle nw" @touchstart.stop="onTouch('nw', $event)"></view>
          <view class="handle ne" @touchstart.stop="onTouch('ne', $event)"></view>
          <view class="handle sw" @touchstart.stop="onTouch('sw', $event)"></view>
          <view class="handle se" @touchstart.stop="onTouch('se', $event)"></view>
        </view>
      </view>
    </view>
    <canvas type="2d" id="cropCanvas" class="off-canvas"></canvas>
    <view class="btn-primary" @tap="confirm">使用此区域</view>
    <view class="btn-ghost second" @tap="useFull">使用整张照片</view>
    <view class="btn-ghost second" @tap="retake">重新拍摄</view>
    <view class="cancel" @tap="cancel">取消</view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      src: '',
      original: '',
      target: 'question',
      ready: false,
      imgW: 0,
      imgH: 0,
      stageRect: null,
      box: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
      drag: null
    }
  },
  computed: {
    boxStyle() {
      const b = this.box
      return `left:${b.x * 100}%;top:${b.y * 100}%;width:${b.w * 100}%;height:${b.h * 100}%;`
    }
  },
  onLoad(options) {
    this.src = decodeURIComponent(options.src || '')
    this.original = decodeURIComponent(options.original || options.src || '')
    this.target = options.target || 'question'
  },
  methods: {
    onImgLoad(e) {
      this.imgW = e.detail.width
      this.imgH = e.detail.height
      uni.createSelectorQuery().in(this).select('#stage').boundingClientRect(rect => {
        this.stageRect = rect
        this.ready = true
      }).exec()
    },
    clamp(v, a, b) { return Math.max(a, Math.min(b, v)) },
    point(e) {
      const t = e.touches[0]
      const r = this.stageRect
      return { x: (t.clientX - r.left) / r.width, y: (t.clientY - r.top) / r.height }
    },
    onTouch(h, e) {
      const p = this.point(e)
      this.drag = { h, p, o: { x: this.box.x, y: this.box.y, w: this.box.w, h: this.box.h } }
      this.bindMove()
    },
    bindMove() {
      uni.onTouchMove(this.onMove)
      uni.onTouchEnd(this.onEnd)
    },
    onMove(e) {
      if (!this.drag) return
      const p = this.point(e)
      const d = this.drag
      const dx = p.x - d.p.x
      const dy = p.y - d.p.y
      const o = d.o
      const min = 0.08
      const n = { x: o.x, y: o.y, w: o.w, h: o.h }
      if (d.h === 'move') {
        n.x = this.clamp(o.x + dx, 0, 1 - o.w)
        n.y = this.clamp(o.y + dy, 0, 1 - o.h)
      } else {
        if (d.h.indexOf('w') >= 0) { n.x = this.clamp(o.x + dx, 0, o.x + o.w - min); n.w = o.w - (n.x - o.x) }
        if (d.h.indexOf('e') >= 0) { n.w = this.clamp(o.w + dx, min, 1 - o.x) }
        if (d.h.indexOf('n') >= 0) { n.y = this.clamp(o.y + dy, 0, o.y + o.h - min); n.h = o.h - (n.y - o.y) }
        if (d.h.indexOf('s') >= 0) { n.h = this.clamp(o.h + dy, min, 1 - o.y) }
      }
      this.box = n
    },
    onEnd() {
      this.drag = null
      uni.offTouchMove(this.onMove)
      uni.offTouchEnd(this.onEnd)
    },
    confirm() {
      const b = this.box
      uni.createSelectorQuery().in(this).select('#cropCanvas').fields({ node: true, size: true }).exec(res => {
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const img = canvas.createImage()
        const scale = Math.min(1, 1500 / Math.max(this.imgW, this.imgH))
        const w = Math.round(this.imgW * scale)
        const h = Math.round(this.imgH * scale)
        canvas.width = Math.max(1, Math.round(b.w * w))
        canvas.height = Math.max(1, Math.round(b.h * h))
        img.onload = () => {
          ctx.fillStyle = '#fff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(img, b.x * this.imgW, b.y * this.imgH, b.w * this.imgW, b.h * this.imgH, 0, 0, canvas.width, canvas.height)
          uni.canvasToTempFilePath({
            canvas,
            success: r => {
              uni.$emit('cropDone', { target: this.target, original: this.original, path: r.tempFilePath, cropped: true })
              uni.navigateBack()
            },
            fail: () => uni.showToast({ title: '裁剪失败，请重试', icon: 'none' })
          }, this)
        }
        img.onerror = () => uni.showToast({ title: '图片加载失败', icon: 'none' })
        img.src = this.src
      })
    },
    useFull() {
      uni.$emit('cropDone', { target: this.target, original: this.original, path: this.original, cropped: false })
      uni.navigateBack()
    },
    retake() {
      uni.chooseImage({
        count: 1,
        sourceType: ['camera', 'album'],
        success: res => {
          const p = res.tempFilePaths[0]
          this.ready = false
          this.src = p
          this.original = p
          this.box = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }
        }
      })
    },
    cancel() {
      uni.navigateBack()
    }
  },
  onUnload() {
    uni.offTouchMove(this.onMove)
    uni.offTouchEnd(this.onEnd)
  }
}
</script>

<style lang="scss" scoped>
.page { padding: 24rpx; }
.tip { font-size: 24rpx; color: $text-sub; line-height: 1.6; margin-bottom: 20rpx; }
.stage-wrap { width: 100%; }
.stage { position: relative; width: 100%; background: #111; overflow: hidden; border-radius: 12rpx; }
.img { width: 100%; display: block; }
.box {
  position: absolute; border: 4rpx solid $primary; box-sizing: border-box;
  box-shadow: 0 0 0 2000rpx rgba(0,0,0,0.5);
}
.handle {
  position: absolute; width: 36rpx; height: 36rpx; background: #fff;
  border: 4rpx solid $primary; border-radius: 6rpx; box-sizing: border-box;
}
.handle.nw { left: -20rpx; top: -20rpx; }
.handle.ne { right: -20rpx; top: -20rpx; }
.handle.sw { left: -20rpx; bottom: -20rpx; }
.handle.se { right: -20rpx; bottom: -20rpx; }
.off-canvas { position: fixed; left: -9999rpx; top: -9999rpx; width: 10rpx; height: 10rpx; }
.second { margin-top: 20rpx; }
.cancel { text-align: center; color: $text-light; font-size: 26rpx; padding: 28rpx 0; }
</style>
