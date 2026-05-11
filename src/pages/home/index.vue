<template>
  <view class="home-page">
    <view class="greeting">
      <text class="greeting-text">Cred-Vault</text>
      <text class="greeting-sub">卡片证照安全管理</text>
    </view>

    <view class="stats-section">
      <text class="section-title">统计概览</text>
      <view class="stats-grid">
        <view v-for="stat in stats" :key="stat.type" class="stat-card">
          <text class="stat-count">{{ stat.count }}</text>
          <text class="stat-label">{{ stat.label }}</text>
        </view>
      </view>
    </view>

    <view v-if="expiringCards.length" class="expiring-section">
      <text class="section-title">即将到期</text>
      <view v-for="card in expiringCards" :key="card.id" class="expiring-item" @tap="goToDetail(card.id)">
        <text class="expiring-name">{{ card.name }}</text>
        <text class="expiring-date">{{ card.expiryDate }}</text>
      </view>
    </view>

    <view v-if="recentCards.length" class="recent-section">
      <text class="section-title">最近添加</text>
      <CardItem
        v-for="card in recentCards"
        :key="card.id"
        :card="card"
        @tap="goToDetail(card.id)"
      />
    </view>

    <view class="nav-bar">
      <view class="nav-item" @tap="goToList">
        <text class="nav-icon">📋</text>
        <text class="nav-label">我的卡片</text>
      </view>
      <view class="nav-item" @tap="goToAdd">
        <text class="nav-icon">➕</text>
        <text class="nav-label">添加卡片</text>
      </view>
      <view class="nav-item" @tap="goToSettings">
        <text class="nav-icon">⚙️</text>
        <text class="nav-label">设置</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { useAuthStore } from '@/store/auth'
import { CardType } from '@/models/card'
import CardItem from '@/components/CardItem.vue'

const cardsStore = useCardsStore()
const authStore = useAuthStore()

const typeLabels: Record<string, string> = {
  [CardType.BANK_CARD]: '银行卡',
  [CardType.MEMBER_CARD]: '会员卡',
  [CardType.ID_CARD]: '身份证',
  [CardType.PASSPORT]: '护照',
  [CardType.DRIVER_LICENSE]: '驾驶证',
  [CardType.HEALTH_INS]: '医保卡',
  [CardType.SOCIAL_SECURITY]: '社保卡',
  [CardType.ACCESS]: '门禁卡',
  [CardType.TRANSIT]: '公交卡',
  [CardType.OTHER]: '其他',
}

const stats = computed(() => {
  const counts: Record<string, number> = {}
  for (const card of cardsStore.activeCards) {
    counts[card.type] = (counts[card.type] || 0) + 1
  }
  return Object.entries(counts).map(([type, count]) => ({
    type,
    label: typeLabels[type] ?? '其他',
    count,
  }))
})

const expiringCards = computed(() => {
  const now = Date.now()
  const ninetyDays = 90 * 24 * 60 * 60 * 1000
  return cardsStore.activeCards
    .filter(c => {
      if (!c.expiryDate) return false
      const expiry = new Date(c.expiryDate).getTime()
      return expiry > now && expiry - now < ninetyDays
    })
    .sort((a, b) => new Date(a.expiryDate!).getTime() - new Date(b.expiryDate!).getTime())
})

const recentCards = computed(() => {
  return [...cardsStore.activeCards]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5)
})

function goToDetail(id: string) {
  uni.navigateTo({ url: `/pages/card-detail/index?id=${id}` })
}

function goToList() {
  uni.navigateTo({ url: '/pages/card-list/index' })
}

function goToAdd() {
  uni.navigateTo({ url: '/pages/card-edit/index' })
}

function goToSettings() {
  uni.navigateTo({ url: '/pages/settings/index' })
}

onShow(() => {
  if (!authStore.isUnlocked) {
    uni.redirectTo({ url: '/pages/unlock/index' })
  }
})
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 160rpx;
}
.greeting {
  background: linear-gradient(135deg, #007aff, #5856d6);
  padding: 60rpx 32rpx 48rpx;
}
.greeting-text {
  font-size: 48rpx;
  font-weight: bold;
  color: #fff;
}
.greeting-sub {
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);
  margin-top: 8rpx;
}
.stats-section, .expiring-section, .recent-section {
  padding: 24rpx;
}
.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}
.stats-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
}
.stat-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  width: calc(33.33% - 12rpx);
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
}
.stat-count {
  font-size: 48rpx;
  font-weight: bold;
  color: #007aff;
}
.stat-label {
  font-size: 24rpx;
  color: #666;
  margin-top: 8rpx;
}
.expiring-item {
  background: #fff3e0;
  border-radius: 12rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 12rpx;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
}
.expiring-name {
  font-size: 28rpx;
  color: #333;
}
.expiring-date {
  font-size: 26rpx;
  color: #f57c00;
}
.nav-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 120rpx;
  background: #fff;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-around;
  border-top: 1rpx solid #eee;
}
.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.nav-icon {
  font-size: 40rpx;
}
.nav-label {
  font-size: 22rpx;
  color: #666;
  margin-top: 4rpx;
}
</style>
