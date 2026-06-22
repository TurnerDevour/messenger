<script setup>
import ChatLibraryTab from "@/views/scriptAndMaterials/chatLibrary/components/ChatLibraryTab.vue";

const activeName = ref('public')
const handleClick = (tab) => {
  activeName.value = tab.paneName
}
</script>

<template>
  <div class="px-5 h-full">
    <el-tabs v-model="activeName" @tab-click="handleClick">
      <el-tab-pane label="公共话术" name="public" style="height: 100%">
        <ChatLibraryTab v-if="activeName === 'public'" segmented-value="public"/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped lang="scss">
:deep(.el-tabs) {
  height: 100%;
}
</style>
