<script setup>
import {useRoute, useRouter} from "vue-router";
import {useTenantAccountStore} from "@/store/modules/useTenantAccountStore.js";
import SidebarMenuItem from './SidebarMenuItem.vue'
import {ArrowRight} from "@element-plus/icons-vue";
import {getSeatsStat, getServiceBatStat} from "@/api/tenantSeatBat.js";
import PortAndSeatsView from "@/layout/admin/components/portAndSeatsDialog/PortAndSeatsView.vue";

const route = useRoute()
const router = useRouter()
const tenantAccountStore = useTenantAccountStore()
const adminRoute = ref(null)
const defaultActive = ref('')
const showTitle = ref(true)
const isShowAdmin = (r) => !!(r.meta && r.meta.isAdmin && r.meta.showMenu);
const findAdminRoute = (routes = []) => {
  const adminRoot = routes.find((r) => r.name === "admin" || r.path === "/admin");
  if (!adminRoot) return [];

  const pick = (nodes = []) => {
    const result = [];
    for (const r of nodes) {
      const children = Array.isArray(r.children) ? pick(r.children) : [];
      if (isShowAdmin(r)) {
        result.push({
          ...r,
          children
        });
      } else if (children.length) {
        result.push(...children);
      }
    }
    return result;
  };

  return pick(adminRoot.children || []);
};
const getActiveMenu = () => {
  const {meta, path} = router.currentRoute.value
  if (meta.activeMenu) return meta.activeMenu
  const matched = router.currentRoute.value.matched.filter(r => r.meta.showMenu)
  return matched.length ? matched[matched.length - 1].path : path
}

const asideWidth = computed(() => (tenantAccountStore.isCollapsed ? '200px' : '64px'));

// 获取端口统计
const serviceEffectiveQty = ref(0)
const serviceQtyUsed = ref(0)
const getPortStats = async () => {
  try {
    const res = await getServiceBatStat()
    if (res.status === 0) {
      serviceEffectiveQty.value = res.data?.effectiveQty
      serviceQtyUsed.value = res.data?.serviceQtyUsed
    }
  } catch (error) {
    console.error('Failed to fetch port statistics:', error);
  }
}

// 获取坐席统计
const seatsQtyUsed = ref(0)
const seatEffectiveQty = ref(0)
const getSeatStats = async () => {
  try {
    const res = await getSeatsStat()
    if (res.status === 0) {
      seatEffectiveQty.value = res.data?.effectiveQty
      seatsQtyUsed.value = res.data?.effectiveQty - res.data?.surplusSeatsQty || 0
    }
  } catch (error) {
    console.error('Failed to fetch seat statistics:', error);
  }
}

const portAndSeatsVisible = ref(false)
const handlePortAndSeatsDetail = () => {
  portAndSeatsVisible.value = true
}

onMounted(() => {
  adminRoute.value = findAdminRoute(router.getRoutes())
  defaultActive.value = getActiveMenu()
  getPortStats()
  getSeatStats()
})

watch(() => route.path, () => {
  defaultActive.value = getActiveMenu()
})

watch(() => tenantAccountStore.isCollapsed, (newVal) => {
  if (newVal) {
    showTitle.value = true;
  } else {
    showTitle.value = false;
  }
});
</script>

<template>
  <div>
    <el-aside class="flex flex-col h-screen" :style="{ width: asideWidth, transition: 'width 0.5s' }" style="background-color: #00284d;">
      <div class="h-[50px] flex justify-center items-center">
        <img alt="" class="w-[33px] h-[33px]" src="@/assets/images/logo.webp"/>
        <transition name="fade">
          <h1 v-if="tenantAccountStore.isCollapsed && showTitle" class="ml-3 text-white text-sm font-bold">
            Messenger-Scrm
          </h1>
        </transition>
      </div>

      <el-scrollbar :height="'calc(100vh - 160px)'" class="flex-1">
        <el-menu
            :default-active="defaultActive"
            :collapse="!tenantAccountStore.isCollapsed"
            router
            class="h-full"
        >

          <SidebarMenuItem
              v-for="item in adminRoute"
              :key="item.path"
              :route="item"
          />
        </el-menu>
      </el-scrollbar>

      <div class="flex w-[90%] bg-slate-blue mx-auto mb-4 rounded-lg shadow-xl cursor-pointer" @click="handlePortAndSeatsDetail">
        <div class="p-4 flex-1">
          <div class="flex items-center mb-4 text-white">
            <div class="mr-1">
              <img class="w-3 h-3" src="@/assets/images/port.png" alt="port"/>
            </div>
            <span class="text-xs flex-shrink-0">端口：{{ serviceQtyUsed }} / {{ serviceEffectiveQty }}</span>
          </div>
          <div class="flex items-center  text-white">
            <div class="mr-1">
              <img class="w-3 h-3" src="@/assets/images/agent.png" alt="agent"/>
            </div>
            <span class="text-xs flex-shrink-0">坐席：{{ seatsQtyUsed }} / {{ seatEffectiveQty }}</span>
          </div>
        </div>
        <div class="flex items-center pr-4">
          <el-icon size="18" color="#FFFFFF">
            <ArrowRight/>
          </el-icon>
        </div>
      </div>
    </el-aside>

    <PortAndSeatsView
        :port-and-seats-visible="portAndSeatsVisible"
        @update:port-and-seats-visible="portAndSeatsVisible = $event"
    />
  </div>
</template>

<style lang="scss" scoped>
:deep(.el-menu) {
  background-color: #00284d;
  border-right: transparent;
}

:deep(.el-sub-menu__title) {
  color: #ffffff;
}

:deep(.el-sub-menu__title:hover) {
  background-color: #00284d;
}

:deep(.el-menu-item) {
  color: #ffffff;
}

:deep(.el-menu-item.is-active) {
  background-color: rgba(0, 0, 0, 0.6);
  color: rgba(255, 255, 255, 0.7);
}

:deep(.el-menu-item:hover) {
  background-color: rgba(0, 0, 0, 0.6);
  color: rgba(255, 255, 255, 0.7);
}

.fade-enter-active {
  transition: opacity 0.1s;
}

.fade-leave-active {
  transition: opacity 0.1s;
}

.fade-enter, .fade-leave-to {
  opacity: 0;
}
</style>
