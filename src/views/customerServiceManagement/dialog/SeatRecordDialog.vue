<script setup>
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {getSeatsPage} from "@/api/tenantSeatBat.js";

const {tableHeight} = useTableHeight();
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  bottomRefs: [tableFooterRef],
  minHeight: 180,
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

const props = defineProps({
  seatRecordVisible: Boolean
})
const emit = defineEmits(['update:seatRecordVisible'])

const loading = ref(false)
const dataList = ref([])

const total = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(20)
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getSeatsPage({
      current: pageCurrent.value,
      size: pageSize.value
    })
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
      await refreshDialogTableHeight()
    }
  } catch (e) {
    loading.value = false
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  pageCurrent.value = val
  getDataList()
}

const handleClose = () => {
  emit('update:seatRecordVisible', false)
}

watch(() => props.seatRecordVisible, (val) => {
  if (val) {
    refreshDialogTableHeight()
    getDataList()
  } else {
    clearTimeout(dialogHeightRefreshTimer)
  }
})

onBeforeUnmount(() => {
  clearTimeout(dialogHeightRefreshTimer)
})

defineExpose({
  getDataList
})
</script>

<template>
  <CustomDialog
      :model-value="seatRecordVisible"
      :show-footer="false"
      title="席位记录"
      width="60%"
      @close="handleClose"
      destroy-on-close
  >
    <div class="flex h-full min-h-0 flex-col p-4">
      <div ref="tableWrapperRef" class="flex-1 min-h-0">
        <el-table
            v-loading="loading"
            :data="dataList"
            :height="tableViewHeight"
            border
            style="width: 100%;"
        >
        <el-table-column align="center" label="序号" type="index" width="55"/>
        <el-table-column align="center" label="批次序号" prop="batId" show-overflow-tooltip/>
        <el-table-column align="center" label="席位数量" prop="seatsQty" show-overflow-tooltip width="100"/>
        <el-table-column align="center" label="开始时间" prop="effectiveStart" show-overflow-tooltip/>
        <el-table-column align="center" label="到期时间" prop="effectiveEnd" show-overflow-tooltip/>
        <el-table-column align="center" label="状态" show-overflow-tooltip width="100">
          <template #default="{row}">
            <el-tag v-if="row.status === 1" type="success">生效中</el-tag>
            <el-tag v-else type="danger">已过期</el-tag>
          </template>
        </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef" class="mt-1.5 shrink-0">
        <pagination
            class="flex justify-end"
            :total="total"
            :current-page="pageCurrent"
            :page-size="pageSize"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>
  </CustomDialog>
</template>