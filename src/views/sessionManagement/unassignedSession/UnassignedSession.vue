<script setup lang="js">
import PrivateMessage from "@/views/sessionManagement/unassignedSession/components/PrivateMessage.vue";
import SessionComment from "@/views/sessionManagement/unassignedSession/components/SessionComment.vue";

const tabActive = ref('privateMessage')
</script>

<template>
  <div class="px-4">
    <el-tabs v-model="tabActive" class="demo-tabs">
      <el-tab-pane label="私信" name="privateMessage" style="height: 100%" lazy>
        <PrivateMessage />
      </el-tab-pane>
      <el-tab-pane label="评论" name="sessionComment" style="height: 100%" lazy>
        <SessionComment />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>