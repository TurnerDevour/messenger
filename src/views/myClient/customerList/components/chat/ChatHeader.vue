<script setup>
import SessionChatHeader from "@/components/SessionChat/SessionChatHeader.vue";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";

const customerStore = useCustomerStore();
const displayName = computed(() => customerStore.customerData?.remarkName || customerStore.customerData?.nickName || '')
const isActive = computed(() => !!customerStore.drawer && customerStore.tabActive === 'chat')
const reloadKey = computed(() => [
  customerStore.drawer ? '1' : '0',
  customerStore.tabActive ?? '',
  customerStore.customerData?.channelId ?? '',
  customerStore.customerData?.channelUserId ?? '',
  customerStore.fansType ?? 1,
].join('__'))

</script>

<template>
  <SessionChatHeader
      :display-name="displayName"
      :active="isActive"
      :reload-key="reloadKey"
      :channel-id="customerStore.customerData?.channelId"
      :channel-user-id="customerStore.customerData?.channelUserId"
      :fans-type="customerStore.fansType"
      :auto-translate-enabled="customerStore.autoTranslateEnabled"
      :set-auto-translate-enabled="(enabled) => customerStore.setAutoTranslateEnabled(enabled)"
      :reset-auto-translate="() => customerStore.resetAutoTranslate()"
      :set-crony-info="(data) => customerStore.setCronyInfo(data)"
      translate-bar-class="flex items-center h-8 px-2 bg-gray-100 rounded-3xl gap-2"
      switch-class="mx-2"
      toggle-icon-class="ml-2 cursor-pointer"
  />
</template>
