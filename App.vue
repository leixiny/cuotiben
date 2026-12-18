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
  border: 1rpx solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 10rpx 34rpx rgba(112, 82, 58, 0.07);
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
  color: $primary-deep;
  margin-right: 12rpx;
}
.tag-gray { background: #F2ECE4; color: $text-sub; }
.tag-green { background: $sage-light; color: $success; }
.tag-orange { background: #FBF1DE; color: #A97C37; }

.btn-primary {
  background: linear-gradient(100deg, #C88D78, #B87F6C);
  color: #fff;
  border-radius: 100rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 500;
  box-shadow: 0 8rpx 20rpx rgba(184, 127, 108, 0.2);
}
.btn-primary:active { opacity: 0.88; }
.btn-ghost {
  background: $primary-light;
  color: $primary-deep;
  border-radius: 100rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  font-size: 30rpx;
}
.btn-danger { background: #FAEAE5; color: $danger; }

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
  background: #FFF9F2;
  border: 1rpx solid $border;
  border-radius: 18rpx;
  padding: 18rpx 20rpx;
  font-size: 28rpx;
  width: 100%;
  box-sizing: border-box;
  min-height: 88rpx;
}
.form-textarea { min-height: 200rpx; }
</style>
