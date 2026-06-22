<script setup>
import {useI18n} from 'vue-i18n'
import {Close} from "@element-plus/icons-vue";

// 定义接收的 props
defineProps({
  title: { // 对话框标题
    type: String,
    default: '',
  },
  width: { // 对话框宽度
    type: String,
    default: '50%',
  },
  height: { // 对话框内容高度
    type: String,
    default: '',
  },
  confirmBtnText: { // 确认按钮文本
    type: String,
    default: '确定',
  },
  cancelBtnText: { // 取消按钮文本
    type: String,
    default: '取消',
  },
  bgColor: { // 对话框背景颜色
    type: String,
    default: '#ffffff',
  },
  btnColor: { // 按钮颜色
    type: String,
    default: '#5861FE',
  },
  modelValue: { // v-model 绑定的值
    type: Boolean,
    required: true,
  },
  showCancelButton: { // 是否显示取消按钮
    type: Boolean,
    default: true,
  },
  showConfirmButton: { // 是否显示确认按钮
    type: Boolean,
    default: true,
  },
  showFooter: { // 是否显示底部
    type: Boolean,
    default: true,
  },
  showHeader: { // 是否显示头部
    type: Boolean,
    default: true,
  },
  center: { // 是否标题居中
    type: Boolean,
    default: false,
  },
  showCloseIcon: { // 是否显示关闭图标
    type: Boolean,
    default: false,
  },
  destroyOnClose: { // 关闭时销毁对话框
    type: Boolean,
    default: false,
  },
  showCloseBtnColor: { // 关闭按钮颜色
    type: Boolean,
    default: false,
  },
  disabled: { // 确认按钮是否禁用
    type: Boolean,
    default: false,
  },
  confirmLoading: { // 确认按钮加载状态
    type: Boolean,
    default: false,
  },
  draggable: { // 是否可拖动
    type: Boolean,
    default: false,
  },
  overflow: { // 拖动范围可以超出可视区
    type: Boolean,
    default: false,
  },
  appendToBody: {
    type: Boolean,
    default: false,
  }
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
  <el-dialog
      :style="`padding: 0;background: ${bgColor};box-shadow: none;`"
      :model-value="modelValue"
      :title="title"
      :width="width"
      :center="center"
      :show-close="showCloseIcon"
      :before-close="handleClose"
      :destroy-on-close="destroyOnClose"
      :draggable="draggable"
      :overflow="overflow"
      :append-to-body="appendToBody"
      @close="handleClose"
  >
    <!-- 头部插槽 -->
    <template #header v-if="showHeader">
      <slot name="header">
        <div class="flex items-center h-11 px-4 border-b border-gray-200">
          <div class="flex-1">
            <el-text class="text-sm font-bold">{{ title }}</el-text>
          </div>
          <el-link type="info" underline="never" :icon="Close" @click="handleClose"/>
        </div>
      </slot>
    </template>

    <!-- 默认插槽 -->
    <div :style="height ? { maxHeight: height, overflowY: 'auto' } : {}">
      <slot></slot>
    </div>

    <!-- 底部插槽 -->
    <template #footer v-if="showFooter">
      <slot name="footer">
        <div class="dialog-footer">
          <el-button
              v-if="showCancelButton"
              plain
              @click="handleClose"
          >
            {{ cancelBtnText }}
          </el-button>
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
        </div>
      </slot>
    </template>
  </el-dialog>
</template>

<style scoped lang="scss">
.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 10px; /* 按钮之间的间距 */
  padding: 10px 20px; /* 底部按钮的内边距 */
  box-shadow: 1px 0 5px rgba(0, 0, 0, 0.1); /* 添加阴影效果 */
}

div::-webkit-scrollbar {
  width: 5px;
  cursor: pointer;
}

div::-webkit-scrollbar-thumb {
  background-color: #c6c6c6;
  border-radius: 4px;
  cursor: pointer;
}

div::-webkit-scrollbar-track {
  background-color: #f7f5fa;
}

</style>

<style lang="scss">
.el-dialog__header {
  padding: 0 !important;
}
</style>
