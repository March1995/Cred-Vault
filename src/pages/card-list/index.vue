<template>
  <view class="card-list-page">
    <SearchBar v-model="searchQuery" />

    <view class="filter-bar">
      <picker :range="typeNames" @change="onTypeFilter">
        <text class="filter-text">{{ selectedType || '全部类型' }}</text>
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
      <text class="empty-text">暂无卡片</text>
    </view>

    <view class="fab" @tap="goToAdd">
      <text class="fab-text">+</text>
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

const store = useCardsStore()
const searchQuery = ref('')
const selectedType = ref('')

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

function onTypeFilter(e: any) {
  const index = e.detail.value
  selectedType.value = index === 0 ? '' : typeValues[index]
}

function goToDetail(id: string) {
  uni.navigateTo({ url: `/pages/card-detail/index?id=${id}` })
}

function goToAdd() {
  uni.navigateTo({ url: '/pages/card-edit/index' })
}

onShow(() => {
  searchQuery.value = ''
  selectedType.value = ''
})
</script>

<style scoped>
.card-list-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 120rpx;
}
.filter-bar {
  padding: 16rpx 24rpx;
}
.filter-text {
  font-size: 28rpx;
  color: #007aff;
}
.empty {
  display: flex;
  justify-content: center;
  padding-top: 200rpx;
}
.empty-text {
  font-size: 32rpx;
  color: #999;
}
.fab {
  position: fixed;
  right: 40rpx;
  bottom: 120rpx;
  width: 112rpx;
  height: 112rpx;
  border-radius: 56rpx;
  background: #007aff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(0, 122, 255, 0.4);
}
.fab-text {
  font-size: 56rpx;
  color: #fff;
  line-height: 1;
}
</style>
