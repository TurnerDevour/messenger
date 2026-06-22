<script setup lang="js">
import FBPageTab from "@/views/myAccount/messengerAccount/components/FBPageTab.vue";
import FBAccountTab from "@/views/myAccount/messengerAccount/components/FBAccountTab.vue";

const tabActive = ref('pages');
const handleTabClick = (tab) => {
  if (tabActive.value === tab.paneName) {
    return
  }

  tabActive.value = tab.paneName
};
</script>

<template>
  <div class="px-4">
    <el-tabs v-model="tabActive" class="demo-tabs" @tab-click="handleTabClick">
      <el-tab-pane label="FB公共主页" name="pages" lazy>
        <FBPageTab/>
      </el-tab-pane>
      <el-tab-pane label="FB账号" name="account" lazy>
        <FBAccountTab/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>