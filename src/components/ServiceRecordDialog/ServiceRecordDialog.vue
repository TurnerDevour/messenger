<script setup>
import {getAllocationHistoryPage} from "@/api/allocationHistory.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";

const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 400,
})

const props = defineProps({
  recordVisible: Boolean,
  recordData: Object
})
const emit = defineEmits(['update:recordVisible'])

const pageCurrent = ref(1)
const pageSize = ref(20)
const total = ref(0)
const dataList = ref([])
const loading = ref(false)
const getDataList = async () => {
  loading.value = true
  const res = await getAllocationHistoryPage({
    channelId: props.recordData?.channelId,
    channelUserId: props.recordData?.channelUserId,
    current: pageCurrent.value,
    size: pageSize.value
  })
  if (res.status === 0) {
    loading.value = false
    dataList.value = res.data.records
    total.value = res.data.total
  }
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  pageCurrent.value = val
  getDataList()
}

// 关闭弹窗
const handleClose = () => {
  emit('update:recordVisible', false)
}

watch(() => props.recordVisible, (val) => {
  if (val) {
    getDataList()
  }
})
</script>

<template>
  <CustomDialog
      :model-value="recordVisible"
      :show-footer="false"
      title="分配记录"
      width="40%"
      @close="handleClose"
  >

    <div class="px-5">

      <div ref="pageControlsRef" class="py-3">
        <el-text>客户昵称：{{ recordData?.nickName || '-' }}</el-text>
        <el-text style="margin-left: 40px;">客户备注：{{ recordData?.remarkName || '-' }}</el-text>
      </div>

      <div ref="tableWrapperRef">
        <el-table
            v-loading="loading"
            :data="dataList"
            :height="tableViewHeight"
            border
            style="width: 100%;"
        >
          <el-table-column align="center" label="所属客服" prop="ownerName" show-overflow-tooltip/>
          <el-table-column align="center" label="分配时间" prop="opreateTime" show-overflow-tooltip/>
          <el-table-column align="center" label="说明" show-overflow-tooltip>
            <template #default="{row}">
              <el-text v-if="row.allocationType===1">{{ row.operatorName }}-手动分配</el-text>
              <el-text v-else-if="row.allocationType===2">系统-自动分配</el-text>
              <el-text v-else-if="row.allocationType===3">关联账号-自动分配</el-text>
              <el-text v-else-if="row.allocationType===4">{{ row.operatorName }}-会话转移</el-text>
              <el-text v-else-if="row.allocationType===5">客服手动领取</el-text>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef">
        <pagination
            v-show="total > 0"
            class="flex justify-end py-1.5"
            :total="total"
            :current-page="pageCurrent"
            :page-size="pageSize"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>
  </CustomDialog>
</template>

<style scoped lang="scss">

</style>
