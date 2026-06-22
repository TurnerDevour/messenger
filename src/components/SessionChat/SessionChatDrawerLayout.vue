<script setup>
const props = defineProps({
  showFooter: {
    type: Boolean,
    default: true,
  },
  showConfirmButton: {
    type: Boolean,
    default: false,
  },
  confirmButtonText: {
    type: String,
    default: '确认',
  },
  footerClass: {
    type: String,
    default: 'w-full h-14 border-t border-gray-200 flex items-center justify-between',
  },
  cancelButtonClass: {
    type: String,
    default: 'ml-2',
  },
})

const emit = defineEmits(['cancel', 'confirm'])
</script>

<template>
  <div class="w-full h-screen flex flex-col">
    <div class="flex flex-1 min-h-0 overflow-hidden">
      <div class="flex flex-col w-2/3 border-r border-gray-200 min-w-0 overflow-hidden">
        <slot name="header"/>
        <slot name="chat"/>
      </div>
      <div class="flex flex-col w-1/3 min-w-0 overflow-hidden">
        <slot name="aside"/>
      </div>
    </div>

    <div v-if="showFooter" :class="footerClass">
      <slot name="footer">
        <el-button plain :class="cancelButtonClass" @click="emit('cancel')">取消</el-button>
        <el-button v-if="showConfirmButton" type="primary" @click="emit('confirm')">{{ confirmButtonText }}</el-button>
      </slot>
    </div>
  </div>
</template>

