<script setup>
import Sidebar from "./sidebar/Sidebar.vue";
import Navbar from "./navbar/Navbar.vue";
import AppMain from "./appMain/AppMain.vue";
</script>

<template>
  <el-container>
    <Sidebar/>

    <el-container style="background: #f0f2f5">
      <el-header height="70px">
        <Navbar/>
      </el-header>
      <el-main>
        <AppMain/>
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped lang="scss">
:deep(.el-header) {
  padding: 0;
  background-color: #ffffff;
}

:deep(.el-main) {
  padding: 10px;
  overflow: hidden;
  min-height: 0;
}

:deep(.el-container) {
  height: 100vh;
  overflow: hidden;
}
</style>
