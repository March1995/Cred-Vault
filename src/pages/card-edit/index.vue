<template>
  <view class="edit-page">
    <!-- Type Picker -->
    <view class="form-section">
      <text class="section-title">卡片类型</text>
      <picker :range="typeLabels" @change="onTypeChange">
        <view class="picker-value">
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
        <picker mode="date" @change="onExpiryChange" :value="form.expiryDate || ''">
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

    <!-- Image Upload -->
    <view class="form-section">
      <text class="section-title">照片</text>
      <ImageUploader
        :images="imagePreviews"
        :maxCount="9"
        @add="onImageAdd"
        @remove="onImageRemove"
      />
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
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useCardsStore } from '@/store/cards'
import { CardType, type Card } from '@/models/card'
import { getFieldDefinitions } from '@/config/card-schemas'
import { shouldWarnField } from '@/services/sensitive'
import ImageUploader from '@/components/ImageUploader.vue'

const store = useCardsStore()

// Edit mode state
const editId = ref<string | null>(null)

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
const imageBase64List = ref<string[]>([])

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
  // Reset type-specific field values when type changes
  typeFieldValues.value = {}
}

// Expiry date picker
function onExpiryChange(e: any) {
  form.value.expiryDate = e.detail.value as string
}

// Tags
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

// Type-specific custom fields
const typeFields = computed(() => {
  return getFieldDefinitions(form.value.type).filter(
    (f) => !['name', 'issuer', 'number', 'expiryDate'].includes(f.key),
  )
})

// Extra custom fields
function addExtraField() {
  extraFields.value.push({ key: '', value: '', isSensitive: false })
}

function removeExtraField(index: number) {
  extraFields.value.splice(index, 1)
}

// Sensitive field warning
function checkSensitive(fieldKey: string) {
  const result = shouldWarnField(form.value.type, fieldKey)
  if (result.shouldWarn) {
    warningMessage.value = result.message
    showWarning.value = true
  }
}

// Image upload
const imagePreviews = computed(() =>
  imageBase64List.value.map((b64) => `data:image/jpeg;base64,${b64}`),
)

function onImageAdd(base64: string) {
  imageBase64List.value.push(base64)
}

function onImageRemove(index: number) {
  imageBase64List.value.splice(index, 1)
}

// Load card for editing or OCR prefill
onLoad((options) => {
  if (!options) return
  const id = options.id
  if (id) {
    editId.value = id
    const card = store.cards.find((c) => c.id === id)
    if (card) {
      loadCardData(card)
    }
  } else if (options.number) {
    // Prefill from OCR result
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

  // Restore type-specific custom field values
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

  // Restore images
  imageBase64List.value = card.images.map((img) => img.data)
}

// Save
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

  // Build customFields from type-specific fields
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

  // Add extra custom fields
  for (const ef of extraFields.value) {
    if (ef.key.trim() && ef.value.trim()) {
      customFields.push({
        key: ef.key.trim(),
        value: ef.value.trim(),
        isSensitive: ef.isSensitive,
      })
    }
  }

  // Extract sensitiveFields from customFields
  const sensitiveFields = customFields.filter((f) => f.isSensitive).map((f) => f.key)

  // Build images array
  const existingCard = editId.value ? store.cards.find((c) => c.id === editId.value) : null
  const images = imageBase64List.value.map((data, index) => ({
    id: existingCard && index < existingCard.images.length
      ? existingCard.images[index].id
      : `${Date.now()}-${index}`,
    data,
    thumbnail: data,
    createdAt: Date.now(),
  }))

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

  uni.navigateBack()
}
</script>

<style scoped>
.edit-page {
  padding: 24rpx;
  background: #f5f5f5;
  min-height: 100vh;
  padding-bottom: 180rpx;
}
.form-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 24rpx;
}
.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 16rpx;
}
.form-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}
.form-row:last-child {
  border-bottom: none;
}
.form-label {
  font-size: 28rpx;
  color: #666;
  width: 160rpx;
  flex-shrink: 0;
}
.form-input {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  text-align: right;
}
.picker-value {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 0;
}
.picker-arrow {
  font-size: 20rpx;
  color: #999;
  margin-left: 8rpx;
}
.placeholder {
  color: #ccc;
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
  background: #e6f2ff;
  padding: 8rpx 20rpx;
  border-radius: 8rpx;
}
.tag-text {
  font-size: 24rpx;
  color: #007aff;
}
/* Extra custom fields */
.extra-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 16rpx;
}
.extra-input {
  flex: 1;
  font-size: 26rpx;
  color: #333;
  padding: 12rpx 16rpx;
  background: #f8f8f8;
  border-radius: 8rpx;
}
.sensitive-toggle {
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
}
.toggle-on {
  font-size: 24rpx;
  color: #ff3b30;
  background: #ffe6e6;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
}
.toggle-off {
  font-size: 24rpx;
  color: #999;
  background: #f0f0f0;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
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
  color: #ff3b30;
}
.add-extra {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16rpx 0;
  border: 2rpx dashed #ccc;
  border-radius: 8rpx;
}
.add-extra-text {
  font-size: 28rpx;
  color: #007aff;
}
/* Actions */
.actions {
  padding: 32rpx 0;
}
.save-btn {
  width: 100%;
  background: #007aff;
  color: #fff;
  font-size: 32rpx;
  border-radius: 12rpx;
  padding: 24rpx 0;
  text-align: center;
  border: none;
}
/* Warning Modal */
.modal-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}
.modal-content {
  width: 560rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 48rpx 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.modal-title {
  font-size: 34rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 24rpx;
}
.modal-text {
  font-size: 28rpx;
  color: #666;
  text-align: center;
  margin-bottom: 40rpx;
  line-height: 1.6;
}
.modal-btn {
  background: #007aff;
  color: #fff;
  font-size: 30rpx;
  border-radius: 12rpx;
  padding: 16rpx 64rpx;
  text-align: center;
  border: none;
}
</style>
