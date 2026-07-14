<template>
  <view class="edit-page">
    <view class="app-header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="app-header-side">
        <text v-if="canGoBack" class="back-btn" @tap="goBack">‹</text>
      </view>
      <text class="app-header-title">{{ editId ? '编辑卡片' : '添加卡片' }}</text>
      <view class="app-header-side"></view>
    </view>

    <!-- Image Upload (auto OCR) -->
    <view class="form-section">
      <view class="section-heading-row">
        <text class="section-title">证件照片预览</text>
        <text v-if="ocrProcessing" class="ocr-status">识别中...</text>
        <text v-else-if="ocrHint" class="ocr-status ocr-status-done">{{ ocrHint }}</text>
      </view>
      <ImageUploader
        :images="imageList"
        :maxCount="9"
        :namedSlots="cardImageSlots"
        @add="onImageAdd"
        @remove="onImageRemove"
        @preview="onImagePreview"
      />
    </view>

    <!-- Type Picker -->
    <view class="form-section">
      <text class="section-title">卡片类型</text>
      <picker :range="typeLabels" @change="onTypeChange">
        <view class="picker-value picker-value-block">
          <text>{{ currentTypeLabel }}</text>
          <text class="picker-arrow">&#x25BC;</text>
        </view>
      </picker>
    </view>

    <!-- Basic Info -->
    <view class="form-section">
      <text class="section-title">基本信息</text>
      <view class="form-row">
        <text class="form-label">名称 *</text>
        <input
          v-model="form.name"
          class="form-input"
          placeholder="卡片名称"
          @focus="checkSensitive('name')"
        />
      </view>
      <view class="form-row">
        <text class="form-label">发卡机构</text>
        <input
          v-model="form.issuer"
          class="form-input"
          placeholder="发卡机构"
          @focus="checkSensitive('issuer')"
        />
      </view>
      <view class="form-row">
        <text class="form-label">编号 *</text>
        <input
          v-model="form.number"
          class="form-input"
          placeholder="卡号/编号"
          @focus="checkSensitive('number')"
        />
      </view>
      <view class="form-row">
        <text class="form-label">到期日期</text>
        <picker class="form-picker" mode="date" @change="onExpiryChange" :value="form.expiryDate || ''">
          <view class="picker-value">
            <text :class="form.expiryDate ? '' : 'placeholder'">
              {{ form.expiryDate || '选择日期' }}
            </text>
            <text class="picker-arrow">&#x25BC;</text>
          </view>
        </picker>
      </view>
    </view>

    <!-- Tags -->
    <view class="form-section">
      <text class="section-title">标签</text>
      <view class="tags-container">
        <view
          v-for="(tag, index) in form.tags"
          :key="index"
          class="tag-item"
          @tap="removeTag(index)"
        >
          <text class="tag-text">{{ tag }} &times;</text>
        </view>
      </view>
      <view class="form-row">
        <input
          v-model="tagInput"
          class="form-input"
          placeholder="输入标签后按确认"
          @confirm="addTag"
        />
      </view>
    </view>

    <!-- Type-specific Custom Fields -->
    <view v-if="typeFields.length > 0" class="form-section">
      <text class="section-title">自定义字段</text>
      <view v-for="field in typeFields" :key="field.key" class="form-row">
        <text class="form-label">{{ field.label }}</text>
        <picker
          v-if="field.type === 'select' && field.options"
          class="form-picker"
          :range="field.options"
          @change="(e: any) => typeFieldValues[field.key] = field.options![e.detail.value]"
        >
          <view class="picker-value">
            <text :class="typeFieldValues[field.key] ? '' : 'placeholder'">
              {{ typeFieldValues[field.key] || field.placeholder || '请选择' }}
            </text>
            <text class="picker-arrow">&#x25BC;</text>
          </view>
        </picker>
        <input
          v-else
          v-model="typeFieldValues[field.key]"
          class="form-input"
          :placeholder="field.placeholder || ''"
          @focus="checkSensitive(field.key)"
        />
      </view>
    </view>

    <!-- Extra Custom Fields -->
    <view class="form-section">
      <text class="section-title">扩展字段</text>
      <view v-for="(ef, index) in extraFields" :key="index" class="extra-row">
        <input v-model="ef.key" class="extra-input" placeholder="字段名" />
        <input v-model="ef.value" class="extra-input" placeholder="字段值" />
        <view class="sensitive-toggle" @tap="ef.isSensitive = !ef.isSensitive">
          <text :class="ef.isSensitive ? 'toggle-on' : 'toggle-off'">
            {{ ef.isSensitive ? '敏感' : '普通' }}
          </text>
        </view>
        <view class="remove-extra" @tap="removeExtraField(index)">
          <text class="remove-extra-text">&times;</text>
        </view>
      </view>
      <view class="add-extra" @tap="addExtraField">
        <text class="add-extra-text">+ 添加字段</text>
      </view>
    </view>

    <!-- Save Button -->
    <view class="actions">
      <button class="save-btn" @tap="save">保存</button>
    </view>

    <!-- Sensitive Warning Modal -->
    <view v-if="showWarning" class="modal-mask" @tap="showWarning = false">
      <view class="modal-content" @tap.stop>
        <text class="modal-title">安全提示</text>
        <text class="modal-text">{{ warningMessage }}</text>
        <button class="modal-btn" @tap="showWarning = false">我知道了</button>
      </view>
    </view>

    <BottomNav />
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card, type CardImage } from '@/models/card'
import { getFieldDefinitions } from '@/config/card-schemas'
import { shouldWarnField } from '@/services/sensitive'
import { useOCR } from '@/composables/useOCR'
import ImageUploader from '@/components/ImageUploader.vue'
import BottomNav from '@/components/BottomNav.vue'

const store = useCardsStore()
const { recognize, isProcessing: ocrProcessing } = useOCR()
const ocrHint = ref('')

const statusBarHeight = uni.getSystemInfoSync().statusBarHeight ?? 0

// Edit mode state
const editId = ref<string | null>(null)
const canGoBack = ref(false)

// Form state
const form = ref({
  type: CardType.BANK_CARD,
  name: '',
  issuer: '',
  number: '',
  expiryDate: '',
  tags: [] as string[],
})

const tagInput = ref('')
const typeFieldValues = ref<Record<string, string>>({})
const extraFields = ref<{ key: string; value: string; isSensitive: boolean }[]>([])
const imageList = ref<CardImage[]>([])

const cardImageSlots = [
  { label: '正面', title: '扫描正面', subtitle: '点击拍摄或上传图片' },
  { label: '反面', title: '扫描反面', subtitle: '上传后将自动识别卡号等信息' },
]

// Warning modal state
const showWarning = ref(false)
const warningMessage = ref('')

// Type picker data
const typeLabels = [
  '银行卡',
  '会员卡',
  '身份证',
  '护照',
  '驾驶证',
  '医保卡',
  '社保卡',
  '门禁卡',
  '公交卡',
  '其他',
]
const typeValues = Object.values(CardType)

const currentTypeLabel = computed(() => {
  const index = typeValues.indexOf(form.value.type)
  return index >= 0 ? typeLabels[index] : '其他'
})

function onTypeChange(e: any) {
  const index = e.detail.value as number
  const newType = typeValues[index]
  form.value.type = newType
  typeFieldValues.value = {}
}

function onExpiryChange(e: any) {
  form.value.expiryDate = e.detail.value as string
}

function addTag() {
  const tag = tagInput.value.trim()
  if (tag && !form.value.tags.includes(tag)) {
    form.value.tags.push(tag)
  }
  tagInput.value = ''
}

function removeTag(index: number) {
  form.value.tags.splice(index, 1)
}

const typeFields = computed(() => {
  return getFieldDefinitions(form.value.type).filter(
    (f) => !['name', 'issuer', 'number', 'expiryDate'].includes(f.key),
  )
})

function addExtraField() {
  extraFields.value.push({ key: '', value: '', isSensitive: false })
}

function removeExtraField(index: number) {
  extraFields.value.splice(index, 1)
}

function checkSensitive(fieldKey: string) {
  const result = shouldWarnField(form.value.type, fieldKey)
  if (result.shouldWarn) {
    warningMessage.value = result.message
    showWarning.value = true
  }
}

function onImageAdd(img: CardImage) {
  imageList.value.push(img)
  void runOCR(img)
}

const BASIC_FIELD_KEYS = ['name', 'issuer', 'number', 'expiryDate'] as const

async function runOCR(img: CardImage) {
  ocrHint.value = ''
  const result = await recognize(img.data)
  if (!result || !result.fields.length) {
    ocrHint.value = '未识别到字段'
    return
  }

  let filled = 0
  for (const field of result.fields) {
    if ((BASIC_FIELD_KEYS as readonly string[]).includes(field.key)) {
      const key = field.key as (typeof BASIC_FIELD_KEYS)[number]
      if (!form.value[key]) {
        form.value[key] = field.value
        filled++
      }
    } else if (typeFields.value.some((f) => f.key === field.key)) {
      if (!typeFieldValues.value[field.key]) {
        typeFieldValues.value[field.key] = field.value
        filled++
      }
    }
  }

  ocrHint.value = filled > 0 ? `已自动填入 ${filled} 项` : '识别完成,无新增字段'
}

function onImageRemove(index: number) {
  imageList.value.splice(index, 1)
}

function onImagePreview(index: number) {
  const urls = imageList.value.map(
    (img) => `data:image/jpeg;base64,${img.data}`,
  )
  if (!urls.length) return
  uni.previewImage({
    urls,
    current: urls[index],
  })
}

onLoad((options) => {
  canGoBack.value = getCurrentPages().length > 1
  if (!options) return
  const id = options.id
  if (id) {
    editId.value = id
    const card = store.cards.find((c) => c.id === id)
    if (card) {
      loadCardData(card)
    }
  } else if (options.number) {
    if (options.number) form.value.number = decodeURIComponent(options.number)
    if (options.expiryDate) form.value.expiryDate = decodeURIComponent(options.expiryDate)
  }
})

function loadCardData(card: Card) {
  form.value.type = card.type
  form.value.name = card.name
  form.value.issuer = card.issuer
  form.value.number = card.number
  form.value.expiryDate = card.expiryDate ?? ''
  form.value.tags = [...card.tags]

  for (const cf of card.customFields) {
    const isTypeField = typeFields.value.some((f) => f.key === cf.key)
    if (isTypeField) {
      typeFieldValues.value[cf.key] = cf.value
    } else {
      extraFields.value.push({
        key: cf.key,
        value: cf.value,
        isSensitive: cf.isSensitive,
      })
    }
  }

  imageList.value = card.images.map((img) => ({ ...img }))
}

function save() {
  const name = form.value.name.trim()
  const number = form.value.number.trim()

  if (!name) {
    uni.showToast({ title: '请输入名称', icon: 'none' })
    return
  }
  if (!number) {
    uni.showToast({ title: '请输入编号', icon: 'none' })
    return
  }

  const customFields: { key: string; value: string; isSensitive: boolean }[] = []
  for (const field of typeFields.value) {
    const val = typeFieldValues.value[field.key]?.trim()
    if (val) {
      customFields.push({
        key: field.key,
        value: val,
        isSensitive: field.isSensitive,
      })
    }
  }

  for (const ef of extraFields.value) {
    if (ef.key.trim() && ef.value.trim()) {
      customFields.push({
        key: ef.key.trim(),
        value: ef.value.trim(),
        isSensitive: ef.isSensitive,
      })
    }
  }

  const sensitiveFields = customFields.filter((f) => f.isSensitive).map((f) => f.key)

  const images = imageList.value.map((img) => ({ ...img }))

  if (editId.value) {
    store.updateCard(editId.value, {
      type: form.value.type,
      name,
      issuer: form.value.issuer.trim(),
      number,
      expiryDate: form.value.expiryDate || null,
      tags: form.value.tags,
      sensitiveFields,
      customFields,
      images,
    })
  } else {
    store.addCard({
      type: form.value.type,
      name,
      issuer: form.value.issuer.trim(),
      number,
      expiryDate: form.value.expiryDate || undefined,
      tags: form.value.tags,
      sensitiveFields,
      customFields,
      images,
    })
  }

  uni.redirectTo({ url: '/pages/card-list/index' })
}

function goBack() {
  uni.navigateBack({
    fail: () => uni.redirectTo({ url: '/pages/card-list/index' }),
  })
}
</script>

<style scoped>
.edit-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at 8% 6%, rgba(211, 177, 103, 0.24), transparent 28%),
    linear-gradient(180deg, #f4efe5 0%, #edf1ea 42%, #f7f6f0 100%);
  padding-bottom: 200rpx;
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
  width: 56rpx;
  flex-shrink: 0;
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
  flex: 1;
  text-align: center;
  font-size: 30rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
  color: #17231d;
}
.form-section {
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  padding: 24rpx;
  margin: 0 24rpx 18rpx;
  box-shadow: 0 16rpx 36rpx rgba(42, 55, 45, 0.08);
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
.section-heading-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14rpx;
}
.section-heading-row .section-title {
  margin-bottom: 0;
}
.ocr-status {
  font-size: 22rpx;
  font-weight: 700;
  color: #b75e2b;
}
.ocr-status-done {
  color: #244e3f;
}
.form-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 18rpx 0;
  border-bottom: 1rpx solid rgba(33, 54, 44, 0.08);
}
.form-row:last-child {
  border-bottom: none;
}
.form-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #526159;
  width: 160rpx;
  flex-shrink: 0;
}
.form-input {
  flex: 1;
  font-size: 28rpx;
  color: #17231d;
  text-align: right;
}
.form-picker {
  flex: 1;
  min-width: 0;
}
.picker-value {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-end;
  gap: 8rpx;
  padding: 12rpx 20rpx;
  background: rgba(244, 239, 229, 0.6);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  font-size: 28rpx;
  color: #17231d;
}
.picker-value-block {
  justify-content: space-between;
  margin-top: 12rpx;
}
.picker-arrow {
  font-size: 18rpx;
  color: #99a59c;
  flex-shrink: 0;
}
.placeholder {
  color: #b6bcb3;
}
/* Tags */
.tags-container {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 12rpx;
}
.tag-item {
  background: rgba(36, 78, 63, 0.1);
  border: 1rpx solid rgba(36, 78, 63, 0.18);
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
}
.tag-text {
  font-size: 22rpx;
  font-weight: 700;
  color: #244e3f;
}
/* Extra custom fields */
.extra-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 14rpx;
}
.extra-input {
  flex: 1;
  font-size: 26rpx;
  color: #17231d;
  padding: 14rpx 18rpx;
  background: rgba(244, 239, 229, 0.6);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
}
.sensitive-toggle {
  flex-shrink: 0;
}
.toggle-on {
  font-size: 22rpx;
  font-weight: 700;
  color: #fff7e7;
  background: #b75e2b;
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
}
.toggle-off {
  font-size: 22rpx;
  font-weight: 700;
  color: #526159;
  background: rgba(33, 54, 44, 0.08);
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
}
.remove-extra {
  width: 48rpx;
  height: 48rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.remove-extra-text {
  font-size: 36rpx;
  color: #b75e2b;
}
.add-extra {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18rpx 0;
  border: 2rpx dashed rgba(33, 54, 44, 0.24);
  border-radius: 8rpx;
}
.add-extra-text {
  font-size: 26rpx;
  font-weight: 700;
  color: #244e3f;
}
/* Actions */
.actions {
  padding: 12rpx 24rpx 24rpx;
}
.save-btn {
  width: 100%;
  background: #17231d;
  color: #f7d37b;
  font-size: 30rpx;
  font-weight: 700;
  border-radius: 8rpx;
  padding: 24rpx 0;
  text-align: center;
  border: none;
  box-shadow: 0 18rpx 42rpx rgba(18, 35, 27, 0.26);
}
/* Warning Modal */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(18, 35, 27, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}
.modal-content {
  width: 560rpx;
  background: #f7f6f0;
  border: 1rpx solid rgba(33, 54, 44, 0.12);
  border-radius: 8rpx;
  padding: 44rpx 36rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 28rpx 56rpx rgba(22, 35, 28, 0.2);
}
.modal-title {
  font-size: 32rpx;
  font-weight: 800;
  color: #17231d;
  margin-bottom: 18rpx;
}
.modal-text {
  font-size: 26rpx;
  color: #526159;
  text-align: center;
  margin-bottom: 32rpx;
  line-height: 1.6;
}
.modal-btn {
  background: #17231d;
  color: #f7d37b;
  font-size: 28rpx;
  font-weight: 700;
  border-radius: 8rpx;
  padding: 16rpx 56rpx;
  text-align: center;
  border: none;
}
</style>
