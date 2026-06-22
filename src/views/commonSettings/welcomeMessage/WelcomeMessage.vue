<script setup>
import FBMessageTab from "@/views/commonSettings/welcomeMessage/components/FBMessageTab.vue";

const tabActive = ref('fbMessage')

const handleTabClick = (tab) => {
  if (tabActive.value === tab.paneName) {
    return
  }

  tabActive.value = tab.paneName
}
</script>

<template>
  <div class="p-4">
    <el-tabs v-model="tabActive" @tab-click="handleTabClick">
      <el-tab-pane label="Facebook私信" name="fbMessage" style="height: 100%" lazy>
        <FBMessageTab />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>