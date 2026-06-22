<template>
  <div
      class="message-text-renderer text-sm whitespace-pre-wrap break-all [overflow-wrap:break-word] [tab-size:4] [font-family:'PingFang_SC','Microsoft_YaHei','Helvetica_Neue','Arial',sans-serif]"
      :class="{'message-text-renderer--single-line': singleLine}"
  >
    <template v-for="(node, nodeIndex) in nodes" :key="`${node.type}-${nodeIndex}`">
      <a
          v-if="node.type === 'link'"
          :href="node.href"
          target="_blank"
          rel="noopener noreferrer"
          :class="linkClass"
      >
        <template v-for="(segment, segmentIndex) in node.children" :key="`${nodeIndex}-${segmentIndex}`">
          <span :class="segment.highlighted ? highlightClass : ''">{{ segment.text }}</span>
        </template>
      </a>
      <span v-else :class="node.highlighted ? highlightClass : ''">{{ node.text }}</span>
    </template>
  </div>
</template>

<script setup>
defineProps({
  nodes: {
    type: Array,
    default: () => [],
  },
  linkClass: {
    type: String,
    default: 'text-primary underline',
  },
  highlightClass: {
    type: String,
    default: 'text-red-500',
  },
  singleLine: {
    type: Boolean,
    default: false,
  },
})
</script>

<style scoped>
.message-text-renderer--single-line {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  word-break: normal;
  overflow-wrap: normal;
}
</style>


