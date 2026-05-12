<template>
  <view class="card-item" @tap="$emit('tap')" @longpress="showCopyMenu">
    <view class="card-mark"></view>
    <view class="card-icon">
      <text class="icon-text">{{ iconChar }}</text>
    </view>
    <view class="card-info">
      <view class="card-title-row">
        <text class="card-name">{{ card.name }}</text>
        <text class="card-type">{{ typeName }}</text>
        <text v-if="subType" class="card-sub-type">{{ subType }}</text>
      </view>
      <text class="card-issuer">{{ card.issuer || '未填写签发机构' }}</text>
      <text class="card-number">{{ maskedNumber }}</text>
    </view>
    <view v-if="hasRightBadge" class="right-badges">
      <view v-if="status && status !== '正常'" class="status-badge" :class="statusClass">
        <text class="status-text">{{ status }}</text>
      </view>
      <view v-if="isExpiringSoon" class="expiry-badge">
        <text class="expiry-text">即将到期</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { CardType, type Card } from '@/models/card'

const props = defineProps<{ card: Card }>()
defineEmits<{ tap: [] }>()

const iconChar = computed(() => props.card.name.trim().charAt(0) || '证')

const typeLabels: Record<CardType, string> = {
  [CardType.BANK_CARD]: '银行卡',
  [CardType.MEMBER_CARD]: '会员',
  [CardType.ID_CARD]: '身份证',
  [CardType.PASSPORT]: '护照',
  [CardType.DRIVER_LICENSE]: '驾驶证',
  [CardType.HEALTH_INS]: '医保',
  [CardType.SOCIAL_SECURITY]: '社保',
  [CardType.ACCESS]: '门禁',
  [CardType.TRANSIT]: '交通',
  [CardType.OTHER]: '其他',
}

const typeName = computed(() => typeLabels[props.card.type] ?? '凭证')

const subType = computed(() => {
  if (props.card.type !== CardType.BANK_CARD) return ''
  return props.card.customFields.find(f => f.key === 'bankCardSubType')?.value ?? ''
})

const status = computed(() => {
  if (props.card.type !== CardType.BANK_CARD) return ''
  return props.card.customFields.find(f => f.key === 'status')?.value ?? ''
})

const statusClass = computed(() => {
  const s = status.value
  if (s === '冻结') return 'status-frozen'
  if (s === '停用') return 'status-disabled'
  if (s === '注销') return 'status-cancelled'
  return ''
})

const maskedNumber = computed(() => props.card.number)

function showCopyMenu() {
  uni.showActionSheet({
    itemList: ['复制卡号', '复制完整信息'],
    success: (res) => {
      if (res.tapIndex === 0) {
        uni.setClipboardData({ data: props.card.number })
      } else if (res.tapIndex === 1) {
        uni.setClipboardData({ data: `${props.card.issuer} ${props.card.number}` })
      }
    },
  })
}

const isExpiringSoon = computed(() => {
  if (!props.card.expiryDate) return false
  const expiry = new Date(props.card.expiryDate).getTime()
  const now = Date.now()
  const thirtyDays = 30 * 24 * 60 * 60 * 1000
  return expiry - now < thirtyDays && expiry > now
})

const hasRightBadge = computed(() =>
  (status.value && status.value !== '正常') || isExpiringSoon.value,
)
</script>

<style scoped>
.card-item {
  position: relative;
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 24rpx 24rpx 24rpx 28rpx;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.96), rgba(249, 246, 236, 0.9));
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  margin: 12rpx 24rpx;
  box-shadow: 0 14rpx 34rpx rgba(42, 55, 45, 0.08);
  overflow: hidden;
}
.card-mark {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 8rpx;
  background: #244e3f;
}
.card-icon {
  width: 82rpx;
  height: 82rpx;
  border-radius: 8rpx;
  background: #17231d;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 24rpx;
  box-shadow: inset 0 0 0 1rpx rgba(255, 255, 255, 0.08);
}
.icon-text {
  color: #f7d37b;
  font-size: 36rpx;
  font-weight: 800;
}
.card-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.card-title-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
}
.card-name {
  flex: 1;
  font-size: 31rpx;
  font-weight: 800;
  color: #17231d;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-type {
  padding: 4rpx 10rpx;
  border-radius: 999rpx;
  background: rgba(36, 78, 63, 0.1);
  color: #244e3f;
  font-size: 20rpx;
  font-weight: 700;
}
.card-sub-type {
  padding: 4rpx 10rpx;
  border-radius: 999rpx;
  background: #17231d;
  color: #f7d37b;
  font-size: 20rpx;
  font-weight: 700;
}
.right-badges {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8rpx;
  margin-left: 12rpx;
}
.status-badge {
  padding: 6rpx 14rpx;
  border-radius: 8rpx;
}
.status-frozen { background: #e6f2ff; }
.status-disabled { background: #fff3e0; }
.status-cancelled { background: #ffe6e6; }
.status-badge .status-text {
  font-size: 20rpx;
  font-weight: 700;
}
.status-frozen .status-text { color: #007aff; }
.status-disabled .status-text { color: #f57c00; }
.status-cancelled .status-text { color: #ff3b30; }
.card-issuer {
  font-size: 26rpx;
  color: #657269;
  margin-top: 6rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-number {
  font-size: 24rpx;
  color: #8c7b55;
  margin-top: 6rpx;
  font-weight: 700;
}
.expiry-badge {
  background: #fff0d2;
  padding: 6rpx 14rpx;
  border-radius: 8rpx;
}
.expiry-text {
  font-size: 22rpx;
  font-weight: 700;
  color: #9a5125;
}
</style>
