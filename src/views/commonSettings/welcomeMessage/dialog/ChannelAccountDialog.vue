<script setup>
import {pageChannels} from "@/api/welcomeRule.js";
import {VxeColumn, VxeTable} from "vxe-table";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {staticFileUrl} from "@/utils/config.js";

const props = defineProps({
  channelDialogVisible: {
    type: Boolean,
    default: false,
  },
  rowData: {
    type: Object,
    default: null,
  }
})

const emit = defineEmits(['update:channelDialogVisible'])

const {tableHeight} = useTableHeight()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  bottomRefs: [tableFooterRef],
  minHeight: 280,
  offset: 180,
})
let dialogHeightRefreshTimer = null

const refreshDialogTableHeight = async () => {
  await nextTick()
  await refreshAvailableHeight()

  clearTimeout(dialogHeightRefreshTimer)
  dialogHeightRefreshTimer = setTimeout(() => {
    refreshAvailableHeight()
  }, 320)
}
const scrollToTop = ref(true)
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})

const loading = ref(false);
const dataList = ref([])
const total = ref(0)
const queryForm = ref({
  ruleId: null,
  current: 1,
  size: 100
})
const getPageChannelsAccount = async () => {
  loading.value = true
  try {
    const res = await pageChannels(queryForm.value)
    if (res.status === 0) {
      console.log(res)
      dataList.value = res.data.records
      total.value = res.data.total
      await refreshDialogTableHeight()
    }

  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getPageChannelsAccount()
  scrollToTop.value = true
}

// 更新每页条数
const handleUpdateCurrentSize = (val) => {
  queryForm.value.size = val
  getPageChannelsAccount()
  scrollToTop.value = true
}

const handleClose = () => {
  emit('update:channelDialogVisible', false)
}

watch(() => props.channelDialogVisible, (visible) => {
  if (visible) {
    refreshDialogTableHeight()
    if (props.rowData) {
      queryForm.value.ruleId = props.rowData.id
      getPageChannelsAccount()
    }
  } else {
    clearTimeout(dialogHeightRefreshTimer)
  }
})

onBeforeUnmount(() => {
  clearTimeout(dialogHeightRefreshTimer)
})
</script>

<template>
  <CustomDialog
      title="查看应用账号"
      width="50%"
      height="70vh"
      :model-value="channelDialogVisible"
      :show-footer="false"
      @close="handleClose"
  >
    <div class="flex h-[70vh] min-h-0 flex-col overflow-hidden px-6 py-5">
      <div ref="tableWrapperRef" class="flex-1 min-h-0">
        <vxe-table
            ref="tableRef"
            v-loading="loading"
            border
            align="center"
            show-overflow
            :data="dataList"
            :height="tableViewHeight"
            :row-config="{isHover: true}"
            :column-config="{resizable: true}"
            :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
            :tooltip-config="tooltipConfig"
            style="width: 100%"
        >
        <vxe-column title="序号" type="seq" width="55" fixed="left"/>
        <vxe-column title="公共主页" min-width="200" :show-overflow="false">
          <template #default="{row}">
            <div class="flex justify-center items-center gap-2">
              <div class="flex items-center">
                <el-image
                    class="w-6 h-6 rounded-full mr-1"
                    :src="staticFileUrl+row.avatar"
                    alt=""
                    lazy
                >
                  <template #error>
                    <img class="w-6 h-6 rounded-full mr-1" src="@/assets/images/avatar.png" alt=""/>
                  </template>
                </el-image>
              </div>

              <div class="flex flex-col items-start">
                <OverflowTooltip
                    :text="row.channelName"
                    :use-cell-width="true"
                    :offset="56"
                    placement="top"
                />
                <span class="text-[#999] text-xs">{{ row.channelId }}</span>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="FB用户账号" min-width="180">
          <template #default="{row}">
            <div class="flex flex-col items-center">
              <OverflowTooltip :text="row.fbUserName"/>
              <span class="text-[#999] text-xs">{{ row.fbUserId }}</span>
            </div>
          </template>
        </vxe-column>
        <vxe-column title="FB授权状态" min-width="110" show-overflow-tooltip>
          <template #default="{row}">
            <el-tag effect="dark" type="success" v-if="row.messengerStatus === 1">授权有效</el-tag>
            <el-tag effect="dark" type="info" v-else>授权失效</el-tag>
          </template>
        </vxe-column>
        </vxe-table>
      </div>

      <div ref="tableFooterRef" class="mt-1.5 shrink-0">
        <pagination
            class="fle justify-end"
            :total="total"
            :current-page="queryForm.current"
            :page-size="queryForm.size"
            :page-sizes="[20,50,100,300,500]"
            layout="total, sizes, prev, pager, next, jumper"
            @update:currentPage="handleUpdateCurrentPage"
            @update:pageSize="handleUpdateCurrentSize"
        />
      </div>
    </div>
  </CustomDialog>
</template>
