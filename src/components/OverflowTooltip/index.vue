<template>
  <el-tooltip :disabled="!isOverflow" :placement="placement">
    <template #content>
      <div :class="['max-w-64']">{{ text }}</div>
    </template>
    <span ref="elRef" :style="style" :class="['overflow-text', customClass]">{{ text }}</span>
  </el-tooltip>
</template>

<script setup>
import {ref, onMounted, onBeforeUnmount, nextTick, computed, watch} from 'vue'

const props = defineProps({
  text: {type: [String, Number], default: ''},
  maxWidth: {type: [Number, String], default: 130},
  placement: {type: String, default: 'top'},
  customClass: {type: [String, Array, Object], default: ''},
  useCellWidth: {type: Boolean, default: true}, // 是否根据表格单元格宽度计算
  offset: {type: Number, default: 48}, // 从单元格宽度中减去的像素，用于图标 / 内边距
  showEllipsis: {type: Boolean, default: true} // 超出宽度是否显示省略号
})


const elRef = ref(null)
const isOverflow = ref(false)
const measuredWidth = ref(null)
let ro = null
let cellRo = null

const getCell = () => {
  const el = elRef.value
  if (!el) return null
  return el.closest('td, th, .el-table__cell') || el.parentElement
}

const computeMeasuredWidth = () => {
  if (!props.useCellWidth) {
    measuredWidth.value = null
    return
  }
  const cell = getCell()
  if (!cell) {
    measuredWidth.value = null
    return
  }
  const style = getComputedStyle(cell)
  const paddingLeft = parseFloat(style.paddingLeft || 0)
  const paddingRight = parseFloat(style.paddingRight || 0)
  const width = Math.max(0, cell.clientWidth - paddingLeft - paddingRight - props.offset)
  measuredWidth.value = Math.floor(width)
}

const checkOverflow = () => {
  const el = elRef.value
  if (!el) return
  computeMeasuredWidth()
  isOverflow.value = el.scrollWidth > el.clientWidth + 1
}

onMounted(() => {
  nextTick(() => {
    checkOverflow()
    const cell = getCell()
    if (window.ResizeObserver) {
      ro = new ResizeObserver(checkOverflow)
      if (elRef.value) ro.observe(elRef.value)
      if (cell) {
        cellRo = new ResizeObserver(checkOverflow)
        cellRo.observe(cell)
      }
    }
    window.addEventListener('resize', checkOverflow)
  })
})

onBeforeUnmount(() => {
  if (ro && elRef.value) ro.unobserve(elRef.value)
  if (cellRo) {
    const cell = getCell()
    if (cell) cellRo.unobserve(cell)
  }
  window.removeEventListener('resize', checkOverflow)
})

watch(() => props.text, () => nextTick(checkOverflow))
watch(() => props.useCellWidth, () => nextTick(checkOverflow))
watch(() => props.maxWidth, () => nextTick(checkOverflow))

const style = computed(() => {
  const maxW = props.useCellWidth && measuredWidth.value != null
      ? `${measuredWidth.value}px`
      : (typeof props.maxWidth === 'number' ? `${props.maxWidth}px` : props.maxWidth)
  return {
    display: 'inline-block',
    maxWidth: maxW,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: props.showEllipsis ? 'ellipsis' : 'clip'
  }
})
</script>

<style scoped>
.overflow-text {
  vertical-align: middle;
}
</style>
