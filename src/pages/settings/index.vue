<template>
  <view class="settings-page">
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
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/store/auth'
import { useCardsStore } from '@/store/cards'

const authStore = useAuthStore()
const cardsStore = useCardsStore()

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
  background: #f5f5f5;
}
.settings-group {
  background: #fff;
  border-radius: 16rpx;
  margin: 24rpx;
  padding: 0 24rpx;
}
.group-title {
  font-size: 24rpx;
  color: #999;
  padding: 24rpx 0 8rpx;
}
.setting-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}
.setting-item:last-child {
  border-bottom: none;
}
.setting-label {
  font-size: 30rpx;
  color: #333;
}
.setting-value {
  font-size: 28rpx;
  color: #007aff;
}
.setting-arrow {
  font-size: 36rpx;
  color: #ccc;
}
.setting-input {
  flex: 1;
  text-align: right;
  font-size: 28rpx;
  color: #333;
  margin-left: 24rpx;
}
.setting-item.danger .setting-label {
  color: #e74c3c;
}
</style>
