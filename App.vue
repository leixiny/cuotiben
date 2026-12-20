<script>
import db from './utils/db.js'

export default {
  onLaunch() {
    db.init()
  }
}
</script>

<style>
page {
  background: #FAF6F0;
  color: #3D352F;
  font-size: 28rpx;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.card {
  background: #FFFCF8;
  border-radius: 28rpx;
  padding: 24rpx;
  margin: 20rpx 24rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 10rpx 34rpx rgba(112, 82, 58, 0.07);
}

.row { display: flex; align-items: center; }
.between { justify-content: space-between; }
.grow { flex: 1; }
.muted { color: #7A7068; }
.light { color: #A79D94; }
.ellipsis { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

.tag {
  display: inline-flex;
  align-items: center;
  padding: 6rpx 16rpx;
  border-radius: 100rpx;
  font-size: 22rpx;
  background: #F7EBE4;
  color: #8F5C4C;
  margin-right: 12rpx;
}
.tag-gray { background: #F2ECE4; color: #7A7068; }
.tag-green { background: #E7EFE9; color: #7C9F8B; }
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
  background: #F7EBE4;
  color: #8F5C4C;
  border-radius: 100rpx;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  font-size: 30rpx;
}
.btn-danger { background: #FAEAE5; color: #C47568; }

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100rpx 40rpx;
  color: #A79D94;
}
.empty-icon { font-size: 96rpx; line-height: 1; margin-bottom: 24rpx; opacity: 0.5; }
.empty-title { font-size: 30rpx; color: #7A7068; margin-bottom: 12rpx; }
.empty-desc { font-size: 24rpx; text-align: center; line-height: 1.6; }

.form-item { margin-bottom: 28rpx; }
.form-label { font-size: 26rpx; color: #7A7068; margin-bottom: 12rpx; display: block; }
.form-input {
  background: #FFF9F2;
  border: 1rpx solid #EDE4DA;
  border-radius: 18rpx;
  padding: 18rpx 20rpx;
  font-size: 28rpx;
  width: 100%;
  box-sizing: border-box;
  min-height: 88rpx;
}
.form-textarea { min-height: 200rpx; }
</style>
