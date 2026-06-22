<script setup>

</script>

<template>
  <el-card :body-style="{height:'100%',padding: 0}" class="card-container" style="height: 100%;">
    <router-view v-slot="{ Component, route }">
      <div class="route-page-container">
        <keep-alive>
          <component
              :is="Component"
              v-if="route.meta?.keepAlive"
              :key="route.name || route.path"
          />
        </keep-alive>
        <transition name="fade-transform" mode="out-in">
          <component
              :is="Component"
              v-if="!route.meta?.keepAlive"
              :key="route.path"
          />
        </transition>
      </div>
    </router-view>
  </el-card>
</template>

<style lang="scss" scoped>
.card-container {
  height: 100%;
  overflow: hidden;
}

:deep(.el-card)::-webkit-scrollbar {
  display: none;
}

:deep(.el-card) {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

:deep(.el-card__body) {
  height: 100%;
  overflow: hidden;
}

.route-page-container {
  height: 100%;
  overflow: hidden;
}

.fade-transform-leave-active,
.fade-transform-enter-active {
  transition: all .2s;
}

.fade-transform-enter-from {
  opacity: 0;
  transform: translateX(-30px);
}

.fade-transform-leave-to {
  opacity: 0;
  transform: translateX(30px);
}
</style>
