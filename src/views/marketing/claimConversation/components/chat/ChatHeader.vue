<script setup>
import SessionChatHeader from "@/components/SessionChat/SessionChatHeader.vue";
import {useClaimConversationStore} from "@/store/modules/useClaimConversationStore.js";

const claimConversationStore = useClaimConversationStore();

const displayName = computed(() => claimConversationStore.claimConversationData?.remarkName || claimConversationStore.claimConversationData?.nickName || '')
const reloadKey = computed(() => [
  claimConversationStore.drawer ? '1' : '0',
  claimConversationStore.claimConversationData?.channelId ?? '',
  claimConversationStore.claimConversationData?.channelUserId ?? '',
  claimConversationStore.fansType ?? 1,
].join('__'))
</script>

<template>
  <SessionChatHeader
      :display-name="displayName"
      :active="!!claimConversationStore.drawer"
      :reload-key="reloadKey"
      :channel-id="claimConversationStore.claimConversationData?.channelId"
      :channel-user-id="claimConversationStore.claimConversationData?.channelUserId"
      :fans-type="claimConversationStore.fansType"
      :auto-translate-enabled="claimConversationStore.autoTranslateEnabled"
      :set-auto-translate-enabled="(enabled) => claimConversationStore.setAutoTranslateEnabled(enabled)"
      :reset-auto-translate="() => claimConversationStore.resetAutoTranslate()"
      :set-crony-info="(data) => claimConversationStore.setCronyInfo(data)"
      target-label-class="text-xs text-primary"
  />
</template>
