<template>
  <div class="flex flex-col items-end" v-if="isMe">
    <div class="flex justify-end">
      <div class="border p-2 text-neutral-800 rounded max-w-96 break-words">
        <MessageTextRenderer :nodes="contentNodes"/>
      </div>
    </div>

    <div class="flex mt-1 max-w-96 bg-[#efefef] p-2 rounded text-xs text-gray-500 w-fit break-all">
      <div class="mb-1 flex-shrink-0">{{ item.otherContent?.nickName }}：</div>
      <component :is="getReferComponent(item.otherContent)"
                 :item="getReferItem(item)"
                 :isMe="false"
                 :isRefer="true"
                 v-bind="$attrs"
      />
      <div v-if="item.otherContent?.msgType === 'text'">
        <span>{{ item.otherContent?.content }}</span>
      </div>
      <div v-else-if="item.otherContent?.msgType === 'template'">
        <span>[模板消息]</span>
      </div>
    </div>
  </div>

  <div class="flex flex-col items-start" v-else>
    <div class="p-2 border rounded max-w-96 break-words">
      <MessageTextRenderer :nodes="contentNodes"/>
    </div>

    <div class="flex mt-1 max-w-96 bg-[#efefef] p-2 rounded text-xs text-gray-500 w-fit break-all">
      <div class="mb-1 flex-shrink-0">{{ item.otherContent?.nickName }}：</div>
      <component :is="getReferComponent(item.otherContent)"
                 :item="getReferItem(item)"
                 :isMe="false"
                 :isRefer="true"
                 v-bind="$attrs"
      />
      <div v-if="item.otherContent?.msgType === 'text'">
        <span>{{ item.otherContent?.content }}</span>
      </div>
      <div v-else-if="item.otherContent?.msgType === 'template'">
        <span>[模板消息]</span>
      </div>
      <div v-else-if="item.otherContent?.msgType === 'refermsg'">
        <span>{{ item.otherContent?.content }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue';
import {buildMessageRenderNodes} from "@/views/home/hooks/useMessageUtils.js";
import MessageTextRenderer from "@/views/home/components/ChatComponents/MessageTextRenderer.vue";

import AudioContent from './AudioContent.vue';
import ImageContent from './ImageContent.vue';
import VideoContent from './VideoContent.vue';
import FileContent from './FileContent.vue';
import ReferContent from "@/views/home/components/ChatComponents/ReferContent.vue";

const props = defineProps({
  item: {type: Object, required: true},
  isMe: {type: Boolean, default: false}
});

const contentNodes = computed(() => {
  if (props.isMe && props.item.lastTranslation) {
    return buildMessageRenderNodes(props.item.lastTranslation);
  }
  return buildMessageRenderNodes(props.item.content, props.item);
});

const getReferComponent = (referContentResult) => {
  if (!referContentResult) return null;
  const type = referContentResult.msgType;
  if (type === 'attachment') {
    const attachType = referContentResult.otherContent?.[0]?.type;
    if (attachType === 'image') return ImageContent;
    if (attachType === 'audio') return AudioContent;
    if (attachType === 'video') return VideoContent;
    if (attachType === 'file') return FileContent;
  }else if (type === 'refermsg') {
    return ReferContent;
  }
  return null;
}

const getReferItem = (originalItem) => {
  return {
    ...originalItem.otherContent,
    id: originalItem.id,
    loading: false,
    sendError: false,
    otherContent: originalItem.otherContent?.otherContent
  };
}
</script>
