<template>
  <view class="home-page">
    <view class="app-header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="app-header-side"></view>
      <text class="app-header-title">Cred-Vault</text>
      <view class="app-header-actions">
        <view class="settings-btn" @tap="goToSettings">
          <view class="settings-icon"></view>
        </view>
      </view>
    </view>
    <view class="hero">
      <view class="hero-copy">
        <text class="eyebrow">Private Credential Desk</text>
        <text class="greeting-text">Cred-Vault</text>
        <text class="greeting-sub">个人与小型企业的卡片、证照和编号保险箱</text>
      </view>
      <view class="hero-right">
        <view class="vault-panel">
          <text class="vault-label">安全凭证</text>
          <text class="vault-count">{{ totalCards }}</text>
          <text class="vault-caption">已归档项目</text>
        </view>
      </view>
    </view>

    <view class="stats-section">
      <view class="section-heading">
        <text class="section-title">资产概览</text>
        <text class="section-note">{{ summaryText }}</text>
      </view>
      <view class="stats-grid">
        <view v-for="stat in stats" :key="stat.type" class="stat-card">
          <view class="stat-accent" :style="{ background: stat.accent }"></view>
          <view class="stat-card-inner">
            <text class="stat-icon">{{ stat.icon }}</text>
            <text class="stat-count">{{ stat.count }}</text>
            <text class="stat-label">{{ stat.label }}</text>
          </view>
        </view>
        <view v-if="stats.length === 0" class="stat-card stat-card-empty">
          <view class="stat-accent" style="background: linear-gradient(135deg, #8d9b8e, #6b7a6e)"></view>
          <view class="stat-card-inner">
            <text class="stat-icon">📄</text>
            <text class="stat-count">0</text>
            <text class="stat-label">等待添加</text>
          </view>
        </view>
      </view>
    </view>

    <view v-if="expiringCards.length" class="expiring-section">
      <view class="section-heading">
        <text class="section-title">到期提醒</text>
        <text class="section-note">未来 90 天</text>
      </view>
      <view v-for="card in expiringCards" :key="card.id" class="expiring-item" @tap="goToDetail(card.id)">
        <view class="expiring-main">
          <text class="expiring-name">{{ card.name }}</text>
          <text class="expiring-date">{{ card.expiryDate }}</text>
        </view>
        <text class="expiring-days">{{ daysUntil(card.expiryDate) }} 天</text>
      </view>
    </view>

    <view v-if="recentCards.length" class="recent-section">
      <view class="section-heading">
        <text class="section-title">最近归档</text>
        <text class="section-note">快速核对常用凭证</text>
      </view>
      <CardItem
        v-for="card in recentCards"
        :key="card.id"
        :card="card"
        @tap="goToDetail(card.id)"
      />
    </view>

    <view class="nav-bar-slot">
      <BottomNav active="home" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { useAuthStore } from '@/store/auth'
import { CardType } from '@/models/card'
import CardItem from '@/components/CardItem.vue'
import BottomNav from '@/components/BottomNav.vue'

const cardsStore = useCardsStore()
const authStore = useAuthStore()

const statusBarHeight = uni.getSystemInfoSync().statusBarHeight ?? 0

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

const typeIcons: Record<string, string> = {
  [CardType.BANK_CARD]: '💳',
  [CardType.MEMBER_CARD]: '🏷️',
  [CardType.ID_CARD]: '🪪',
  [CardType.PASSPORT]: '🛂',
  [CardType.DRIVER_LICENSE]: '🚗',
  [CardType.HEALTH_INS]: '🏥',
  [CardType.SOCIAL_SECURITY]: '📋',
  [CardType.ACCESS]: '🔑',
  [CardType.TRANSIT]: '🚌',
  [CardType.OTHER]: '📄',
}

const typeAccent: Record<string, string> = {
  [CardType.BANK_CARD]: 'linear-gradient(135deg, #5b8cb8, #3d6a94)',
  [CardType.MEMBER_CARD]: 'linear-gradient(135deg, #c8953e, #a07028)',
  [CardType.ID_CARD]: 'linear-gradient(135deg, #5a9e6f, #3d7a50)',
  [CardType.PASSPORT]: 'linear-gradient(135deg, #3b5998, #274078)',
  [CardType.DRIVER_LICENSE]: 'linear-gradient(135deg, #d4775e, #b05840)',
  [CardType.HEALTH_INS]: 'linear-gradient(135deg, #4db6ac, #2d8c82)',
  [CardType.SOCIAL_SECURITY]: 'linear-gradient(135deg, #7e8fa6, #5c6d84)',
  [CardType.ACCESS]: 'linear-gradient(135deg, #6c5b7b, #4e3d5e)',
  [CardType.TRANSIT]: 'linear-gradient(135deg, #c06c84, #9e4c64)',
  [CardType.OTHER]: 'linear-gradient(135deg, #8d9b8e, #6b7a6e)',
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
    icon: typeIcons[type] ?? '📄',
    accent: typeAccent[type] ?? 'linear-gradient(135deg, #8d9b8e, #6b7a6e)',
  }))
})

const totalCards = computed(() => cardsStore.activeCards.length)

const summaryText = computed(() => {
  if (totalCards.value === 0) return '从第一张证照开始建立秩序'
  if (expiringCards.value.length > 0) return `${expiringCards.value.length} 项需要留意`
  return '暂无临近到期风险'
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

function daysUntil(expiryDate: string | null) {
  if (!expiryDate) return 0
  const diff = new Date(expiryDate).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)))
}

function goToDetail(id: string) {
  uni.navigateTo({ url: `/pages/card-detail/index?id=${id}` })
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
  background:
    radial-gradient(circle at 8% 6%, rgba(211, 177, 103, 0.24), transparent 28%),
    linear-gradient(180deg, #f4efe5 0%, #edf1ea 42%, #f7f6f0 100%);
  padding-bottom: 172rpx;
  color: #17231d;
}
.app-header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-left: 24rpx;
  padding-right: 24rpx;
  min-height: 88rpx;
  background: rgba(244, 239, 229, 0.92);
  backdrop-filter: blur(8px);
}
.app-header-side {
  width: 64rpx;
  flex-shrink: 0;
}
.app-header-title {
  flex: 1;
  text-align: center;
  font-size: 30rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #17231d;
}
.app-header-actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16rpx;
  flex-shrink: 0;
}
.settings-btn {
  position: relative;
  width: 64rpx;
  height: 64rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.42);
  backdrop-filter: blur(20rpx) saturate(180%);
  -webkit-backdrop-filter: blur(20rpx) saturate(180%);
  border: 1rpx solid rgba(255, 255, 255, 0.6);
  box-shadow:
    inset 0 1rpx 0 0 rgba(255, 255, 255, 0.6),
    0 6rpx 18rpx rgba(18, 35, 27, 0.06);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.2s ease;
}
.settings-btn:active {
  opacity: 0.65;
}
.settings-icon {
  width: 36rpx;
  height: 36rpx;
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2317231d' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z'/%3E%3Ccircle cx='12' cy='12' r='3'/%3E%3C/svg%3E");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}
.hero {
  position: relative;
  padding: 58rpx 32rpx 44rpx;
  display: flex;
  flex-direction: row;
  align-items: stretch;
  gap: 24rpx;
  overflow: hidden;
}
.hero::after {
  content: "";
  position: absolute;
  right: -120rpx;
  top: -90rpx;
  width: 360rpx;
  height: 360rpx;
  border: 2rpx solid rgba(36, 78, 63, 0.14);
  transform: rotate(18deg);
}
.hero-copy {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.eyebrow {
  font-size: 20rpx;
  font-weight: 700;
  letter-spacing: 0;
  color: #7c5f25;
  text-transform: uppercase;
  margin-bottom: 12rpx;
}
.greeting-text {
  font-size: 56rpx;
  font-weight: 800;
  color: #12231b;
  line-height: 1.08;
}
.greeting-sub {
  max-width: 420rpx;
  font-size: 26rpx;
  color: #526159;
  margin-top: 14rpx;
  line-height: 1.5;
}
.hero-right {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 16rpx;
}
.vault-panel {
  position: relative;
  z-index: 1;
  width: 210rpx;
  min-height: 210rpx;
  border-radius: 8rpx;
  padding: 24rpx;
  background: linear-gradient(145deg, #17231d, #2d4437);
  box-shadow: 0 28rpx 56rpx rgba(22, 35, 28, 0.2);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
}
.vault-label, .vault-caption {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.72);
}
.vault-count {
  font-size: 68rpx;
  font-weight: 800;
  color: #f7d37b;
  line-height: 1;
}
.stats-section, .expiring-section, .recent-section {
  padding: 18rpx 24rpx 8rpx;
}
.recent-section {
  padding: 18rpx 0 8rpx;
}
.recent-section .section-heading {
  margin: 6rpx 32rpx 18rpx;
}
.section-heading {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: flex-end;
  margin: 6rpx 8rpx 18rpx;
}
.section-title {
  font-size: 32rpx;
  font-weight: 800;
  color: #16221b;
}
.section-note {
  max-width: 340rpx;
  font-size: 22rpx;
  color: #758178;
  text-align: right;
}
.stats-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  gap: 16rpx;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}
.stats-grid::-webkit-scrollbar {
  display: none;
}
.stat-card {
  position: relative;
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  overflow: hidden;
  min-width: 200rpx;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  box-sizing: border-box;
  box-shadow: 0 16rpx 36rpx rgba(42, 55, 45, 0.08);
}
.stat-accent {
  height: 6rpx;
  width: 100%;
  flex-shrink: 0;
  opacity: 0.78;
}
.stat-card-inner {
  padding: 24rpx 20rpx 26rpx;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.stat-card-empty {
  min-width: 100%;
}
.stat-icon {
  font-size: 36rpx;
  margin-bottom: 14rpx;
  line-height: 1;
}
.stat-count {
  font-size: 52rpx;
  font-weight: 800;
  color: #244e3f;
  line-height: 1;
}
.stat-label {
  font-size: 24rpx;
  color: #657269;
  margin-top: 10rpx;
}
.expiring-item {
  background: #fff7e7;
  border: 1rpx solid rgba(188, 119, 32, 0.18);
  border-radius: 8rpx;
  padding: 22rpx 24rpx;
  margin-bottom: 12rpx;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 12rpx 28rpx rgba(130, 83, 24, 0.08);
}
.expiring-main {
  display: flex;
  flex-direction: column;
}
.expiring-name {
  font-size: 28rpx;
  font-weight: 700;
  color: #3b2b16;
}
.expiring-date {
  font-size: 24rpx;
  color: #9b6a29;
  margin-top: 4rpx;
}
.expiring-days {
  min-width: 100rpx;
  padding: 8rpx 14rpx;
  border-radius: 999rpx;
  background: #b75e2b;
  color: #fff7e7;
  font-size: 22rpx;
  font-weight: 700;
  text-align: center;
}
</style>
