<template>
  <view class="image-uploader">
    <scroll-view scroll-x class="image-list">
      <view v-for="(img, index) in images" :key="img.id" class="image-wrapper">
        <image :src="previewSrc(img)" class="preview" mode="aspectFill" @tap="$emit('preview', index)" />
        <view class="remove-btn" @tap.stop="$emit('remove', index)">
          <text class="remove-text">&times;</text>
        </view>
      </view>
      <view class="add-btn" @tap="pickImage" v-if="images.length < (maxCount ?? 9)">
        <text class="add-text">+</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import type { CardImage } from '@/models/card'

const props = defineProps<{
  images: CardImage[]
  maxCount?: number
}>()
const emit = defineEmits<{ remove: [index: number]; add: [image: CardImage]; preview: [index: number] }>()

function previewSrc(img: CardImage) {
  return `data:image/jpeg;base64,${img.thumbnail || img.data}`
}

async function readAsBase64(filePath: string): Promise<string> {
  // #ifdef H5
  const res = await fetch(filePath)
  const blob = await res.blob()
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      const comma = result.indexOf(',')
      resolve(comma >= 0 ? result.slice(comma + 1) : result)
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  // #endif
  // #ifndef H5
  return await new Promise<string>((resolve, reject) => {
    uni.getFileSystemManager().readFile({
      filePath,
      encoding: 'base64',
      success: (r) => resolve(r.data as string),
      fail: (e) => reject(e),
    })
  })
  // #endif
}

function genId() {
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function pickImage() {
  const remaining = (props.maxCount ?? 9) - props.images.length
  if (remaining <= 0) return
  uni.chooseImage({
    count: remaining,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      for (const path of res.tempFilePaths) {
        try {
          const data = await readAsBase64(path)
          emit('add', {
            id: genId(),
            data,
            thumbnail: data,
            createdAt: Date.now(),
          })
        } catch (err) {
          uni.showToast({ title: '图片读取失败', icon: 'none' })
          console.error('[ImageUploader] readFile failed', err)
        }
      }
    },
    fail: (err) => {
      const msg = (err as { errMsg?: string })?.errMsg ?? ''
      if (msg.includes('cancel')) return
      uni.showToast({ title: '选择图片失败', icon: 'none' })
      console.error('[ImageUploader] chooseImage failed', err)
    },
  })
}
</script>

<style scoped>
.image-list {
  white-space: nowrap;
  padding: 16rpx 0;
}
.image-wrapper {
  display: inline-block;
  position: relative;
  margin-right: 16rpx;
  vertical-align: top;
}
.preview {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  box-sizing: border-box;
  display: block;
}
.remove-btn {
  position: absolute;
  top: -10rpx;
  right: -10rpx;
  width: 40rpx;
  height: 40rpx;
  border-radius: 20rpx;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
}
.remove-text {
  color: #fff;
  font-size: 28rpx;
  line-height: 1;
}
.add-btn {
  display: inline-flex;
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  border: 2rpx dashed #ccc;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  vertical-align: top;
}
.add-text {
  font-size: 64rpx;
  color: #ccc;
}
</style>
