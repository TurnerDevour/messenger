<script setup>
import {useI18n} from 'vue-i18n'
import {Close, InfoFilled} from "@element-plus/icons-vue";

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '提示',
  },
  direction: {
    type: String,
    default: 'rtl',
  },
  size: {
    type: [String, Number],
    default: '50%',
  },
  showCloseIcon: {
    type: Boolean,
    default: false,
  },
  showCancelButton: {
    type: Boolean,
    default: true,
  },
  showConfirmButton: {
    type: Boolean,
    default: true,
  },
  showFooter: {
    type: Boolean,
    default: true,
  },
  destroyOnClose: {
    type: Boolean,
    default: false,
  },
  withHeader: {
    type: Boolean,
    default: true,
  },
  disabled: { // 确认按钮是否禁用
    type: Boolean,
    default: false,
  },
  confirmLoading: { // 确认按钮加载状态
    type: Boolean,
    default: false,
  },
  showTip: {
    type: Boolean,
    default: false,
  },
  tipText: {
    type: String,
    default: '',
  },
  tipPlacement: {
    type: String,
    default: 'top',
  },
  btnColor: { // 按钮颜色
    type: String,
    default: '#5861FE',
  },
  confirmBtnText: { // 确认按钮文本
    type: String,
    default: '确定',
  },
  cancelBtnText: { // 取消按钮文本
    type: String,
    default: '取消',
  },
})
// 定义事件
const emit = defineEmits(['update:modelValue', 'close', 'confirm'])

// 关闭对话框
const handleClose = () => {
  emit('update:modelValue', false)
  emit('close')
}

// 确认按钮事件
const handleConfirm = () => {
  emit('confirm')
}
</script>

<template>
  <el-drawer
      :model-value="modelValue"
      :title="title"
      :direction="direction"
      :size="size"
      :before-close="handleClose"
      :destroy-on-close="destroyOnClose"
      :show-close="showCloseIcon"
      :with-header="withHeader"
      @close="handleClose"
  >

    <!-- 头部插槽 -->
    <template #header>
      <slot name="header">
        <div class="flex items-center h-11 px-4 border-b border-gray-200">
          <div class="flex items-center flex-1">
            <span class="text-sm font-bold">{{ title }}</span>
            <template v-if="showTip">
              <el-tooltip :placement="tipPlacement">
                <template #content>
                  <div class="max-w-96">
                    <span>{{ tipText }}</span>
                  </div>
                </template>
                <el-icon class="ml-2 text-gray-400">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </template>
          </div>
          <el-link underline="never" :icon="Close" @click="handleClose"></el-link>
        </div>
      </slot>
    </template>

    <!-- 默认插槽 -->
    <slot></slot>

    <!-- 底部插槽 -->
    <template #footer v-if="showFooter">
      <slot name="footer">
        <div class="drawer-footer-wrapper">
          <el-button
              v-if="showConfirmButton"
              dark
              :disabled="disabled"
              :color="btnColor"
              :loading="confirmLoading"
              @click="handleConfirm"
          >
            {{ confirmBtnText }}
          </el-button>
          <el-button
              v-if="showCancelButton"
              plain
              @click="handleClose"
          >
            {{ cancelBtnText }}
          </el-button>
        </div>
      </slot>
    </template>

  </el-drawer>
</template>

<style lang="scss">
.el-drawer__header {
  margin-bottom: 0 !important;
  padding: 0 !important;
}

.el-drawer__body {
  padding: 0 !important;
}

.el-drawer__footer {
  padding: 0 !important;
}
</style>
