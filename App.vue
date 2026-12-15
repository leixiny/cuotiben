<script>
import db from './utils/db.js'

export default {
  onLaunch() {
    db.init()
  }
}
</script>

<style lang="scss">
page {
  background: $bg;
  color: $text-main;
  font-size: 28rpx;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.card {
  background: $card;
  border-radius: $radius;
  padding: $space;
  margin: 20rpx 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(17, 24, 39, 0.04);
}

.row { display: flex; align-items: center; }
.between { justify-content: space-between; }
.grow { flex: 1; }
.muted { color: $text-sub; }
.light { color: $text-light; }
.ellipsis { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

.tag {
  display: inline-flex;
  align-items: center;
  padding: 6rpx 16rpx;
  border-radius: 100rpx;
  font-size: 22rpx;
  background: $primary-light;
  color: $primary;
  margin-right: 12rpx;
}
.tag-gray { background: #F3F4F6; color: $text-sub; }
.tag-green { background: #DCFCE7; color: $success; }
.tag-orange { background: #FEF3C7; color: #B45309; }

.btn-primary {
  background: $primary;
  color: #fff;
  border-radius: 12rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 500;
}
.btn-primary:active { opacity: 0.85; }
.btn-ghost {
  background: $primary-light;
  color: $primary;
  border-radius: 12rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  font-size: 30rpx;
}
.btn-danger { background: #FEE2E2; color: $danger; }

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
  color: $text-light;
}
.empty-icon { font-size: 96rpx; line-height: 1; margin-bottom: 24rpx; opacity: 0.5; }
.empty-title { font-size: 30rpx; color: $text-sub; margin-bottom: 12rpx; }
.empty-desc { font-size: 24rpx; text-align: center; line-height: 1.6; }

.form-item { margin-bottom: 28rpx; }
.form-label { font-size: 26rpx; color: $text-sub; margin-bottom: 12rpx; display: block; }
.form-input {
  background: #F9FAFB;
  border: 1rpx solid $border;
  border-radius: 12rpx;
  padding: 18rpx 20rpx;
  font-size: 28rpx;
  width: 100%;
  box-sizing: border-box;
  min-height: 88rpx;
}
.form-textarea { min-height: 200rpx; }
</style>
