<template>
  <view class="nav-bar">
    <view class="nav-item" :class="{ 'is-active': active === 'home' }" @tap="go('/pages/home/index')">
      <view class="nav-icon icon-home"></view>
      <text class="nav-label">首页</text>
    </view>

    <view class="nav-center" @tap="go('/pages/card-edit/index')">
      <view class="nav-center-btn">
        <view class="icon-plus">
          <view class="icon-plus-h"></view>
          <view class="icon-plus-v"></view>
        </view>
      </view>
    </view>

    <view class="nav-item" :class="{ 'is-active': active === 'vault' }" @tap="go('/pages/card-list/index')">
      <view class="nav-icon icon-vault"></view>
      <text class="nav-label">凭证库</text>
    </view>
  </view>
</template>

<script setup lang="ts">
defineProps<{
  active?: 'home' | 'vault'
}>()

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
  bottom: 32rpx;
  left: 40rpx;
  right: 40rpx;
  height: 104rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
  background: rgba(255, 255, 255, 0.42);
  backdrop-filter: blur(28rpx) saturate(180%);
  -webkit-backdrop-filter: blur(28rpx) saturate(180%);
  border-radius: 999rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.6);
  box-shadow:
    inset 0 1rpx 0 0 rgba(255, 255, 255, 0.6),
    0 14rpx 36rpx rgba(18, 35, 27, 0.08);
}

.nav-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  transition: opacity 0.2s ease;
}
.nav-item:active {
  opacity: 0.6;
}

.nav-icon {
  width: 44rpx;
  height: 44rpx;
  background-size: 40rpx 40rpx;
  background-repeat: no-repeat;
  background-position: center;
  transition: transform 0.2s ease;
}

/* Home — outlined */
.icon-home {
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2317231d' stroke-opacity='0.55' stroke-width='1.8' stroke-linejoin='round' stroke-linecap='round'%3E%3Cpath d='M3 10.5L12 3l9 7.5V21H3Z'/%3E%3Cpath d='M10 21v-5h4v5'/%3E%3C/svg%3E");
}
/* Home — filled */
.nav-item.is-active .icon-home {
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23244e3f' d='M3 10.5L12 3l9 7.5V21H3Z'/%3E%3Crect x='10' y='15.5' width='4' height='5.5' rx='0.4' fill='%23f4efe5'/%3E%3C/svg%3E");
  transform: scale(1.06);
}

/* Vault — outlined */
.icon-vault {
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2317231d' stroke-opacity='0.55' stroke-width='1.8' stroke-linejoin='round' stroke-linecap='round'%3E%3Crect x='3' y='6' width='18' height='13' rx='2.5'/%3E%3Cpath d='M3 10.5h18M7 15.5h4'/%3E%3C/svg%3E");
}
/* Vault — filled */
.nav-item.is-active .icon-vault {
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect x='3' y='6' width='18' height='13' rx='2.5' fill='%23244e3f'/%3E%3Crect x='3' y='9.5' width='18' height='2' fill='%23f4efe5'/%3E%3Crect x='6.5' y='14.5' width='5' height='1.8' rx='0.9' fill='%23f4efe5'/%3E%3C/svg%3E");
  transform: scale(1.06);
}

.nav-label {
  font-size: 20rpx;
  font-weight: 500;
  letter-spacing: 2rpx;
  color: rgba(23, 35, 29, 0.5);
  transition: color 0.2s ease, font-weight 0.2s ease;
}
.nav-item.is-active .nav-label {
  color: #244e3f;
  font-weight: 700;
}

.nav-center {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 140rpx;
}
.nav-center-btn {
  position: relative;
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 28%, #335545 0%, #1d3528 42%, #0c1813 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: -64rpx;
  box-shadow:
    inset 0 2rpx 0 0 rgba(255, 255, 255, 0.12),
    inset 0 -2rpx 4rpx 0 rgba(0, 0, 0, 0.3),
    0 18rpx 40rpx rgba(18, 35, 27, 0.34);
  transition: transform 0.18s ease;
}
.nav-center-btn:active {
  transform: scale(0.94);
}
.icon-plus {
  position: relative;
  width: 36rpx;
  height: 36rpx;
}
.icon-plus-h,
.icon-plus-v {
  position: absolute;
  background: rgba(244, 239, 229, 0.92);
  border-radius: 999rpx;
}
.icon-plus-h {
  top: 50%;
  left: 0;
  right: 0;
  height: 3rpx;
  transform: translateY(-50%);
}
.icon-plus-v {
  left: 50%;
  top: 0;
  bottom: 0;
  width: 3rpx;
  transform: translateX(-50%);
}
</style>
