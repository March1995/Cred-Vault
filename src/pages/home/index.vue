<template>
  <view class="home-page">
    <view class="hero">
      <view class="hero-copy">
        <text class="eyebrow">Private Credential Desk</text>
        <text class="greeting-text">Cred-Vault</text>
        <text class="greeting-sub">个人与小型企业的卡片、证照和编号保险箱</text>
      </view>
      <view class="hero-right">
        <view class="scan-btn" @tap="scanCard">
          <text class="scan-icon">📷</text>
          <text class="scan-label">拍照识别</text>
        </view>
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
          <text class="stat-count">{{ stat.count }}</text>
          <text class="stat-label">{{ stat.label }}</text>
        </view>
        <view v-if="stats.length === 0" class="stat-card stat-card-empty">
          <text class="stat-count">0</text>
          <text class="stat-label">等待添加</text>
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

    <view class="nav-bar">
      <view class="nav-item" @tap="goToList">
        <text class="nav-icon">□</text>
        <text class="nav-label">我的卡片</text>
      </view>
      <view class="nav-item" @tap="goToAdd">
        <text class="nav-icon nav-icon-primary">＋</text>
        <text class="nav-label">添加卡片</text>
      </view>
      <view class="nav-item" @tap="goToSettings">
        <text class="nav-icon">◇</text>
        <text class="nav-label">设置</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { useAuthStore } from '@/store/auth'
import { CardType } from '@/models/card'
import { useOCR } from '@/composables/useOCR'
import CardItem from '@/components/CardItem.vue'

const cardsStore = useCardsStore()
const authStore = useAuthStore()
const { isProcessing, recognize } = useOCR()
const scanStatus = ref('')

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

function goToList() {
  uni.navigateTo({ url: '/pages/card-list/index' })
}

function goToAdd() {
  uni.navigateTo({ url: '/pages/card-edit/index' })
}

function goToSettings() {
  uni.navigateTo({ url: '/pages/settings/index' })
}

function scanCard() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const path = res.tempFilePaths[0]
      scanStatus.value = '正在识别...'
      uni.getFileSystemManager().readFile({
        filePath: path,
        encoding: 'base64',
        success: async (readRes) => {
          const result = await recognize(readRes.data as string)
          scanStatus.value = ''
          if (result && result.fields.length > 0) {
            const params: string[] = []
            for (const field of result.fields) {
              params.push(`${field.key}=${encodeURIComponent(field.value)}`)
            }
            uni.navigateTo({ url: `/pages/card-edit/index?${params.join('&')}` })
          } else {
            uni.showToast({ title: '未能识别卡证信息', icon: 'none' })
          }
        },
      })
    },
  })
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
.scan-btn {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 20rpx;
  border-radius: 999rpx;
  background: #17231d;
  box-shadow: 0 8rpx 20rpx rgba(22, 35, 28, 0.18);
}
.scan-icon {
  font-size: 28rpx;
}
.scan-label {
  font-size: 22rpx;
  font-weight: 700;
  color: #f7d37b;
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
  flex-wrap: wrap;
  gap: 16rpx;
}
.stat-card {
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  padding: 26rpx 20rpx;
  width: calc(33.33% - 12rpx);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  box-sizing: border-box;
  box-shadow: 0 16rpx 36rpx rgba(42, 55, 45, 0.08);
}
.stat-card-empty {
  width: 100%;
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
  margin-top: 14rpx;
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
  min-width: 150rpx;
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
