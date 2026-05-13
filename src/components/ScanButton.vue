<template>
  <view class="scan-fab" @tap="scanCard">
    <text class="scan-icon">📷</text>
    <text v-if="scanning" class="scan-status">识别中...</text>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useOCR } from '@/composables/useOCR'

const { recognize } = useOCR()
const scanning = ref(false)

function scanCard() {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      const path = res.tempFilePaths[0]
      scanning.value = true
      uni.getFileSystemManager().readFile({
        filePath: path,
        encoding: 'base64',
        success: async (readRes) => {
          const result = await recognize(readRes.data as string)
          scanning.value = false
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
        fail: () => { scanning.value = false },
      })
    },
  })
}
</script>

<style scoped>
.scan-fab {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8rpx;
  padding: 14rpx 22rpx;
  border-radius: 999rpx;
  background: #17231d;
  box-shadow: 0 12rpx 32rpx rgba(22, 35, 28, 0.3);
}
.scan-icon {
  font-size: 30rpx;
}
.scan-status {
  font-size: 22rpx;
  font-weight: 700;
  color: #f7d37b;
}
</style>
