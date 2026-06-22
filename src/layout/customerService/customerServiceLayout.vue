<script setup>
import Navbar from "./navbar/Navbar.vue";
import Sidebar from "./sidebar/Sidebar.vue";
import AppMain from "./appMain/AppMain.vue";
import {useRouter} from "vue-router";

const router = useRouter()

const pathList = ['/home']
const isShowAside = ref(false)
watchEffect(() => {
  isShowAside.value = !pathList.includes(router.currentRoute.value.path)
})
</script>

<template>
  <el-container class="customer-service-layout">
    <el-header>
      <Navbar/>
    </el-header>
    <el-container class="flex-1 min-h-0 overflow-hidden">
      <el-aside width="220px" v-if="isShowAside">
        <Sidebar/>
      </el-aside>
      <el-main style="padding: 0;">
        <AppMain/>
      </el-main>
    </el-container>
  </el-container>
</template>

<style lang="scss" scoped>
.customer-service-layout {
  height: 100vh;
  overflow: hidden;
}

:deep(.el-header) {
  padding: 0;
  height: 60px;
}

:deep(.el-main) {
  padding-top: 0 !important;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

:deep(.el-aside) {
  height: 100%;
  overflow: hidden;
}
</style>
