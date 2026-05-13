<template>
  <view class="detail-page" v-if="card">
    <view class="app-header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="app-header-left">
        <text class="back-btn" @tap="goBack">‹</text>
        <text class="app-header-title">卡片详情</text>
      </view>
    </view>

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
        <view
          v-for="(img, index) in card.images"
          :key="img.id"
          class="image-item"
        >
          <image
            :src="'data:image/jpeg;base64,' + img.thumbnail"
            class="card-image"
            mode="aspectFit"
            @tap="previewImage(index)"
          />
          <view class="image-download" @tap.stop="downloadOne(index)">
            <text class="image-download-text">下载</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="actions">
      <button class="btn edit-btn" @tap="goToEdit">编辑</button>
      <button class="btn delete-btn" @tap="handleDelete">删除</button>
    </view>

    <BottomNav />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card } from '@/models/card'
import { getFieldDefinitions } from '@/config/card-schemas'
import SensitiveField from '@/components/SensitiveField.vue'
import BottomNav from '@/components/BottomNav.vue'
import { downloadImage } from '@/services/image-download'

const store = useCardsStore()
const card = ref<Card | null>(null)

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

function previewImage(index: number) {
  if (!card.value) return
  const urls = card.value.images.map((img) => `data:image/jpeg;base64,${img.data}`)
  if (!urls.length) return
  uni.previewImage({
    urls,
    current: urls[index],
  })
}

function downloadOne(index: number) {
  if (!card.value) return
  const img = card.value.images[index]
  if (!img) return
  const base = `${card.value.name || 'card'}-${index + 1}`
  downloadImage(img.data, base)
}

function goBack() {
  uni.navigateBack({
    fail: () => uni.redirectTo({ url: '/pages/card-list/index' }),
  })
}
</script>

<style scoped>
.detail-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at 8% 6%, rgba(211, 177, 103, 0.24), transparent 28%),
    linear-gradient(180deg, #f4efe5 0%, #edf1ea 42%, #f7f6f0 100%);
  padding-bottom: 180rpx;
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
  padding-bottom: 12rpx;
  min-height: 88rpx;
  background: rgba(244, 239, 229, 0.92);
  backdrop-filter: blur(8px);
}
.app-header-left {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
}
.back-btn {
  width: 56rpx;
  height: 56rpx;
  line-height: 50rpx;
  text-align: center;
  font-size: 48rpx;
  font-weight: 600;
  color: #17231d;
}
.app-header-title {
  font-size: 30rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #17231d;
}
.header {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  padding: 28rpx 24rpx;
  border-radius: 8rpx;
  margin: 24rpx;
  box-shadow: 0 16rpx 36rpx rgba(42, 55, 45, 0.08);
}
.header-badges {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
}
.name {
  font-size: 36rpx;
  font-weight: 800;
  color: #12231b;
}
.type-badge {
  font-size: 22rpx;
  font-weight: 700;
  color: #244e3f;
  background: rgba(36, 78, 63, 0.1);
  border: 1rpx solid rgba(36, 78, 63, 0.18);
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
}
.sub-type-badge {
  font-size: 22rpx;
  font-weight: 700;
  color: #f7d37b;
  background: #17231d;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
}
.status-banner {
  padding: 16rpx 24rpx;
  border-radius: 8rpx;
  margin: 0 24rpx 18rpx;
  text-align: center;
}
.status-frozen { background: rgba(36, 78, 63, 0.12); border: 1rpx solid rgba(36, 78, 63, 0.24); }
.status-disabled { background: #fff7e7; border: 1rpx solid rgba(188, 119, 32, 0.24); }
.status-cancelled { background: #f7e8de; border: 1rpx solid rgba(183, 94, 43, 0.28); }
.status-text {
  font-size: 26rpx;
  font-weight: 800;
}
.status-frozen .status-text { color: #244e3f; }
.status-disabled .status-text { color: #9b6a29; }
.status-cancelled .status-text { color: #b75e2b; }
.info-section,
.custom-section,
.image-section {
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  padding: 24rpx;
  margin: 0 24rpx 18rpx;
  box-shadow: 0 16rpx 36rpx rgba(42, 55, 45, 0.08);
}
.info-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 0;
  border-bottom: 1rpx solid rgba(33, 54, 44, 0.08);
}
.info-row:last-child {
  border-bottom: none;
}
.label {
  font-size: 26rpx;
  font-weight: 600;
  color: #526159;
  flex-shrink: 0;
  margin-right: 24rpx;
}
.value {
  font-size: 28rpx;
  color: #17231d;
  text-align: right;
  flex: 1;
}
.copy-btns {
  display: flex;
  flex-direction: row;
  gap: 12rpx;
  margin-left: 16rpx;
  flex-shrink: 0;
}
.copy-btn {
  font-size: 22rpx;
  font-weight: 700;
  color: #244e3f;
  padding: 8rpx 16rpx;
  border: 1rpx solid rgba(36, 78, 63, 0.36);
  border-radius: 999rpx;
}
.tags {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10rpx;
}
.tag {
  font-size: 22rpx;
  font-weight: 700;
  color: #244e3f;
  background: rgba(36, 78, 63, 0.1);
  border: 1rpx solid rgba(36, 78, 63, 0.18);
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
}
.section-title {
  display: block;
  font-size: 22rpx;
  font-weight: 700;
  color: #7c5f25;
  text-transform: uppercase;
  letter-spacing: 1rpx;
  margin-bottom: 14rpx;
}
.image-scroll {
  white-space: nowrap;
}
.image-item {
  position: relative;
  display: inline-block;
  margin-right: 16rpx;
  vertical-align: top;
}
.card-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 8rpx;
  display: block;
}
.image-download {
  position: absolute;
  right: 8rpx;
  bottom: 8rpx;
  background: rgba(0, 0, 0, 0.55);
  padding: 6rpx 14rpx;
  border-radius: 999rpx;
}
.image-download-text {
  color: #f7d37b;
  font-size: 20rpx;
  font-weight: 700;
  letter-spacing: 1rpx;
}
.actions {
  display: flex;
  flex-direction: row;
  gap: 18rpx;
  padding: 6rpx 24rpx 12rpx;
}
.btn {
  flex: 1;
  font-size: 28rpx;
  font-weight: 700;
  border-radius: 8rpx;
  padding: 22rpx 0;
  text-align: center;
  border: none;
}
.edit-btn {
  background: #17231d;
  color: #f7d37b;
  box-shadow: 0 18rpx 42rpx rgba(18, 35, 27, 0.26);
}
.delete-btn {
  background: transparent;
  color: #b75e2b;
  border: 2rpx solid #b75e2b;
}
</style>
