<template>
  <view class="card-list-page">
    <view class="app-header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="app-header-side"></view>
      <text class="app-header-title">凭证库</text>
      <view class="app-header-actions">
        <view class="settings-btn" @tap="goToSettings">
          <view class="settings-icon"></view>
        </view>
      </view>
    </view>

    <view class="search-shell">
      <SearchBar v-model="searchQuery" />
    </view>

    <view class="filter-bar">
      <picker :range="typeNames" @change="onTypeFilter">
        <view class="filter-pill">
          <text class="filter-kicker">筛选</text>
          <text class="filter-text">{{ selectedTypeLabel }}</text>
          <text class="filter-arrow">&#x25BC;</text>
        </view>
      </picker>
      <text class="card-total">{{ filteredCards.length }} / {{ store.activeCards.length }}</text>
    </view>

    <view class="card-grid">
      <CardItem
        v-for="card in filteredCards"
        :key="card.id"
        :card="card"
        @tap="goToDetail(card.id)"
      />
    </view>

    <view v-if="filteredCards.length === 0" class="empty">
      <text class="empty-title">没有匹配的凭证</text>
      <text class="empty-text">换个关键词，或添加第一张卡片与证照。</text>
    </view>

    <view class="nav-bar-slot">
      <BottomNav active="vault" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card } from '@/models/card'
import CardItem from '@/components/CardItem.vue'
import SearchBar from '@/components/SearchBar.vue'
import BottomNav from '@/components/BottomNav.vue'

const store = useCardsStore()
const searchQuery = ref('')
const selectedType = ref('')

const statusBarHeight = uni.getSystemInfoSync().statusBarHeight ?? 0

const typeNames = ['全部', '银行卡', '会员卡', '身份证', '护照', '驾驶证', '医保卡', '社保卡', '门禁卡', '公交卡', '其他']
const typeValues = ['', ...Object.values(CardType)]

const filteredCards = computed(() => {
  let result = store.activeCards as Card[]
  if (selectedType.value) {
    result = result.filter(c => c.type === selectedType.value)
  }
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        c.issuer.toLowerCase().includes(q) ||
        c.number.toLowerCase().includes(q),
    )
  }
  return result
})

const selectedTypeLabel = computed(() => {
  if (!selectedType.value) return '全部类型'
  const index = typeValues.indexOf(selectedType.value as CardType)
  return typeNames[index] ?? '全部类型'
})

function onTypeFilter(e: any) {
  const index = e.detail.value
  selectedType.value = index === 0 ? '' : typeValues[index]
}

function goToDetail(id: string) {
  uni.navigateTo({ url: `/pages/card-detail/index?id=${id}` })
}

function goToSettings() {
  uni.navigateTo({ url: '/pages/settings/index' })
}

onShow(() => {
  searchQuery.value = ''
  selectedType.value = ''
})
</script>

<style scoped>
.card-list-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at 8% 6%, rgba(211, 177, 103, 0.24), transparent 28%),
    linear-gradient(180deg, #f4efe5 0%, #edf1ea 42%, #f7f6f0 100%);
  padding: 0 0 140rpx;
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
  border-bottom: 1rpx solid rgba(33, 54, 44, 0.06);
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
.card-total {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: #17231d;
  color: #f7d37b;
  font-size: 24rpx;
  font-weight: 700;
}
.search-shell {
  margin: 24rpx 24rpx 0;
  border-radius: 8rpx;
  overflow: hidden;
  box-shadow: 0 14rpx 36rpx rgba(42, 55, 45, 0.08);
}
.filter-bar {
  padding: 20rpx 24rpx 8rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.filter-pill {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  padding: 14rpx 18rpx;
  background: rgba(255, 255, 255, 0.72);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
}
.filter-kicker {
  font-size: 22rpx;
  color: #7c877f;
}
.filter-text {
  font-size: 26rpx;
  font-weight: 700;
  color: #244e3f;
}
.filter-arrow {
  font-size: 18rpx;
  color: #99a59c;
}
.card-grid {
  padding-top: 4rpx;
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 180rpx 48rpx 0;
}
.empty-title {
  font-size: 34rpx;
  font-weight: 800;
  color: #17231d;
}
.empty-text {
  margin-top: 10rpx;
  font-size: 26rpx;
  color: #758178;
  text-align: center;
}
</style>
