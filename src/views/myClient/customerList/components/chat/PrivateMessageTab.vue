<script setup lang="js">
import SessionCustomerListTab from "@/components/SessionChat/SessionCustomerListTab.vue";
import SetTagDialog from "@/views/myClient/customerList/dialog/SetTagDialog.vue";
import AssignSessionDialog from "@/views/myClient/customerList/dialog/AssignSessionDialog.vue";
import RecordTab from "@/views/myClient/customerList/drawer/RecordTab.vue";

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
      :show-owner-filter="true"
      :show-owner-column="true"
      :show-assign-action="true"
      batch-actions-mode="dropdown"
      channel-status-mode="messengerStatus"
      :set-tag-dialog-component="SetTagDialog"
      :assign-dialog-component="AssignSessionDialog"
      :record-tab-component="RecordTab"
  />
</template>

