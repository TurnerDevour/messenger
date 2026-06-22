<script setup>
import {Loading} from '@element-plus/icons-vue'

const props = defineProps({
  text: {
    type: String,
    default: '加载中...',
  },
  size: {
    type: [String, Number],
    default: 14,
  },
  overlay: {
    type: Boolean,
    default: false,
  },
  fullHeight: {
    type: [String, Number],
    default: null,
  },
  inline: {
    type: Boolean,
    default: false,
  },
  cardClass: {
    type: String,
    default: '',
  },
})

const containerStyle = computed(() => {
  if (props.fullHeight == null || props.overlay) {
    return undefined
  }

  const height = typeof props.fullHeight === 'number' ? `${props.fullHeight}px` : props.fullHeight
  return {height}
})
</script>

<template>
  <div :class="[
      overlay
        ? 'absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[1px]'
        : inline
          ? 'inline-flex items-center justify-center'
          : 'flex items-center justify-center',
    ]"
    :style="containerStyle"
  >
    <div :class="[
      'inline-flex items-center justify-center rounded-md px-3 py-2 text-xs text-[#5861FE] shadow-sm',
      overlay ? 'bg-white/90' : 'bg-white',
      cardClass,
    ]">
      <el-icon class="is-loading mr-1" :size="props.size" color="#5861FE">
        <Loading/>
      </el-icon>
      <span>{{ text }}</span>
    </div>
  </div>
</template>

