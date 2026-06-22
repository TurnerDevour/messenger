<script setup>
import SessionChatDrawerLayout from "@/components/SessionChat/SessionChatDrawerLayout.vue";
import ChatHeader from "../chat/ChatHeader.vue";
import ClientChat from "../chat/ClientChat.vue";
import CustomerInfo from "../CustomerInfo.vue";
import {assignSession} from "@/api/fans.js";
import {useClaimConversationStore} from "@/store/modules/useClaimConversationStore.js";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {ElMessage} from "element-plus";
import emitter from "@/hooks/useEventBus.js";
import {UPDATE_RECEIVE_SESSION_LIST} from "@/utils/EventConfig.js";

const claimConversationStore = useClaimConversationStore();
const tenantAccountStore = useTenantAccountStore()

const emit = defineEmits(['cancel']);
const handleCancel = () => {
  emit("cancel");
};

const handleConfirm = async () => {
  try {
    const res = await assignSession({
      allocationType: 5,
      fansIds: [claimConversationStore.claimConversationData?.id],
      fansOwner: tenantAccountStore.userInfo?.id,
    })
    if (res.status === 0) {
      ElMessage.success(`已成功领取${res.data}个会话`);
      emitter.emit(UPDATE_RECEIVE_SESSION_LIST)
      handleCancel()
    }
  } catch (e) {
    console.log(e)
  }
}
</script>

<template>
  <SessionChatDrawerLayout
      show-confirm-button
      confirm-button-text="确认领取"
      footer-class="w-full h-14 border-t border-gray-200 flex items-center justify-start px-2"
      cancel-button-class=""
      @cancel="handleCancel"
      @confirm="handleConfirm"
  >
    <template #header>
      <ChatHeader/>
    </template>

    <template #chat>
      <ClientChat/>
    </template>

    <template #aside>
      <CustomerInfo/>
    </template>
  </SessionChatDrawerLayout>
</template>

<style scoped lang="scss">

</style>