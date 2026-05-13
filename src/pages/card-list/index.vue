<template>
  <view class="card-list-page">
    <view class="app-header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <text class="app-header-title">我的卡片</text>
      <ScanButton />
    </view>
    <view class="list-header">
      <view>
        <text class="eyebrow">Credential Library</text>
        <text class="page-title">凭证库</text>
      </view>
      <text class="card-total">{{ filteredCards.length }} / {{ store.activeCards.length }}</text>
    </view>

    <view class="search-shell">
      <SearchBar v-model="searchQuery" />
    </view>

    <view class="filter-bar">
      <picker :range="typeNames" @change="onTypeFilter">
        <view class="filter-pill">
          <text class="filter-kicker">筛选</text>
          <text class="filter-text">{{ selectedTypeLabel }}</text>
        </view>
      </picker>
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
      <BottomNav />
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card } from '@/models/card'
import CardItem from '@/components/CardItem.vue'
import ScanButton from '@/components/ScanButton.vue'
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

onShow(() => {
  searchQuery.value = ''
  selectedType.value = ''
})
</script>

<style scoped>
.card-list-page {
  min-height: 100vh;
  background:
    linear-gradient(180deg, #f4efe5 0%, #f8f7f1 44%, #edf1ea 100%);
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
  padding-left: 32rpx;
  padding-right: 24rpx;
  padding-bottom: 12rpx;
  min-height: 88rpx;
  background: rgba(244, 239, 229, 0.92);
  backdrop-filter: blur(8px);
}
.app-header-title {
  font-size: 30rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #17231d;
}
.list-header {
  padding: 32rpx 32rpx 22rpx;
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
}
.eyebrow {
  display: block;
  font-size: 20rpx;
  font-weight: 700;
  color: #7c5f25;
  text-transform: uppercase;
}
.page-title {
  display: block;
  margin-top: 8rpx;
  font-size: 52rpx;
  font-weight: 800;
  line-height: 1.1;
  color: #12231b;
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
  margin: 0 24rpx;
  border-radius: 8rpx;
  overflow: hidden;
  box-shadow: 0 14rpx 36rpx rgba(42, 55, 45, 0.08);
}
.filter-bar {
  padding: 20rpx 24rpx 8rpx;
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
