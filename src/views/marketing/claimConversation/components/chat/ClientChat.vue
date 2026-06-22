<script lang="js" setup>
import SessionClientChat from "@/components/SessionChat/SessionClientChat.vue";
import {useClaimConversationStore} from "@/store/modules/useClaimConversationStore.js";

const claimConversationStore = useClaimConversationStore();
const reloadKey = computed(() => [
  claimConversationStore.drawer ? '1' : '0',
  claimConversationStore.claimConversationData?.channelId ?? '',
  claimConversationStore.claimConversationData?.channelUserId ?? '',
  claimConversationStore.fansType ?? 1,
].join('__'))
</script>

<template>
  <SessionClientChat
      :session-data="claimConversationStore.claimConversationData"
      :fans-type="claimConversationStore.fansType"
      :active="!!claimConversationStore.drawer"
      :reload-key="reloadKey"
      :auto-translate-enabled="claimConversationStore.autoTranslateEnabled"
      :create-session-snapshot="() => claimConversationStore.createSessionSnapshot()"
      :is-session-snapshot-current="(snapshot) => claimConversationStore.isSessionSnapshotCurrent(snapshot)"
      :page-size="50"
      :use-scrollbar="false"
      :show-loading-state="false"
      empty-description="暂无数据"
      :hide-message-types="['location', 'revoke']"
  />
</template>