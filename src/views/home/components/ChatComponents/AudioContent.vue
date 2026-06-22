<template>
  <div class="flex items-center space-x-2 border rounded max-w-[300px] border-[#c5c8cd]">
    <!-- 播放/暂停按钮 -->
    <button @click="toggleAudio(item)" class="w-6 h-6 mt-0.5 flex-shrink-0">
      <svg-icon :icon-class="playingId === item.id ? 'pause' : 'play'" size="20"/>
    </button>
    <!-- 语音条波形 -->
    <div class="flex items-center h-8 overflow-hidden">
      <span
          v-for="(h, idx) in item.otherContent?.[0]?.bars || item.otherContent?.otherContent?.[0]?.bars"
          :key="idx"
          class="mx-0.5 inline-block origin-center rounded-full [will-change:transform,opacity]"
          :style="getVoiceBarRenderStyle(h, idx)"
      >
      </span>
    </div>
    <!-- 总时长 -->
    <div class="text-xs text-gray-500 w-12 text-center">
      {{ formatTime(remainingMap[item.id] || item.otherContent[0]?.duration || item.otherContent?.otherContent?.[0]?.duration) }}
    </div>
  </div>
</template>

<script setup>
import {watch} from 'vue';
import {formatTime, getVoiceBarStyle} from "@/views/home/hooks/useMessageUtils.js";

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  playingId: String,
  remainingMap: Object,
  toggleAudio: Function,
  createOrGetAudio: Function
})

watch(() => props.item, () => {
  if (props.createOrGetAudio) {
    props.createOrGetAudio(props.item);
  }
}, {immediate: true})

const getVoiceBarRenderStyle = (height, index) => {
  const baseStyle = getVoiceBarStyle(height, index)

  if (props.playingId !== props.item.id) {
    return baseStyle
  }

  return {
    ...baseStyle,
    animationName: 'voiceWave',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
  }
}
</script>

<style scoped>
@keyframes voiceWave {
  0% {
    transform: scaleY(0.7);
    opacity: 0.75;
  }
  25% {
    transform: scaleY(1.35);
    opacity: 1;
  }
  50% {
    transform: scaleY(0.85);
    opacity: 0.85;
  }
  75% {
    transform: scaleY(1.2);
    opacity: 1;
  }
  100% {
    transform: scaleY(0.7);
    opacity: 0.75;
  }
}
</style>
