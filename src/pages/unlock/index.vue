<template>
  <view class="unlock-page">
    <view class="page-intro">
      <text class="eyebrow">Private Credential Desk</text>
      <text class="page-title">Cred-Vault</text>
      <text class="page-sub">个人与小型企业的卡片、证照和编号保险箱</text>
    </view>

    <view class="form-card">
      <text class="form-eyebrow">{{ isSetup ? 'Unlock' : 'Initial Setup' }}</text>
      <text class="form-title">{{ isSetup ? '解锁' : '设置主密码' }}</text>

      <view v-if="!isSetup" class="form-body">
        <view class="form-row">
          <input
            v-model="password"
            type="safe-password"
            placeholder="请输入主密码"
            class="form-input"
            @confirm="handleSetup"
          />
        </view>
        <view class="form-row">
          <input
            v-model="confirmPassword"
            type="safe-password"
            placeholder="请再次输入主密码"
            class="form-input"
            @confirm="handleSetup"
          />
        </view>
        <button class="primary-btn" @tap="handleSetup" :disabled="!canSetup">确认设置</button>
      </view>

      <view v-else class="form-body">
        <view class="form-row">
          <input
            v-model="password"
            type="safe-password"
            placeholder="请输入主密码"
            class="form-input"
            @confirm="handleUnlock"
          />
        </view>
        <button class="primary-btn" @tap="handleUnlock" :disabled="!password">解锁</button>
      </view>

      <text v-if="error" class="error">{{ error }}</text>
    </view>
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
  min-height: 100vh;
  background:
    radial-gradient(circle at 8% 6%, rgba(211, 177, 103, 0.24), transparent 28%),
    linear-gradient(180deg, #f4efe5 0%, #edf1ea 42%, #f7f6f0 100%);
  color: #17231d;
  padding: 40rpx 24rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.page-intro {
  width: 100%;
  max-width: 600rpx;
  padding: 32rpx 8rpx 28rpx;
  display: flex;
  flex-direction: column;
}
.eyebrow {
  font-size: 20rpx;
  font-weight: 700;
  color: #7c5f25;
  text-transform: uppercase;
  letter-spacing: 1rpx;
  margin-bottom: 10rpx;
}
.page-title {
  font-size: 52rpx;
  font-weight: 800;
  line-height: 1.1;
  color: #12231b;
}
.page-sub {
  max-width: 460rpx;
  font-size: 26rpx;
  color: #526159;
  margin-top: 14rpx;
  line-height: 1.5;
}
.form-card {
  width: 100%;
  max-width: 600rpx;
  background: rgba(255, 255, 255, 0.78);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  padding: 36rpx 28rpx 32rpx;
  margin-top: 8rpx;
  box-shadow: 0 16rpx 36rpx rgba(42, 55, 45, 0.08);
  box-sizing: border-box;
}
.form-eyebrow {
  display: block;
  font-size: 22rpx;
  font-weight: 700;
  color: #7c5f25;
  text-transform: uppercase;
  letter-spacing: 1rpx;
  margin-bottom: 10rpx;
}
.form-title {
  display: block;
  font-size: 36rpx;
  font-weight: 800;
  color: #16221b;
  margin-bottom: 24rpx;
}
.form-body {
  display: flex;
  flex-direction: column;
}
.form-row {
  border-bottom: 1rpx solid rgba(33, 54, 44, 0.08);
}
.form-row:last-of-type {
  border-bottom: none;
}
.form-input {
  width: 100%;
  height: 88rpx;
  font-size: 28rpx;
  color: #17231d;
  background: rgba(244, 239, 229, 0.6);
  border: 1rpx solid rgba(33, 54, 44, 0.08);
  border-radius: 8rpx;
  padding: 0 24rpx;
  margin-bottom: 18rpx;
  box-sizing: border-box;
}
.primary-btn {
  width: 100%;
  background: #17231d;
  color: #f7d37b;
  font-size: 30rpx;
  font-weight: 700;
  border-radius: 8rpx;
  padding: 24rpx 0;
  text-align: center;
  border: none;
  margin-top: 14rpx;
  box-shadow: 0 18rpx 42rpx rgba(18, 35, 27, 0.26);
}
.primary-btn[disabled] {
  opacity: 0.5;
  box-shadow: none;
}
.error {
  display: block;
  color: #b75e2b;
  font-size: 24rpx;
  font-weight: 700;
  margin-top: 20rpx;
  text-align: center;
}
</style>
