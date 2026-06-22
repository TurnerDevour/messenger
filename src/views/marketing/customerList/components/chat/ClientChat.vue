<script lang="js" setup>
import SessionClientChat from "@/components/SessionChat/SessionClientChat.vue";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";

const customerStore = useCustomerStore();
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
  <SessionClientChat
      :session-data="customerStore.customerData"
      :fans-type="customerStore.fansType"
      :active="isActive"
      :reload-key="reloadKey"
      :auto-translate-enabled="customerStore.autoTranslateEnabled"
      :create-session-snapshot="() => customerStore.createSessionSnapshot()"
      :is-session-snapshot-current="(snapshot) => customerStore.isSessionSnapshotCurrent(snapshot)"
      :reset-audio-on-preview="true"
      :reset-audio-on-inactive="true"
  />
</template>