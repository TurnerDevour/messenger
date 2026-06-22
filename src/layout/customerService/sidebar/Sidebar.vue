<script setup>
import {useRoute, useRouter} from "vue-router";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import {hasRoutePermission} from "@/utils/routePermission.js";

const tenantAccountStore = useTenantAccountStore()
const router = useRouter();
const route = useRoute();

const levelOneRoutes = computed(() => {
  const matched = route.matched;
  const customerServiceRecord = matched.find(r => r.name === "customerService");
  if (!customerServiceRecord) return [];

  const candidates = customerServiceRecord.children.filter(
      r =>
          r.meta &&
          r.meta.level === 1 &&
          r.meta.showMenu &&
          r.name !== "home"
  );

  const activeCandidates = candidates.filter(c => matched.some(m => m.name === c.name));

  return activeCandidates.map(r => {
    const children = (r.children || []).filter((c) => {
      if (!(c.meta && c.meta.showMenu)) return false;
      return hasRoutePermission(c, tenantAccountStore.userInfo);
    });

    return {...r, children};
  });
});

const handleRouterPath = (path) => {
  router.push(path);
};

const activeMenuPath = computed(() => route.meta?.activeMenu || route.path)
</script>

<template>
  <div class="h-full overflow-hidden">
    <el-card class="sidebar-container" shadow="never">
      <div v-for="routeItem in levelOneRoutes" :key="routeItem.path">
        <template v-if="routeItem.meta.showMenu">
          <!-- 一级标题 -->
          <div class="flex items-center mb-4">
            <svg-icon
                :color="'#424242'"
                :icon-class="routeItem.meta.icon || 'notice'"
                size="32px"
            />
            <span class="text-xl font-bold ml-2">
              {{ routeItem.meta.title }}
            </span>
          </div>

          <!-- 二级菜单 -->
          <div v-for="item in routeItem.children || []"
              :key="item.path"
              class="mb-4"
          >
            <template v-if="item.meta && item.meta.showMenu">
              <span
                   :class="{'text-primary': item.path === activeMenuPath}"
                  class="cursor-pointer hover:text-primary ml-10"
                  @click="handleRouterPath(item.path)"
              >
                {{ item.meta.title }}
              </span>
            </template>
          </div>
        </template>
      </div>
    </el-card>
  </div>
</template>

<style lang="scss" scoped>
.sidebar-container {
  height: 100%;
  border-radius: 0;
}
</style>
