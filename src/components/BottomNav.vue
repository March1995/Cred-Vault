<template>
  <view class="nav-bar">
    <view class="nav-item" @tap="go('/pages/home/index')">
      <text class="nav-icon">⌂</text>
      <text class="nav-label">首页</text>
    </view>
    <view class="nav-item" @tap="go('/pages/card-list/index')">
      <text class="nav-icon">□</text>
      <text class="nav-label">我的卡片</text>
    </view>
    <view class="nav-item" @tap="go('/pages/card-edit/index')">
      <text class="nav-icon nav-icon-primary">＋</text>
      <text class="nav-label">添加卡片</text>
    </view>
    <view class="nav-item" @tap="go('/pages/settings/index')">
      <text class="nav-icon">◇</text>
      <text class="nav-label">设置</text>
    </view>
  </view>
</template>

<script setup lang="ts">
function go(url: string) {
  uni.redirectTo({
    url,
    fail: () => uni.navigateTo({ url }),
  })
}
</script>

<style scoped>
.nav-bar {
  position: fixed;
  bottom: 28rpx;
  left: 24rpx;
  right: 24rpx;
  height: 116rpx;
  background: rgba(18, 35, 27, 0.94);
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
  border-radius: 8rpx;
  box-shadow: 0 22rpx 50rpx rgba(18, 35, 27, 0.22);
}
.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 120rpx;
}
.nav-icon {
  width: 44rpx;
  height: 44rpx;
  border-radius: 8rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.38);
  color: #f7f3e8;
  font-size: 30rpx;
  line-height: 42rpx;
  text-align: center;
}
.nav-icon-primary {
  background: #f7d37b;
  border-color: #f7d37b;
  color: #17231d;
}
.nav-label {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.74);
  margin-top: 8rpx;
}
</style>
