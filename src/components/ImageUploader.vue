<template>
  <view class="image-uploader">
    <!-- Named slots (stacked vertically) -->
    <view v-for="slot in slotView" :key="slot.key" class="named-slot-wrapper">
      <text class="slot-label">{{ slot.label }}</text>
      <view class="named-slot" :class="{ 'named-slot-filled': slot.image }" @tap="onNamedSlotTap(slot)">
        <template v-if="slot.image">
          <image :src="previewSrc(slot.image)" class="slot-image" mode="aspectFill" />
          <view class="remove-btn" @tap.stop="$emit('remove', slot.originalIndex)">
            <text class="remove-text">&times;</text>
          </view>
        </template>
        <template v-else>
          <view class="camera-icon"></view>
          <text class="scan-title">{{ slot.title }}</text>
          <text class="scan-subtitle">{{ slot.subtitle }}</text>
        </template>
      </view>
    </view>

    <!-- Extra images beyond named slots -->
    <view v-if="extraImages.length || canAddExtra" class="extras">
      <text v-if="namedSlots.length" class="slot-label">其他</text>
      <view class="extras-grid">
        <view
          v-for="(img, i) in extraImages"
          :key="img.id"
          class="extra-slot"
          @tap="$emit('preview', namedSlots.length + i)"
        >
          <image :src="previewSrc(img)" class="slot-image" mode="aspectFill" />
          <view class="remove-btn" @tap.stop="$emit('remove', namedSlots.length + i)">
            <text class="remove-text">&times;</text>
          </view>
        </view>
        <view v-if="canAddExtra" class="extra-slot extra-add" @tap="pickImage">
          <text class="extras-add-icon">+</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CardImage } from '@/models/card'

interface NamedSlot {
  label: string
  title: string
  subtitle: string
}

const props = withDefaults(
  defineProps<{
    images: CardImage[]
    maxCount?: number
    namedSlots?: NamedSlot[]
  }>(),
  { maxCount: 9, namedSlots: () => [] },
)
const emit = defineEmits<{
  remove: [index: number]
  add: [image: CardImage]
  preview: [index: number]
}>()

interface SlotView {
  key: string
  label: string
  title: string
  subtitle: string
  image: CardImage | null
  originalIndex: number
}

const slotView = computed<SlotView[]>(() =>
  props.namedSlots.map((spec, i) => ({
    key: `named-${i}`,
    label: spec.label,
    title: spec.title,
    subtitle: spec.subtitle,
    image: props.images[i] ?? null,
    originalIndex: i,
  })),
)

const extraImages = computed(() => props.images.slice(props.namedSlots.length))

const canAddExtra = computed(() => {
  const allNamedFilled = props.images.length >= props.namedSlots.length
  const underMax = props.images.length < props.maxCount
  return allNamedFilled && underMax
})

function previewSrc(img: CardImage) {
  return `data:image/jpeg;base64,${img.thumbnail || img.data}`
}

function onNamedSlotTap(slot: SlotView) {
  if (slot.image) {
    emit('preview', slot.originalIndex)
  } else {
    pickImage()
  }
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
  const remaining = props.maxCount - props.images.length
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
.image-uploader {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.named-slot-wrapper {
  display: flex;
  flex-direction: column;
}
.slot-label {
  font-size: 22rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #758178;
  text-transform: uppercase;
  margin-bottom: 14rpx;
}
.named-slot {
  position: relative;
  width: 100%;
  aspect-ratio: 1.7 / 1;
  border-radius: 20rpx;
  overflow: hidden;
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.6);
  border: 2rpx dashed rgba(36, 78, 63, 0.32);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14rpx;
}
.named-slot:active {
  opacity: 0.7;
}
.named-slot-filled {
  border: none;
  background: linear-gradient(145deg, #f4efe5, #edf1ea);
  box-shadow: 0 12rpx 28rpx rgba(22, 35, 28, 0.1);
}
.camera-icon {
  width: 86rpx;
  height: 86rpx;
  background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 24' fill='none' stroke='%23244e3f' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M22 12.5V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l2-3h6l2 3h0.5'/%3E%3Ccircle cx='12' cy='13' r='3.5'/%3E%3Ccircle cx='23' cy='5' r='3.2' fill='%23244e3f' stroke='none'/%3E%3Cline x1='23' y1='3.4' x2='23' y2='6.6' stroke='%23ffffff' stroke-width='1.2'/%3E%3Cline x1='21.4' y1='5' x2='24.6' y2='5' stroke='%23ffffff' stroke-width='1.2'/%3E%3C/svg%3E");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
}
.scan-title {
  font-size: 30rpx;
  font-weight: 800;
  color: #244e3f;
}
.scan-subtitle {
  font-size: 22rpx;
  color: #758178;
  text-align: center;
  padding: 0 24rpx;
}
.slot-image {
  width: 100%;
  height: 100%;
  display: block;
}
.remove-btn {
  position: absolute;
  top: 12rpx;
  right: 12rpx;
  width: 48rpx;
  height: 48rpx;
  border-radius: 999rpx;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
}
.remove-text {
  color: #fff;
  font-size: 32rpx;
  line-height: 1;
}
/* Extras */
.extras {
  display: flex;
  flex-direction: column;
}
.extras-grid {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16rpx;
}
.extra-slot {
  position: relative;
  width: calc(33.33% - 12rpx);
  aspect-ratio: 1 / 1;
  border-radius: 14rpx;
  overflow: hidden;
  box-sizing: border-box;
  background: rgba(255, 255, 255, 0.6);
  box-shadow: 0 10rpx 22rpx rgba(22, 35, 28, 0.08);
}
.extra-add {
  border: 2rpx dashed rgba(36, 78, 63, 0.32);
  background: rgba(255, 255, 255, 0.6);
  box-shadow: none;
  display: flex;
  align-items: center;
  justify-content: center;
}
.extras-add-icon {
  font-size: 56rpx;
  font-weight: 300;
  color: rgba(36, 78, 63, 0.55);
  line-height: 1;
}
</style>
