<script setup lang="js">
import MaterialTab from "@/views/scriptAndMaterials/materialCentral/components/MaterialTab.vue";

const materialTabRef = ref()
const activeName = ref('public')
const handleClick = (tab) => {
  activeName.value = tab.paneName
}
</script>

<template>
  <div class="p-4 h-full">
    <el-tabs v-model="activeName" @tab-click="handleClick">
      <el-tab-pane label="公共话术" name="public" style="height: 100%">
        <material-tab ref="materialTabRef"/>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped lang="scss">
:deep(.el-tabs) {
  height: 100%;
}
</style>
