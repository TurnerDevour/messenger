<script setup>
import {staticFileUrl} from "@/utils/config.js";

const props = defineProps({
  templateType: Number,
  messageGraphicTitle: String,
  messageImagePath: String,
  messageHeader: String,
  messageContent: {
    type: String,
    default: ''
  },
  messageTip: {
    type: String,
    default: ''
  },
  messageButtonList: {
    type: Array,
    default: () => []
  },
  bottomTip: {
    type: String,
  }
})

const handleClick = (item) => {
  if (item.url) {
    window.open(item.url, '_blank')
  }
}
</script>

<template>
  <div class="relative w-[300px] h-[600px] bg-[#FFFFFF] border-[10px] border-black rounded-[40px] shadow-[0_0_0_2px_#333] overflow-hidden flex flex-col pointer-events-none select-none box-border transform scale-95 origin-top">
    <!-- 手机听筒/摄像头区域 -->
    <div class="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-6 bg-black rounded-b-xl z-20 flex justify-center items-center">
      <!-- 听筒孔 -->
      <div class="w-14 h-1 bg-gray-700 rounded-full"></div>
    </div>

    <!-- 顶部状态栏模拟 -->
    <div class="h-9 w-full flex-shrink-0"></div>

    <!-- 顶部导航栏 -->
    <div class="h-10 flex items-center justify-between px-3 flex-shrink-0 z-10 relative">
      <!-- 标题 -->
      <div class="font-medium text-black text-base absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2">
        群发预览
      </div>
    </div>

    <!-- 聊天内容区域 -->
    <div class="flex-1 p-3 overflow-y-auto noscrollbar pointer-events-auto">
      <div class="flex mb-4 items-start translate-y-2">
        <!-- 头像 -->
        <div class="w-9 h-9 rounded-full bg-gray-300 flex-shrink-0 mr-2 overflow-hidden border border-gray-200">
          <img src="@/assets/images/avatar.png" alt="" class="w-full h-full object-cover">
        </div>
        <!-- 消息气泡 #f0f2f5 -->
        <div class="bg-[#FFFFFF] border p-2.5 rounded-lg min-w-[75%] max-w-[75%] text-sm text-gray-800 break-all leading-relaxed tracking-wide">
          <div class="mb-1" v-if="templateType === 2">
            <img class="w-full h-24" v-if="messageImagePath" :src="staticFileUrl + messageImagePath" alt=""/>
            <img class="w-full h-24" v-else src="@/assets/images/default.png" alt=""/>
          </div>
          <div class="mb-2 font-bold" v-if="messageGraphicTitle">{{ messageGraphicTitle }}</div>
          <div v-if="messageHeader" class="whitespace-pre-wrap text-xs text-justify mb-2">{{ messageHeader }}</div>
          <div v-if="messageContent" class="whitespace-pre-wrap text-xs">{{ messageContent }}</div>
          <div v-else class="text-xs">等待输入...</div>

          <!--结尾-->
          <div class="text-xs text-primary mt-2 break-all">{{ messageTip || '感谢您在本店购物。商品发货后，我们会发送确认邮件。' }}</div>

          <!--按钮-->
          <template v-if="messageButtonList.length > 0">
            <div class="flex flex-col gap-2 mt-3 w-full px-0.5">
              <div v-for="(item, index) in messageButtonList"
                   :key="index"
                   class="w-full py-2 text-center text-xs font-bold text-[#424242] bg-white border border-gray-100 rounded-md shadow-sm hover:shadow-md hover:bg-gray-50 active:scale-[0.98] transform transition-all duration-200 cursor-pointer select-none"
                   @click="handleClick(item)"
              >
                {{ item.text }}
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <div class="px-2 text-[10px] text-gray-400 text-center pb-1 pt-3">
      <span v-if="bottomTip">{{ bottomTip }}</span>
      <span v-else>提示：紫色字样必须加上 (不影响主体内容)，主要是为通过meta检测。</span>
    </div>

    <!-- 底部 Home Indicator 区域 -->
    <div class="h-6 w-full flex justify-center items-center flex-shrink-0 pb-1">
      <div class="w-32 h-1 bg-gray-300 rounded-full"></div>
    </div>

  </div>
</template>

<style scoped lang="scss">
.noscrollbar::-webkit-scrollbar {
  display: none;
}
</style>
