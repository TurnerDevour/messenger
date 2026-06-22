<script setup>
import {computed} from 'vue';
import {staticFileUrl} from "@/utils/config.js";
import {Picture} from "@element-plus/icons-vue";

const props = defineProps({
  item: {type: Object, required: true},
  isMe: {type: Boolean, default: false}
})

const templateData = computed(() => {
  const otherContent = props.item.otherContent || {};
  const data = Array.isArray(otherContent) ? otherContent[0] : otherContent;
  return {
    // 图片
    imageUrl: data?.mediaUrl || null,
    // 标题
    title: data?.title || null,
    // 正文内容
    content: data?.subtitle || null,
    // 按钮
    buttons: data?.cta || []
  }
})
</script>

<template>
  <div v-if="isMe" class="flex flex-col w-64 bg-white rounded overflow-hidden border shadow-sm">
    <div v-if="templateData.imageUrl" class="w-full h-36 relative bg-gray-100">
      <el-image
          class="w-full h-full"
          :src="staticFileUrl + templateData.imageUrl"
          fit="cover"
      >
        <template #error>
          <div class="flex items-center justify-center w-full h-full bg-gray-200 text-gray-400">
            <el-icon>
              <Picture/>
            </el-icon>
          </div>
        </template>
      </el-image>
    </div>

    <div class="p-3">
      <div v-if="templateData.title" class="font-bold text-base text-gray-900 mb-1 break-all">
        {{ templateData.title }}
      </div>

      <div v-if="templateData.content" class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed break-all">
        {{ templateData.content }}
      </div>
    </div>

    <div v-if="templateData.buttons?.length" class="border-t border-gray-100">
      <div v-for="(btn, idx) in templateData.buttons"
           :key="idx"
           class="py-2.5 text-center text-sm font-medium text-[#5861FE] border-b border-gray-100 last:border-none cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <a class="flex w-full justify-center" :href="btn.url" target="_blank">
          {{ btn.title }}
        </a>
      </div>
    </div>
  </div>
</template>