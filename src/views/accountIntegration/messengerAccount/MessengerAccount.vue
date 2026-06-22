<script setup lang="js">
import FBPageTab from "@/views/accountIntegration/messengerAccount/components/FBPageTab.vue";
import FBAccountTab from "@/views/accountIntegration/messengerAccount/components/FBAccountTab.vue";

const tabActive = ref('pages');
const handleTabClick = (tab) => {
  if (tabActive.value === tab.paneName) {
    return
  }

  tabActive.value = tab.paneName
}
</script>

<template>
  <div class="px-4">
    <el-tabs v-model="tabActive" class="demo-tabs" @tab-click="handleTabClick">
      <el-tab-pane label="FB公共主页" name="pages" style="height: 100%" lazy>
        <FBPageTab/>
      </el-tab-pane>
      <el-tab-pane label="FB账号" name="account" style="height: 100%" lazy>
        <FBAccountTab/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>
