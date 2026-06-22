<script setup>
import {channelFansSyncLog} from "@/api/facebookPage.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";
import emitter from "@/hooks/useEventBus.js";
import {FANS_SYNC_COMPLETED} from "@/utils/EventConfig.js";
import {SuccessFilled} from "@element-plus/icons-vue";

const {tableHeight} = useTableHeight();
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  bottomRefs: [tableFooterRef],
  minHeight: 180,
})

const props = defineProps({
  syncRecordVisible: Boolean,
})
const emit = defineEmits(['update:syncRecordVisible'])

const loading = ref(false)
const dataList = ref([])
const total = ref(0)
const SYNC_REFRESH_DELAY = 1000

let syncRefreshTimer = null
let hasPendingSyncRefresh = false
let drawerHeightRefreshTimer = null

const refreshDrawerTableHeight = async () => {
  await nextTick()
  await refreshAvailableHeight()

  clearTimeout(drawerHeightRefreshTimer)
  drawerHeightRefreshTimer = setTimeout(() => {
    refreshAvailableHeight()
  }, 320)
}

watch(() => props.syncRecordVisible, (val) => {
  if (val) {
    refreshDrawerTableHeight()
    getDataList()
  } else {
    clearTimeout(drawerHeightRefreshTimer)
  }
})

const queryForm = ref({
  current: 1,
  size: 100,
  channelId: null,
})
const getDataList = async () => {
  loading.value = true
  try {
    const res = await channelFansSyncLog(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
      await refreshDrawerTableHeight()
    }
  } catch (e) {
    console.log()
  } finally {
    loading.value = false
  }
}

const flushSyncRefresh = async () => {
  if (!props.syncRecordVisible) {
    hasPendingSyncRefresh = false
    return
  }

  if (loading.value) {
    hasPendingSyncRefresh = true
    return
  }

  hasPendingSyncRefresh = false
  queryForm.value.current = 1
  await getDataList()

  if (hasPendingSyncRefresh) {
    scheduleSyncRefresh()
  }
}

const scheduleSyncRefresh = () => {
  clearTimeout(syncRefreshTimer)
  syncRefreshTimer = setTimeout(() => {
    syncRefreshTimer = null
    flushSyncRefresh()
  }, SYNC_REFRESH_DELAY)
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getDataList()
}

const handleClose = () => {
  emit('update:syncRecordVisible', false)
}

const handleSyncFansCompleted = () => {
  if (!props.syncRecordVisible) {
    return
  }

  hasPendingSyncRefresh = true
  scheduleSyncRefresh()
}

onMounted(() => {
  emitter.on(FANS_SYNC_COMPLETED, handleSyncFansCompleted)
})

onBeforeUnmount(() => {
  clearTimeout(drawerHeightRefreshTimer)
  clearTimeout(syncRefreshTimer)
  emitter.off(FANS_SYNC_COMPLETED, handleSyncFansCompleted)
})

</script>

<template>
  <CustomDrawer
      size="40%"
      title="同步记录"
      tip-text="仅支持同步有聊过天的联系人，其中超过30天不活跃、屏蔽账号的联系人将无法同步过来；同步后可在【客户列表】中查看联系人"
      direction="rtl"
      tipPlacement="bottom-start"
      :model-value="syncRecordVisible"
      :destroyOnClose="true"
      :show-footer="false"
      :show-tip="true"
      @close="handleClose"
  >
    <div class="flex h-full min-h-0 flex-col p-4">
      <div ref="tableWrapperRef" class="flex-1 min-h-0">
        <el-table
            v-loading="loading"
            :data="dataList"
            :height="tableViewHeight"
            style="width: 100%;"
        >
        <el-table-column align="center" label="主页名称" prop="" show-overflow-tooltip>
          <template #default="{row}">
            <div class="flex justify-center items-center gap-2">
              <div>
                <el-avatar :src="staticFileUrl+row.avatar" size="default" shape="circle">
                  <img src="https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png" alt="头像" class="w-10 h-10 rounded-full"/>
                </el-avatar>
              </div>

              <div class="flex flex-col items-start">
                <OverflowTooltip
                    :text="row.channelName"
                    :use-cell-width="true"
                    :offset="56"
                    placement="top"
                />
                <span class="text-[#999] text-xs">{{ row.startTime }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column align="center" label="同步状态" prop="seatsQty" show-overflow-tooltip width="150">
          <template #default="{row}">
            <el-link v-if="row.syncStatus === 'completed'" type="success" :icon="SuccessFilled" underline="never">同步成功</el-link>
            <el-link v-else-if="row.syncStatus === 'syncing'" type="info" underline="never">
              <el-icon class="is-loading">
                <Loading/>
              </el-icon>
              <span>同步中</span>
            </el-link>
          </template>
        </el-table-column>
        <el-table-column align="center" label="新增人数" prop="newFansQty" show-overflow-tooltip width="150">
          <template #default="{row}">
            <span>已新增{{ row.newFansQty }}人</span>
          </template>
        </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef" class="mt-1.5 shrink-0">
        <pagination
            class="flex justify-end"
            :total="total"
            :current-page="queryForm.current"
            :page-size="queryForm.size"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>
  </CustomDrawer>
</template>

<style scoped lang="scss">

</style>
