<script setup>
import SessionChatDrawerLayout from "@/components/SessionChat/SessionChatDrawerLayout.vue";
import ChatHeader from "@/views/marketing/customerList/components/chat/ChatHeader.vue";
import ClientChat from "@/views/marketing/customerList/components/chat/ClientChat.vue";
import CustomerInfo from "@/views/marketing/customerList/components/CustomerInfo.vue";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";

const customerStore = useCustomerStore();

if (customerStore.fansType !== 1) {
  customerStore.setFansType(1)
}

const emit = defineEmits(['cancel']);
const handleCancel = () => {
  emit("cancel");
};
</script>

<template>
  <SessionChatDrawerLayout @cancel="handleCancel">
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
