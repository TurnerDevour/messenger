<template>
  <div class="flex flex-col">
    <div class="flex">
      <div v-if="!isRefer" class="p-2 border rounded max-w-96 break-words" :class="bubbleClass">
        <MessageTextRenderer :nodes="contentNodes"/>
      </div>

      <div v-else class="p-2 border rounded max-w-96 break-words text-neutral-800">
        <MessageTextRenderer :nodes="contentNodes"/>
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue';
import {buildMessageRenderNodes} from "@/views/home/hooks/useMessageUtils.js";
import MessageTextRenderer from "@/views/home/components/ChatComponents/MessageTextRenderer.vue";

const props = defineProps({
  item: {type: Object, required: true},
  isRefer: {type: Boolean, default: false},
  bubbleClass: {type: String, default: ''},
  isMe: {type: Boolean, default: false}
})

const contentNodes = computed(() => {
  if (props.isMe && props.item.lastTranslation) {
    return buildMessageRenderNodes(props.item.lastTranslation);
  }
  return buildMessageRenderNodes(props.item.content, props.item);
});
</script>

