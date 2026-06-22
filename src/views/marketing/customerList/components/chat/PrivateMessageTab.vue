<script setup lang="js">
import SessionCustomerListTab from "@/components/SessionChat/SessionCustomerListTab.vue";
import SetTagDialog from "@/views/marketing/customerList/dialog/SetTagDialog.vue";
import RecordTab from "@/views/marketing/customerList/drawer/RecordTab.vue";

const props = defineProps({
  langList: {
    type: Object,
    default: () => ({
      sourceLanguages: {},
      targetLanguages: {},
    }),
  },
})
</script>

<template>
  <SessionCustomerListTab
      ref="tabRef"
      :lang-list="langList"
      :fans-type="1"
      :lock-owner-to-current-user="true"
      :show-owner-filter="false"
      :show-owner-column="false"
      :show-assign-action="false"
      batch-actions-mode="buttons"
      channel-status-mode="messengerStatus"
      :set-tag-dialog-component="SetTagDialog"
      :record-tab-component="RecordTab"
  />
</template>
