<template>
  <view class="search-bar">
    <input
      :value="modelValue"
      @input="$emit('update:modelValue', ($event as any).detail.value)"
      placeholder="搜索卡片名称、机构、卡号"
      class="input"
    />
  </view>
</template>

<script setup lang="ts">
defineProps<{ modelValue: string }>()
defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<style scoped>
.search-bar {
  padding: 16rpx 24rpx;
  background: #fff;
}
.input {
  height: 72rpx;
  background: #f5f5f5;
  border-radius: 36rpx;
  padding: 0 32rpx;
  font-size: 28rpx;
}
</style>
