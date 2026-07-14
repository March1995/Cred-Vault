<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'

onLaunch(() => {
  console.log('App Launch')
})

onShow(() => {
  console.log('App Show')
})

onHide(() => {
  console.log('App Hide')
})
</script>

<style>
page {
  background-color: #f8f8f8;
  height: 100%;
  font-size: 32rpx;
  line-height: 1.6;
}

/* H5 picker 弹层主题（微信小程序端为原生控件，不受影响）。
   uni-app 前缀用于压过组件内置样式的同特异性规则；
   注意 .uni-selector-select 挂在全屏 fixed 容器上，绝不能直接给它设背景。 */
uni-app .uni-picker-container .uni-picker-custom {
  background-color: #f7f6f0;
  border-radius: 12px 12px 0 0;
  overflow: hidden;
}
uni-app .uni-picker-container .uni-picker-header {
  background-color: #f4efe5;
}
uni-app .uni-picker-container .uni-picker-header:after {
  border-bottom-color: rgba(33, 54, 44, 0.12);
  color: rgba(33, 54, 44, 0.12);
}
uni-app .uni-picker-container .uni-picker-action.uni-picker-action-cancel {
  color: #758178;
  font-size: 15px;
}
uni-app .uni-picker-container .uni-picker-action.uni-picker-action-confirm {
  color: #244e3f;
  font-weight: 700;
  font-size: 15px;
}
uni-app .uni-picker-container .uni-picker-content {
  background-color: #f7f6f0;
}
uni-app .uni-picker-container .uni-picker-item {
  color: #17231d;
  font-size: 15px;
}
uni-app .uni-picker-container .uni-picker-view-indicator:before {
  border-top-color: rgba(36, 78, 63, 0.22);
}
uni-app .uni-picker-container .uni-picker-view-indicator:after {
  border-bottom-color: rgba(36, 78, 63, 0.22);
}
/* 宽屏下拉列表形态（selector 模式）：只作用于下拉面板本身 */
uni-app .uni-selector-select .uni-picker-select {
  background-color: #f7f6f0;
}
uni-app .uni-selector-select .uni-picker-item {
  color: #526159;
}
uni-app .uni-selector-select .uni-picker-item:hover {
  background-color: rgba(36, 78, 63, 0.08);
}
uni-app .uni-selector-select .uni-picker-item.selected {
  color: #244e3f;
  font-weight: 700;
}
</style>
