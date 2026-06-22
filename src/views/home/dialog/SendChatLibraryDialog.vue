<script setup>
import emitter from "@/hooks/useEventBus.js";
import {staticFileUrl} from "@/utils/config.js";
import {SEND_NEW_MSG, SEND_SUCCESS} from "@/utils/EventConfig.js";
import {useSessionStore} from "@/store/modules/useSessionStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {useCustomerDisplayName} from "@/views/home/hooks/useCustomerDisplayName.js";
import {createMessageContent} from "@/utils/createMessage.js";
import {buildMessageRenderNodes} from "@/views/home/hooks/useMessageUtils.js";
import MessageTextRenderer from "@/views/home/components/ChatComponents/MessageTextRenderer.vue";

const tenantAccountStore = useTenantAccountStore()
const sessionStore = useSessionStore()
const displayCustomerName = useCustomerDisplayName(computed(() => sessionStore.detailInfo), '客户')

const props = defineProps({
  sendSpeechVisible: {
    type: Boolean,
    default: false
  },
  speech: {
    type: Object,
    default: null
  }
})
const emit = defineEmits(['update:sendSpeechVisible'])

const speechContentNodes = computed(() => buildMessageRenderNodes(props.speech?.content || ''))

const handleClose = () => {
  emit('update:sendSpeechVisible', false)
}

const handleConfirm = async () => {
  const messageContent = createMessageContent({
    tenantAccountStore,
    sessionStore,
    content: `${props.speech.content}`,
    msgType: "text",
    otherContent: null
  })
  emitter.emit(SEND_NEW_MSG, messageContent)

  sessionStore.isSend = true
  handleClose()
  try {
    const res = await sessionStore.sendMsg(props.speech.content)
    if (res.status === 0) {
      emitter.emit(SEND_SUCCESS);
    }
  } catch (e) {
    console.log(e)
  }
}
</script>

<template>
  <CustomDialog
      :model-value="sendSpeechVisible"
      :show-footer="true"
      :disabled="!sessionStore.detailInfo?.id || sessionStore.detailInfo?.oauthStatus !== 1"
      :show-header="false"
      width="30%"
      show-close-btn-color
      @close="handleClose"
      @confirm="handleConfirm"
  >
    <div class="p-5">
      <div class="text-sm font-bold">发送给：</div>
      <div class="flex items-center my-4">
        <el-image :src="staticFileUrl+sessionStore.detailInfo?.avatar" alt="" class="w-10 h-10 rounded-full">
          <template #error>
            <div class="image-slot">
              <img alt="" class="w-10 h-10 rounded-full" src="@/assets/images/avatar.png"/>
            </div>
          </template>
        </el-image>
        <div class="ml-2">{{ displayCustomerName }}</div>
      </div>
      <div class="border-b"></div>
      <MessageTextRenderer :nodes="speechContentNodes" class="mt-4"/>
      <div class="border-b  mt-4"></div>
    </div>
  </CustomDialog>
</template>
