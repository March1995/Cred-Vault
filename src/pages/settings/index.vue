<template>
  <view class="settings-page">
    <view class="app-header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <text class="app-header-title">设置</text>
    </view>

    <view class="page-intro">
      <text class="eyebrow">Preferences</text>
      <text class="page-title">设置</text>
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
          <text class="setting-value">{{ currentOCREngine }}</text>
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
.page-intro {
  padding: 32rpx 32rpx 22rpx;
  display: flex;
  flex-direction: column;
}
.eyebrow {
  font-size: 20rpx;
  font-weight: 700;
  color: #7c5f25;
  text-transform: uppercase;
  margin-bottom: 10rpx;
}
.page-title {
  font-size: 52rpx;
  font-weight: 800;
  line-height: 1.1;
  color: #12231b;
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
.setting-value {
  font-size: 26rpx;
  font-weight: 700;
  color: #244e3f;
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
