<script lang="js" setup>
import SessionClientComment from "@/components/SessionChat/SessionClientComment.vue";
import {useCustomerStore} from "@/store/modules/useCustomerStore.js";

const customerStore = useCustomerStore();
const isActive = computed(() => !!customerStore.drawer && customerStore.tabActive === 'comment')
const reloadKey = computed(() => [
  customerStore.drawer ? '1' : '0',
  customerStore.tabActive ?? '',
  customerStore.customerData?.channelId ?? '',
  customerStore.customerData?.channelUserId ?? '',
  3,
].join('__'))
</script>

<template>
  <SessionClientComment
      :session-data="customerStore.customerData"
      :fans-type="3"
      :active="isActive"
      :reload-key="reloadKey"
      :auto-translate-enabled="customerStore.autoTranslateEnabled"
      :create-session-snapshot="() => customerStore.createSessionSnapshot()"
      :is-session-snapshot-current="(snapshot) => customerStore.isSessionSnapshotCurrent(snapshot)"
  />
</template>

