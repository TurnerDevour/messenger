<script setup>
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {MoreFilled} from "@element-plus/icons-vue";
import {deleteTicket, generateTicketShareLink, getTicketPage} from "@/api/ticket.js";
import AddWorkOrder from "@/views/statistics/workOrder/dialog/AddWorkOrder.vue";
import CopyWorkOrder from "@/views/statistics/workOrder/dialog/CopyWorkOrder.vue";
import {ElMessage, ElMessageBox} from "element-plus";

const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 240,
})
const queryForm = ref({
  ticketCode: null, // 工单编号
  name: null // 名称
})

const dataList = ref([])
const loading = ref(false)
const pageCurrent = ref(1)
const pageSize = ref(20)
const total = ref(0)
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getTicketPage({
      size: pageSize.value,
      current: pageCurrent.value,
      ...queryForm.value
    });
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
  }
}

// 新增工单
const workOrderRow = ref(null)
const workOrderVisible = ref(false)
const handleAddWorkOrder = () => {
  workOrderRow.value = null
  workOrderVisible.value = true
}

// 编辑工单
const handleEditWork = (row) => {
  workOrderRow.value = row
  workOrderVisible.value = true
}

// 复制工单
const copyWorkRow = ref(null)
const copyWorkOrderVisible = ref(false)
const handleCopyWork = (row) => {
  copyWorkRow.value = row
  copyWorkOrderVisible.value = true
}

// 删除工单
const handleDeleteWork = (row) => {
  ElMessageBox.confirm('是否确定删除该工单？', '提示', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await deleteTicket({ticketId: row.id})
      if (res.status === 0) {
        ElMessage.success('工单已删除');
        await getDataList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

// 分享
const handleShare = async (row) => {
  try {
    const res = await generateTicketShareLink({ticketId: row.id})
    if (res.status === 0) {
      const shareLink = `${window.location.origin}/ms/statisticsDetail?shareCode=${res.data.shareCode}`;
      await navigator.clipboard.writeText(shareLink);
      ElMessage.success('分享链接已复制到剪贴板');
    }
  } catch (e) {
    console.log(e)
  }
}

// 查看详情
const encodeQueryPayload = (payload) => {
  const json = JSON.stringify(payload);
  const base64 = btoa(encodeURIComponent(json));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
};
const handleDetailInfo = (row) => {
  const payload = {
    shareCode: row.shareCode,
    pwd: row.accessPassword,
    handle: "click",
  };
  const p = encodeQueryPayload(payload);
  window.open(`${window.location.origin}/ms/statisticsDetail?p=${encodeURIComponent(p)}`, "_blank");
}

// 更新当前页
const handleUpdateCurrentPage = (val) => {
  pageCurrent.value = val
  getDataList()
}

onMounted(() => {
  getDataList()
})
</script>

<template>
  <div class="h-full overflow-hidden">
    <div class="p-4">
      <div ref="pageControlsRef">
        <el-form :model="queryForm" inline class="filter-form" @keyup.enter="getDataList">
          <el-form-item label="工单编号：">
            <el-input v-model="queryForm.ticketCode" placeholder="请输入" clearable @clear="getDataList"/>
          </el-form-item>

          <el-form-item label="名称：">
            <el-input v-model="queryForm.name" placeholder="请输入" clearable @clear="getDataList"/>
          </el-form-item>

          <el-form-item>
            <el-button type="primary" @click="getDataList">查询</el-button>
            <el-button type="primary" @click="handleAddWorkOrder">新增工单</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div ref="tableWrapperRef">
        <el-table
            :data="dataList"
            :height="tableViewHeight"
            border
            striped
            style="width: 100%;"
            v-loading="loading"
        >
        <el-table-column align="center" type="index" label="序号" width="55"/>
        <el-table-column align="center" prop="ticketCode" label="工单编码" width="180" show-overflow-tooltip>
          <template #default="{row}">
            <span class="text-primary cursor-pointer" @click="handleDetailInfo(row)">{{ row.ticketCode }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="name" label="名称" width="180" show-overflow-tooltip/>
        <el-table-column align="center" label="有效帐号/总帐号" width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.validAccountCount }}/{{ row.totalAccountCount }}</span>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="" label="去重范围" width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.deduplicationScope === 0">全局去重</span>
            <span v-if="row.deduplicationScope === 1">工单内去重</span>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="" label="时间范围" width="150" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.timeRangeType === 0">全部时间</span>
            <span v-if="row.timeRangeType === 1">近24小时</span>
            <span v-if="row.timeRangeType === 2">近48小时</span>
            <span v-if="row.timeRangeType === 3">近3天</span>
            <span v-if="row.timeRangeType === 4">近7天</span>
            <span v-if="row.timeRangeType === 5">近30天</span>
            <span v-if="row.timeRangeType === 6">近3个月</span>
            <span v-if="row.timeRangeType === 7">近6个月</span>
            <span v-if="row.timeRangeType === 8">自定义（{{ row.dataStartTime }}）</span>
          </template>
        </el-table-column>
        <el-table-column align="center" prop="creatorName" label="创建人" show-overflow-tooltip/>
        <el-table-column align="center" prop="createdAt" label="创建时间" width="180" show-overflow-tooltip/>
        <el-table-column fixed="right" align="center" prop="" label="操作" width="180">
          <template #default="{ row }">
            <div class="grid grid-cols-2 items-center">
              <span class="text-primary cursor-pointer" @click="handleShare(row)">分享</span>
              <el-dropdown>
                <div class="">
                  <span class="mr-1 text-primary">更多</span>
                  <el-icon color="#5861FE">
                    <MoreFilled/>
                  </el-icon>
                </div>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="handleCopyWork(row)">复制工单</el-dropdown-item>
                    <!--<el-dropdown-item @click="handleEditWork(row)">编辑</el-dropdown-item>-->
                    <el-dropdown-item @click="handleDeleteWork(row)">删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
        </el-table>
      </div>

      <div ref="tableFooterRef">
        <pagination
            class="fle justify-end mt-1.5"
            :total="total"
            :current-page="pageCurrent"
            :page-size="pageSize"
            @update:currentPage="handleUpdateCurrentPage"
        />
      </div>
    </div>

    <AddWorkOrder
        :work-order-row="workOrderRow"
        :work-order-visible="workOrderVisible"
        @update:workOrderVisible="workOrderVisible = $event"
        @refreshList="getDataList"
    />

    <CopyWorkOrder
        :copy-work-order="copyWorkRow"
        :copy-work-order-visible="copyWorkOrderVisible"
        @update:copyWorkOrderVisible="copyWorkOrderVisible = $event"
        @refreshList="getDataList"
    />
  </div>
</template>