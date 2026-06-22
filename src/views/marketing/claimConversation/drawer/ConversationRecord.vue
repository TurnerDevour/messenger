<script setup>
import ChatAreaDrawer from "../components/chat/ChatAreaDrawer.vue";
import {useClaimConversationStore} from "@/store/modules/useClaimConversationStore.js";

const claimConversationStore = useClaimConversationStore();

const props = defineProps({
  rowData: Object,
  drawer: Boolean,
});

const emit = defineEmits(['update:drawer']);

watch(() => props.drawer, (newVal) => {
  claimConversationStore.setDrawerData(newVal);
});

const handleClose = () => {
  emit('update:drawer', false);
};
</script>

<template>
  <CustomDrawer
      :model-value="drawer"
      :with-header="false"
      :show-footer="false"
      size="70%"
      @close="handleClose"
      :destroy-on-close="true"
  >
    <div class="w-full h-full">
      <ChatAreaDrawer @cancel="handleClose"/>
    </div>
  </CustomDrawer>
</template>