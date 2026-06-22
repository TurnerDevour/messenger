<script setup>
import {getMassSendTaskRecipientPage} from "@/api/massSendTask.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {getChannelPage} from "@/api/tenantInfo.js";
import ChatRecordDrawer from "@/views/marketingInteraction/massSendAndCircularPlan/massSendManagement/drawer/ChatRecordDrawer.vue";
import {WarningFilled} from "@element-plus/icons-vue";

const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 220,
})
const heightRefreshTimers = []

const clearHeightRefreshTimers = () => {
  while (heightRefreshTimers.length > 0) {
    clearTimeout(heightRefreshTimers.pop())
  }
}

const scheduleHeightRefresh = () => {
  clearHeightRefreshTimers()
  void refreshAvailableHeight()

  ;[120, 360, 720].forEach((delay) => {
    const timer = setTimeout(() => {
      void refreshAvailableHeight()
    }, delay)
    heightRefreshTimers.push(timer)
  })
}

const props = defineProps({
  taskId: {
    type: Number,
    required: true,
  },
  filterStatus: {
    type: Array,
    default: null,
  },
  replied: {
    type: Number,
    default: null,
  },
  tabActive: {
    type: String,
    default: 'all',
  }
})

const total = ref(0)
const dataList = ref([])
const loading = ref(false)
const queryForm = ref({
  taskId: null,
  customerNickname: null, // 客户昵称
  channelType: 'messenger', // 渠道类型 : messenger- Facebook, instagram- Instagram
  channelId: null, // 渠道ID
  statusList: [], // 发送状态列表: 0-待发送, 1-发送成功, 2-发送失败, 3-部分成功
  isReplied: null, // 是否已回复: 0-未回复, 1-已回复
  current: 1,
  size: 20,
})
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getMassSendTaskRecipientPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
    }
  } catch (e) {
    console.log(e)
  } finally {
    loading.value = false
    scheduleHeightRefresh()
  }
}

// 获取社媒账号列表
const channelList = ref([])
const getChannelList = async () => {
  try {
    const res = await getChannelPage({
      current: 1,
      size: 9999,
      channelType: queryForm.value.channelType,
    })
    if (res.status === 0) {
      channelList.value = res.data.records
    }
  } catch (e) {
    console.log(e)
  }
}

// 状态筛选
const statusVal = ref(null)
const handleStatusChange = (val) => {
  if (val === 1) {
    queryForm.value.statusList = [0]
  } else if (val === 2) {
    queryForm.value.statusList = [1, 2, 3]
  } else {
    queryForm.value.statusList = []
  }
  getDataList()
}

// 查看会话
const rowData = ref(null)
const chatRecordVisible = ref(false)
const handleConversation = (row) => {
  rowData.value = row
  chatRecordVisible.value = true
}

const resetForm = () => {
  queryForm.value = {
    ...queryForm.value,
    customerNickname: null,
    channelId: null,
    statusList: props.filterStatus || [],
    current: 1,
  }
  if (props.replied !== null) {
    queryForm.value.replied = props.replied
  }
  getDataList()
}

// 分页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getDataList()
}

defineExpose({
  getDataList
})

onMounted(() => {
  queryForm.value.taskId = props.taskId
  queryForm.value.statusList = props?.filterStatus || []
  queryForm.value.isReplied = props?.replied || null
  getDataList()
  getChannelList()
  scheduleHeightRefresh()
})

onBeforeUnmount(() => {
  clearHeightRefreshTimers()
})
</script>

<template>
  <div class="">
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getDataList">
        <el-form-item label="客户昵称：">
          <el-input v-model="queryForm.customerNickname" style="width: 120px;" clearable @clear="getDataList"/>
        </el-form-item>
        <el-form-item label="社媒账号：">
          <el-select
              v-model="queryForm.channelType"
              placeholder="请选择"
              style="width: 120px;"
              @change="getChannelList"
          >
            <el-option label="Facebook" value="messenger"/>
            <el-option label="Instagram" value="instagram"/>
          </el-select>
          <el-select
              v-model="queryForm.channelId"
              filterable
              placeholder="请选择"
              style="width: 230px;"
              clearable
              @change="getDataList"
          >
            <el-option
                v-for="item in channelList"
                :key="item.channelId"
                :label="item.channelName"
                :value="item.channelId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="状态：">
          <el-select v-model="statusVal" placeholder="请选择" style="width: 120px;" clearable @change="handleStatusChange">
            <el-option label="待发送" :value="1"/>
            <el-option label="已发送" :value="2"/>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button color="#5861FE" @click="getDataList">查询</el-button>
        </el-form-item>
      </el-form>
    </div>
    <div ref="tableWrapperRef" class="mt-4">
      <el-table
          :data="dataList"
          border
          stripe
          style="width: 100%;"
          :height="tableViewHeight"
          v-loading="loading"
      >
        <el-table-column fixed="left" align="center" label="序号" type="index" width="55"/>
        <el-table-column fixed="left" align="center" label="客户昵称" prop="customerNickname" show-overflow-tooltip/>
        <el-table-column align="center" label="社媒账号" prop="channelName" show-overflow-tooltip/>
        <el-table-column v-if="['all','success','fail'].includes(tabActive)" align="center" label="状态" width="120" show-overflow-tooltip>
          <template #default="{row}">
            <div>
              <template v-if="tabActive === 'all'">
                <el-tag v-if="row.sendStatus === 0" type="info">未发送</el-tag>
                <el-tag v-else-if="[1,2,3].includes(row.sendStatus)" type="success">已发送</el-tag>
              </template>

              <template v-else-if="tabActive === 'success'">
                <el-tag v-if="row.sendStatus === 1" type="success">发送成功</el-tag>
              </template>

              <template v-else-if="tabActive === 'fail'">
                <div class="flex items-center justify-center">
                  <el-tag v-if="row.sendStatus === 2" type="info">发送失败</el-tag>
                  <el-tooltip
                      class="box-item"
                      effect="dark"
                      :content="row.errorMsg"
                      placement="top"
                  >
                    <el-icon class="ml-1 flex items-center cursor-pointer" :size="14" color="#999">
                      <WarningFilled/>
                    </el-icon>
                  </el-tooltip>
                </div>
              </template>
            </div>

          </template>
        </el-table-column>
        <el-table-column align="center" label="处理时间" show-overflow-tooltip>
          <template #default="{row}">
            <span v-if="row.sendTime">{{ row.sendTime }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column v-if="queryForm.isReplied === 1" align="center" label="对方回复时间" show-overflow-tooltip>
          <template #default="{row}">
            <span v-if="row.replyTime">{{ row.replyTime }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="120">
          <template #default="{row}">
            <el-link underline="never" type="primary" @click="handleConversation(row)">查看对话</el-link>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <div ref="tableFooterRef">
      <pagination
          class="fle justify-end mt-1.5"
          :total="total"
          :current-page="queryForm.current"
          :page-size="queryForm.size"
          @update:currentPage="handleUpdateCurrentPage"
      />
    </div>

    <ChatRecordDrawer
        :drawer="chatRecordVisible"
        :row-data="rowData"
        @update:drawer="chatRecordVisible=$event"
    />
  </div>
</template>
