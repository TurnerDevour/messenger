<script setup lang="js">
import PrivateMessage from "./components/chat/PrivateMessage.vue";
import SessionComment from "./components/SessionComment.vue";

const privateMessageRef = ref()
const sessionCommentRef = ref()
const tabActive = ref('privateMessage')
const handleMassClick = (tab) => {
  tabActive.value = tab.paneName
  if (tab.paneName === 'privateMessage') {
    privateMessageRef.value.getUnAssociatedSessionDataList()
  } else if (tab.paneName === 'sessionComment') {

  }
};
</script>

<template>
  <div class="px-4">
    <el-tabs v-model="tabActive" class="demo-tabs" @tab-click="handleMassClick">
      <el-tab-pane label="私信" name="privateMessage" style="height: 100%">
        <PrivateMessage ref="privateMessageRef"/>
      </el-tab-pane>
      <el-tab-pane label="评论" name="sessionComment" style="height: 100%" disabled>
        <SessionComment ref="sessionCommentRef"/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>
