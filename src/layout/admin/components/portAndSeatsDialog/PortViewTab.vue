<script setup>
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {getSeatsPage, getServiceBatPage} from "@/api/tenantSeatBat.js";

const {tableHeight} = useTableHeight();
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  bottomRefs: [tableFooterRef],
  minHeight: 400,
})
const loading = ref(false)
const dataList = ref([])

const total = ref(0)
const pageCurrent = ref(1)
const pageSize = ref(20)
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getServiceBatPage({
      current: pageCurrent.value,
      size: pageSize.value
    })
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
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

defineExpose({
  getDataList
})
</script>

<template>
  <div class="">
    <div >
      <el-table
          v-loading="loading"
          :data="dataList"
          :height="tableViewHeight"
          border
          style="width: 100%;"
      >
      <el-table-column align="center" label="序号" type="index" width="55"/>
      <el-table-column align="center" label="批次序号" prop="batId" show-overflow-tooltip/>
      <el-table-column align="center" label="端口数量" prop="serviceQty" show-overflow-tooltip width="100"/>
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

    <div>
      <pagination
          class="flex justify-end mt-1.5"
          :total="total"
          :current-page="pageCurrent"
          :page-size="pageSize"
          @update:currentPage="handleUpdateCurrentPage"
      />
    </div>
  </div>
</template>
