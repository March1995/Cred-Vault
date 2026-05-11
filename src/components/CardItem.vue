<template>
  <view class="card-item" @tap="$emit('tap')">
    <view class="card-icon">
      <text class="icon-text">{{ iconChar }}</text>
    </view>
    <view class="card-info">
      <text class="card-name">{{ card.name }}</text>
      <text class="card-issuer">{{ card.issuer }}</text>
      <text class="card-number">{{ maskedNumber }}</text>
    </view>
    <view v-if="isExpiringSoon" class="expiry-badge">
      <text class="expiry-text">即将到期</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Card } from '@/models/card'

const props = defineProps<{ card: Card }>()
defineEmits<{ tap: [] }>()

const iconChar = computed(() => props.card.name.charAt(0))

const maskedNumber = computed(() => {
  const n = props.card.number
  if (n.length <= 4) return n
  return '****' + n.slice(-4)
})

const isExpiringSoon = computed(() => {
  if (!props.card.expiryDate) return false
  const expiry = new Date(props.card.expiryDate).getTime()
  const now = Date.now()
  const thirtyDays = 30 * 24 * 60 * 60 * 1000
  return expiry - now < thirtyDays && expiry > now
})
</script>

<style scoped>
.card-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 24rpx;
  background: #fff;
  border-radius: 16rpx;
  margin: 12rpx 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}
.card-icon {
  width: 80rpx;
  height: 80rpx;
  border-radius: 40rpx;
  background: #007aff;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 24rpx;
}
.icon-text {
  color: #fff;
  font-size: 36rpx;
  font-weight: bold;
}
.card-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.card-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}
.card-issuer {
  font-size: 26rpx;
  color: #666;
  margin-top: 4rpx;
}
.card-number {
  font-size: 24rpx;
  color: #999;
  margin-top: 4rpx;
}
.expiry-badge {
  background: #fff3e0;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
}
.expiry-text {
  font-size: 22rpx;
  color: #f57c00;
}
</style>
