<template>
  <view class="image-uploader">
    <scroll-view scroll-x class="image-list">
      <view v-for="(img, index) in images" :key="index" class="image-wrapper">
        <image :src="img" class="preview" mode="aspectFill" />
        <view class="remove-btn" @tap="$emit('remove', index)">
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
const props = defineProps<{
  images: string[]
  maxCount?: number
}>()
const emit = defineEmits<{ remove: [index: number]; add: [base64: string] }>()

function pickImage() {
  uni.chooseImage({
    count: (props.maxCount ?? 9) - props.images.length,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      for (const path of res.tempFilePaths) {
        uni.getFileSystemManager().readFile({
          filePath: path,
          encoding: 'base64',
          success: (readRes) => {
            emit('add', readRes.data as string)
          },
        })
      }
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
}
.preview {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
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
}
.add-text {
  font-size: 64rpx;
  color: #ccc;
}
</style>
