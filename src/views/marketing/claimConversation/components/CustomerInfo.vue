<script setup>
import {useClaimConversationStore} from "@/store/modules/useClaimConversationStore.js";
import CustomerInfoPanel from "@/components/CustomerInfoPanel/index.vue";

const claimConversationStore = useClaimConversationStore();

const cronyInfo = computed(() => claimConversationStore.cronyInfo)
const tagList = computed(() => claimConversationStore.claimConversationData?.tags)

const defaultSessionInfo = Object.freeze({
  settop: 0,
  setcollect: 0,
  setquiet: 0,
  setinvalid: 0
})
const sessionInfo = computed(() => cronyInfo.value?.sessionInfo ?? claimConversationStore.claimConversationData ?? defaultSessionInfo)
</script>

<template>
  <CustomerInfoPanel
      :crony-info="cronyInfo"
      :tag-list="tagList"
      :session-info="sessionInfo"
  />
</template>