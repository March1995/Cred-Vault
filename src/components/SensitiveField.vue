<template>
  <view class="sensitive-field">
    <text v-if="!revealed" class="masked" @tap="reveal">*** 点击显示 ***</text>
    <text v-else class="revealed" @tap="hide">{{ value }}</text>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ value: string }>()
const revealed = ref(false)
function reveal() { revealed.value = true }
function hide() { revealed.value = false }
</script>

<style scoped>
.sensitive-field {
  display: inline;
}
.masked {
  color: #999;
  font-size: 26rpx;
}
.revealed {
  color: #333;
  font-size: 26rpx;
}
</style>
