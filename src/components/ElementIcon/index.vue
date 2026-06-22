<script setup>
import {
  ChatDotRound,
  Compass,
  DataAnalysis,
  DataBoard,
  DataLine,
  Document,
  Message,
  Odometer,
  Operation,
  User,
} from '@element-plus/icons-vue'

const props = defineProps({
  name: {
    type: [String, Object, Function],
    default: null,
  },
})

const iconMap = {
  ChatDotRound,
  Compass,
  DataAnalysis,
  DataBoard,
  DataLine,
  Document,
  Message,
  Odometer,
  Operation,
  User
}

const resolvedIcon = computed(() => {
  if (!props.name) return null
  if (typeof props.name === 'string') {
    return iconMap[props.name] ?? null
  }
  return props.name
})
</script>

<template>
  <component :is="resolvedIcon" v-if="resolvedIcon"/>
</template>

