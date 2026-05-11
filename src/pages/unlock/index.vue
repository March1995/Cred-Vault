<template>
  <view class="unlock-page">
    <view class="logo">
      <text class="logo-text">Cred-Vault</text>
      <text class="logo-sub">卡片证照安全管理</text>
    </view>

    <view v-if="!isSetup" class="form">
      <text class="title">设置主密码</text>
      <input
        v-model="password"
        type="safe-password"
        placeholder="请输入主密码"
        class="input"
        @confirm="handleSetup"
      />
      <input
        v-model="confirmPassword"
        type="safe-password"
        placeholder="请再次输入主密码"
        class="input"
        @confirm="handleSetup"
      />
      <button class="btn" @tap="handleSetup" :disabled="!canSetup">确认设置</button>
    </view>

    <view v-else class="form">
      <text class="title">解锁</text>
      <input
        v-model="password"
        type="safe-password"
        placeholder="请输入主密码"
        class="input"
        @confirm="handleUnlock"
      />
      <button class="btn" @tap="handleUnlock" :disabled="!password">解锁</button>
    </view>

    <text v-if="error" class="error">{{ error }}</text>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/store/auth'

const authStore = useAuthStore()
const password = ref('')
const confirmPassword = ref('')
const error = ref('')
const isSetup = ref(false)

onMounted(async () => {
  isSetup.value = await authStore.checkSetup()
})

const canSetup = computed(() => password.value.length >= 6 && password.value === confirmPassword.value)

async function handleSetup() {
  error.value = ''
  if (!canSetup.value) {
    error.value = '密码至少6位且两次输入一致'
    return
  }
  await authStore.setupMasterPassword(password.value)
  uni.redirectTo({ url: '/pages/home/index' })
}

async function handleUnlock() {
  error.value = ''
  if (!password.value) return
  const success = await authStore.unlock(password.value)
  if (success) {
    uni.redirectTo({ url: '/pages/home/index' })
  } else {
    error.value = '密码错误'
    password.value = ''
  }
}
</script>

<style scoped>
.unlock-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 40rpx;
  background-color: #f5f5f5;
}
.logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 80rpx;
}
.logo-text {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
}
.logo-sub {
  font-size: 28rpx;
  color: #999;
  margin-top: 16rpx;
}
.form {
  width: 100%;
  max-width: 600rpx;
}
.title {
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 40rpx;
  color: #333;
}
.input {
  width: 100%;
  height: 88rpx;
  background: #fff;
  border-radius: 12rpx;
  padding: 0 24rpx;
  margin-bottom: 24rpx;
  font-size: 32rpx;
  box-sizing: border-box;
}
.btn {
  width: 100%;
  height: 88rpx;
  background: #007aff;
  color: #fff;
  border-radius: 12rpx;
  font-size: 32rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 16rpx;
  border: none;
}
.btn[disabled] {
  opacity: 0.5;
}
.error {
  color: #e74c3c;
  font-size: 28rpx;
  margin-top: 24rpx;
}
</style>
