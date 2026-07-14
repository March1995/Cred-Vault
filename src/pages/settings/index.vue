<template>
  <view class="settings-page">
    <view class="app-header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="back-btn" @tap="goBack">
        <view class="back-icon"></view>
      </view>
      <text class="app-header-title">设置</text>
      <view class="app-header-side"></view>
    </view>

    <view class="settings-group">
      <text class="group-title">安全</text>
      <view class="setting-item" @tap="changePassword">
        <text class="setting-label">修改主密码</text>
        <text class="setting-arrow">›</text>
      </view>
    </view>

    <view class="settings-group">
      <text class="group-title">OCR 设置</text>
      <view class="setting-item">
        <text class="setting-label">OCR 引擎</text>
        <picker :range="ocrEngineNames" @change="onOCREngineChange">
          <view class="setting-picker">
            <text class="setting-value">{{ currentOCREngine }}</text>
            <text class="setting-picker-arrow">&#x25BC;</text>
          </view>
        </picker>
      </view>
      <view v-if="currentOCREngine !== '本地引擎'" class="setting-item">
        <text class="setting-label">API Key</text>
        <input
          v-model="ocrApiKey"
          placeholder="输入 API Key"
          class="setting-input"
          @blur="saveOCRConfig"
        />
      </view>
    </view>

    <view class="settings-group">
      <text class="group-title">数据管理</text>
      <view class="setting-item" @tap="exportData(false)">
        <text class="setting-label">导出全部数据</text>
        <text class="setting-arrow">›</text>
      </view>
      <view class="setting-item" @tap="exportData(true)">
        <text class="setting-label">导出（排除敏感信息）</text>
        <text class="setting-arrow">›</text>
      </view>
      <view class="setting-item" @tap="importData">
        <text class="setting-label">导入数据</text>
        <text class="setting-arrow">›</text>
      </view>
      <view class="setting-item danger" @tap="clearData">
        <text class="setting-label">清除所有数据</text>
        <text class="setting-arrow">›</text>
      </view>
    </view>

    <view class="settings-group">
      <view class="setting-item" @tap="lockApp">
        <text class="setting-label">锁定应用</text>
        <text class="setting-arrow">›</text>
      </view>
    </view>

    <BottomNav />
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { useCardsStore } from '@/store/cards'
import BottomNav from '@/components/BottomNav.vue'

const authStore = useAuthStore()
const cardsStore = useCardsStore()

const statusBarHeight = uni.getSystemInfoSync().statusBarHeight ?? 0

const ocrEngineNames = ['本地引擎', '百度 OCR', 'Google Vision']
const currentOCREngine = ref('本地引擎')
const ocrApiKey = ref('')

function onOCREngineChange(e: any) {
  currentOCREngine.value = ocrEngineNames[e.detail.value]
}

function saveOCRConfig() {
  uni.setStorageSync('ocr_config', JSON.stringify({
    engine: currentOCREngine.value,
    apiKey: ocrApiKey.value,
  }))
}

function changePassword() {
  uni.showModal({
    title: '修改主密码',
    editable: true,
    placeholderText: '输入新密码（至少6位）',
    success: (res) => {
      if (res.confirm && res.content && res.content.length >= 6) {
        authStore.setupMasterPassword(res.content)
        uni.showToast({ title: '密码已更新', icon: 'success' })
      }
    },
  })
}

function exportData(excludeSensitive: boolean) {
  let cards = cardsStore.cards
  if (excludeSensitive) {
    cards = cards.map(c => ({
      ...c,
      customFields: c.customFields.filter(f => !f.isSensitive),
      sensitiveFields: [],
    }))
  }
  const data = JSON.stringify(cards, null, 2)
  uni.setClipboardData({
    data,
    success: () => {
      uni.showToast({ title: '数据已复制到剪贴板', icon: 'success' })
    },
  })
}

function importData() {
  uni.getClipboardData({
    success: (res) => {
      try {
        const cards = JSON.parse(res.data)
        if (Array.isArray(cards)) {
          cardsStore.loadCards(cards)
          uni.showToast({ title: `成功导入 ${cards.length} 条数据`, icon: 'success' })
        }
      } catch {
        uni.showToast({ title: '数据格式错误', icon: 'none' })
      }
    },
  })
}

function clearData() {
  uni.showModal({
    title: '确认清除',
    content: '此操作将删除所有数据，且不可恢复。确定继续吗？',
    success: (res) => {
      if (res.confirm) {
        cardsStore.loadCards([])
        uni.showToast({ title: '数据已清除', icon: 'success' })
      }
    },
  })
}

function lockApp() {
  authStore.lock()
  uni.redirectTo({ url: '/pages/unlock/index' })
}

function goBack() {
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  } else {
    uni.redirectTo({ url: '/pages/home/index' })
  }
}
</script>

<style scoped>
.settings-page {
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
  margin-bottom: 24rpx;
  background: rgba(244, 239, 229, 0.92);
  backdrop-filter: blur(8px);
}
.app-header-side {
  width: 64rpx;
  flex-shrink: 0;
}
.back-btn {
  position: relative;
  flex-shrink: 0;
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
.back-btn:active {
  opacity: 0.65;
}
.back-icon {
  width: 32rpx;
  height: 32rpx;
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2317231d' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 18l-6-6 6-6'/%3E%3C/svg%3E");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}
.app-header-title {
  flex: 1;
  text-align: center;
  font-size: 30rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #17231d;
}
.settings-group {
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  margin: 0 24rpx 18rpx;
  padding: 0 24rpx;
  box-shadow: 0 16rpx 36rpx rgba(42, 55, 45, 0.08);
}
.group-title {
  display: block;
  font-size: 22rpx;
  font-weight: 700;
  color: #7c5f25;
  text-transform: uppercase;
  letter-spacing: 1rpx;
  padding: 22rpx 0 6rpx;
}
.setting-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 26rpx 0;
  border-bottom: 1rpx solid rgba(33, 54, 44, 0.08);
}
.setting-item:last-child {
  border-bottom: none;
}
.setting-label {
  font-size: 28rpx;
  font-weight: 600;
  color: #17231d;
}
.setting-picker {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10rpx;
  padding: 10rpx 18rpx;
  background: rgba(36, 78, 63, 0.08);
  border: 1rpx solid rgba(36, 78, 63, 0.14);
  border-radius: 999rpx;
}
.setting-value {
  font-size: 26rpx;
  font-weight: 700;
  color: #244e3f;
}
.setting-picker-arrow {
  font-size: 18rpx;
  color: #6f8579;
}
.setting-arrow {
  font-size: 32rpx;
  color: #99a59c;
}
.setting-input {
  flex: 1;
  text-align: right;
  font-size: 26rpx;
  color: #17231d;
  margin-left: 24rpx;
}
.setting-item.danger .setting-label {
  color: #b75e2b;
}
.setting-item.danger .setting-arrow {
  color: #b75e2b;
}
</style>
