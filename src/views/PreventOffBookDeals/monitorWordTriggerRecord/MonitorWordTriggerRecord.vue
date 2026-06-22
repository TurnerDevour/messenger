<script setup>
import PendingTab from "@/views/PreventOffBookDeals/monitorWordTriggerRecord/components/PendingTab.vue";
import ProcessedTab from "@/views/PreventOffBookDeals/monitorWordTriggerRecord/components/ProcessedTab.vue";
import {useMonitorWordStore} from "@/store/modules/useMonitorWordStore.js";

const monitorWordStore = useMonitorWordStore()

const tabActive = ref('pending')
const pendingTabRef = ref()
const processedTabRef = ref()
const handleTabClick = (tab) => {
  tabActive.value = tab.paneName
  if (tab.paneName === 'pending') {
    pendingTabRef.value.getPendingList()
  } else if (tab.paneName === 'processed') {
    processedTabRef.value.getProcessedList()
  }
}
</script>

<template>
  <div class="p-4">
    <el-tabs v-model="tabActive" @tab-click="handleTabClick">
      <el-tab-pane :label="`待处理（${monitorWordStore.pendingTotal}）`" name="pending" style="height: 100%">
        <PendingTab ref="pendingTabRef"/>
      </el-tab-pane>
      <el-tab-pane :label="`已处理（${monitorWordStore.processedTotal}）`" name="processed" style="height: 100%">
        <ProcessedTab ref="processedTabRef"/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped lang="scss">
</style>