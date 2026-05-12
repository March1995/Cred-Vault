<template>
  <view class="detail-page" v-if="card">
    <view class="header">
      <text class="name">{{ card.name }}</text>
      <view class="header-badges">
        <text class="type-badge">{{ typeLabel }}</text>
        <text v-if="subType" class="sub-type-badge">{{ subType }}</text>
      </view>
    </view>

    <view v-if="status && status !== '正常'" class="status-banner" :class="statusClass">
      <text class="status-text">{{ status }}</text>
    </view>

    <view class="info-section">
      <view class="info-row">
        <text class="label">发卡机构</text>
        <text class="value">{{ card.issuer }}</text>
      </view>
      <view class="info-row">
        <text class="label">编号</text>
        <SensitiveField v-if="card.sensitiveFields.includes('number')" :value="card.number" />
        <text v-else class="value">{{ card.number }}</text>
        <view class="copy-btns">
          <text class="copy-btn" @tap="copyNumber">复制卡号</text>
          <text class="copy-btn" @tap="copyFull">完整信息</text>
        </view>
      </view>
      <view v-if="card.expiryDate" class="info-row">
        <text class="label">到期日期</text>
        <text class="value">{{ card.expiryDate }}</text>
      </view>
      <view v-if="card.tags.length" class="info-row">
        <text class="label">标签</text>
        <view class="tags">
          <text v-for="tag in card.tags" :key="tag" class="tag">{{ tag }}</text>
        </view>
      </view>
    </view>

    <view v-if="card.customFields.length" class="custom-section">
      <text class="section-title">自定义字段</text>
      <view v-for="field in card.customFields" :key="field.key" class="info-row">
        <text class="label">{{ getFieldLabel(field.key) }}</text>
        <SensitiveField v-if="field.isSensitive" :value="field.value" />
        <text v-else class="value">{{ field.value }}</text>
      </view>
    </view>

    <view v-if="card.images.length" class="image-section">
      <text class="section-title">照片</text>
      <scroll-view scroll-x class="image-scroll">
        <image
          v-for="img in card.images"
          :key="img.id"
          :src="'data:image/jpeg;base64,' + img.thumbnail"
          class="card-image"
          mode="aspectFit"
          @tap="previewImage(img)"
        />
      </scroll-view>
    </view>

    <view class="actions">
      <button class="btn edit-btn" @tap="goToEdit">编辑</button>
      <button class="btn delete-btn" @tap="handleDelete">删除</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card } from '@/models/card'
import { getFieldDefinitions } from '@/config/card-schemas'
import SensitiveField from '@/components/SensitiveField.vue'

const store = useCardsStore()
const card = ref<Card | null>(null)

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

const typeLabel = computed(() => card.value ? typeLabels[card.value.type] ?? '其他' : '')

function getFieldLabel(key: string): string {
  if (!card.value) return key
  const defs = getFieldDefinitions(card.value.type)
  const def = defs.find(d => d.key === key)
  return def?.label ?? key
}

const subType = computed(() => {
  if (!card.value || card.value.type !== CardType.BANK_CARD) return ''
  return card.value.customFields.find(f => f.key === 'bankCardSubType')?.value ?? ''
})

const status = computed(() => {
  if (!card.value || card.value.type !== CardType.BANK_CARD) return ''
  return card.value.customFields.find(f => f.key === 'status')?.value ?? ''
})

const statusClass = computed(() => {
  const s = status.value
  if (s === '冻结') return 'status-frozen'
  if (s === '停用') return 'status-disabled'
  if (s === '注销') return 'status-cancelled'
  return ''
})

const cardId = ref('')

onLoad((options) => {
  cardId.value = options?.id ?? ''
  loadCard()
})

onShow(() => {
  if (cardId.value) loadCard()
})

function loadCard() {
  card.value = store.cards.find(c => c.id === cardId.value) ?? null
}

function copyNumber() {
  if (card.value) uni.setClipboardData({ data: card.value.number })
}

function copyFull() {
  if (card.value) uni.setClipboardData({ data: `${card.value.issuer} ${card.value.number}` })
}

function goToEdit() {
  if (card.value) {
    uni.navigateTo({ url: `/pages/card-edit/index?id=${card.value.id}` })
  }
}

function handleDelete() {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这张卡片吗？',
    success: (res) => {
      if (res.confirm && card.value) {
        store.deleteCard(card.value.id)
        uni.navigateBack()
      }
    },
  })
}

function previewImage(img: { data: string }) {
  uni.previewImage({
    urls: [`data:image/jpeg;base64,${img.data}`],
  })
}
</script>

<style scoped>
.detail-page {
  padding: 24rpx;
  background: #f5f5f5;
  min-height: 100vh;
}
.header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  padding: 32rpx 24rpx;
  border-radius: 16rpx;
  margin-bottom: 24rpx;
}
.header-badges {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
}
.sub-type-badge {
  font-size: 24rpx;
  color: #f7d37b;
  background: #17231d;
  padding: 8rpx 20rpx;
  border-radius: 8rpx;
}
.status-banner {
  padding: 16rpx 24rpx;
  border-radius: 12rpx;
  margin-bottom: 24rpx;
  text-align: center;
}
.status-frozen { background: #e6f2ff; }
.status-disabled { background: #fff3e0; }
.status-cancelled { background: #ffe6e6; }
.status-text {
  font-size: 28rpx;
  font-weight: bold;
}
.status-frozen .status-text { color: #007aff; }
.status-disabled .status-text { color: #f57c00; }
.status-cancelled .status-text { color: #ff3b30; }
.name {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}
.type-badge {
  font-size: 24rpx;
  color: #007aff;
  background: #e6f2ff;
  padding: 8rpx 20rpx;
  border-radius: 8rpx;
}
.info-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}
.info-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}
.info-row:last-child {
  border-bottom: none;
}
.label {
  font-size: 28rpx;
  color: #999;
  flex-shrink: 0;
  margin-right: 24rpx;
}
.value {
  font-size: 28rpx;
  color: #333;
  text-align: right;
  flex: 1;
}
.copy-btns {
  display: flex;
  flex-direction: row;
  gap: 16rpx;
  margin-left: 16rpx;
  flex-shrink: 0;
}
.copy-btn {
  font-size: 24rpx;
  color: #007aff;
  padding: 6rpx 16rpx;
  border: 1rpx solid #007aff;
  border-radius: 8rpx;
}
.tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12rpx;
}
.tag {
  font-size: 24rpx;
  color: #007aff;
  background: #e6f2ff;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
}
.custom-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}
.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}
.image-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}
.image-scroll {
  white-space: nowrap;
}
.card-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 12rpx;
  margin-right: 16rpx;
  display: inline-block;
}
.actions {
  display: flex;
  flex-direction: row;
  gap: 24rpx;
  margin-top: 16rpx;
}
.btn {
  flex: 1;
  font-size: 30rpx;
  border-radius: 12rpx;
  padding: 20rpx 0;
  text-align: center;
  border: none;
}
.edit-btn {
  background: #007aff;
  color: #fff;
}
.delete-btn {
  background: #fff;
  color: #ff3b30;
  border: 2rpx solid #ff3b30;
}
</style>
