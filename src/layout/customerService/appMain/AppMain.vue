<script setup>

</script>

<template>
  <div class="app-main-container">
    <router-view v-slot="{ Component, route }">
      <div class="route-page-container">
        <keep-alive>
          <component
              :is="Component"
              v-if="route.meta?.keepAlive"
              :key="route.name || route.path"
          />
        </keep-alive>
        <component
            :is="Component"
            v-if="!route.meta?.keepAlive"
            :key="route.path"
        />
      </div>
    </router-view>
  </div>
</template>

<style lang="scss" scoped>
.app-main-container {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.route-page-container {
  height: 100%;
  overflow: hidden;
}

</style>
