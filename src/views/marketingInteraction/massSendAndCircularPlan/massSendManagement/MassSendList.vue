<script setup>
import dayjs from "dayjs";
import {onBeforeRouteLeave, useRouter} from "vue-router";
import {VxeTable, VxeColumn} from 'vxe-table';
import {cancelMassSendTask, deleteMassSendTask, getMassSendTaskPage} from "@/api/massSendTask.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import SelectMassTypeDialog from "@/views/marketingInteraction/massSendAndCircularPlan/dialog/SelectMassTypeDialog.vue";
import {ElMessage, ElMessageBox} from "element-plus";
import {InfoFilled} from "@element-plus/icons-vue";
import {formatRate, getTextBeforeHyphen} from "@/utils/tools.js";

const router = useRouter();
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

const scrollToTop = ref(false)
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})
const tableRef = ref()
const dataList = ref([])
const total = ref(0)
const loading = ref(false)
const shouldReloadOnNextActivate = ref(false)
const createDefaultQueryForm = () => ({
  taskName: null, // 任务名称
  status: null, // 状态
  channelId: null, // 社媒平台
  sendRule: null, // 发送规则
  createTimeStart: null, // 创建时间开始
  createTimeEnd: null, // 创建时间结束
  sendTimeStart: null, // 发送时间开始
  sendTimeEnd: null, // 发送时间结束
  createdBy: null, // 创建人
  size: 100,
  current: 1,
})
const queryForm = ref(createDefaultQueryForm())
const LIST_REFRESH_FLAG_KEY = 'massSending:list-refresh'
const massSendingRouteNames = new Set([
  'massSending',
  'massSendingDetail',
])

const consumeListRefreshFlag = () => {
  if (sessionStorage.getItem(LIST_REFRESH_FLAG_KEY) !== '1') {
    return false
  }

  sessionStorage.removeItem(LIST_REFRESH_FLAG_KEY)
  return true
}

const resetQueryFilters = () => {
  queryForm.value = createDefaultQueryForm()
  dateCreateTimeRange.value = null
  dateSendTimeRange.value = null
}

const resetListState = () => {
  resetQueryFilters()
  dataList.value = []
  total.value = 0
  scrollToTop.value = false
  loading.value = false
}

const handleReset = () => {
  resetQueryFilters()
  getDataList()
}
// 获取数据列表
const getDataList = async () => {
  loading.value = true
  try {
    const res = await getMassSendTaskPage(queryForm.value)
    if (res.status === 0) {
      dataList.value = res.data.records
      total.value = res.data.total
    }
  } catch (error) {
    console.log(error)
  } finally {
    loading.value = false
  }
}

// 获取客服账号列表
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

// 新增群发
const selectMassTypeVisible = ref(false)
const addMassSend = () => {
  selectMassTypeVisible.value = true
}

// 编辑群发
const handleEdit = (row) => {
  router.push({
    name: 'massSendingEdit',
    query: {
      channelType: row.channelType,
      taskId: row.id
    }
  })
}

// 复制群发
const handleCopy = (row) => {
  router.push({
    name: 'massSendingCreate',
    query: {
      channelType: row.channelType,
      taskId: row.id
    }
  })
}

// 取消任务
const handleCancelTask = (row) => {
  ElMessageBox.confirm('取消后，该任务将不会继续推送', '是否确定取消本次群发任务？', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await cancelMassSendTask({taskId: row.id})
      if (res.status === 0) {
        ElMessage.success('任务已取消');
        await getDataList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

// 删除任务
const handleDeleteTask = (row) => {
  ElMessageBox.confirm('删除后，如果该任务还没发送完成，该任务会立即取消并不会出现在列表中。', '是否确定删除该群发任务？', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await deleteMassSendTask({taskId: row.id})
      if (res.status === 0) {
        ElMessage.success('任务已删除');
        await getDataList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

// 任务详情
const handleTaskDetail = (row) => {
  router.push({
    name: 'massSendingDetail',
    query: {
      taskId: row.id,
      status: row.status,
      userTotal: row.userCount
    }
  })
}

// 查看循环计划
const buildCircularPlanRouteQuery = (row) => ({
  tab: 'circularPlan',
  refresh: `${Date.now()}`,
  taskName: getTextBeforeHyphen(row.taskName),
})
const handleCircularPlan = (row) => {
  router.push({name: 'massSending', query: buildCircularPlanRouteQuery(row)});
}

// 创建时间范围选择
const dateCreateTimeRange = ref(null)
const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTimeStart = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getDataList()
  } else {
    queryForm.value.createTimeStart = null
    queryForm.value.createTimeEnd = null
    getDataList()
  }
}

// 发送时间范围选择
const dateSendTimeRange = ref(null)
const handleSendTimeDateChange = (val) => {
  if (val) {
    queryForm.value.sendTimeStart = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.sendTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getDataList()
  } else {
    queryForm.value.sendTimeStart = null
    queryForm.value.sendTimeEnd = null
    getDataList()
  }
}


// 分页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getDataList()
  scrollToTop.value = true
}

// 分条
const handleUpdateCurrentSize = (val) => {
  queryForm.value.size = val
  getDataList()
  scrollToTop.value = true
}

onBeforeRouteLeave((to) => {
  if (!massSendingRouteNames.has(to.name)) {
    resetListState()
    shouldReloadOnNextActivate.value = true
  }
})

onMounted(() => {
  getSubAccountList()
  getDataList()
})

onActivated(() => {
  if (consumeListRefreshFlag() || shouldReloadOnNextActivate.value) {
    shouldReloadOnNextActivate.value = false
    getDataList()
  }
})
</script>

<template>
  <div class="">
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getDataList">
        <el-form-item label="任务名称：">
          <el-input v-model="queryForm.taskName" placeholder="请输入" style="width: 120px;" clearable @clear="getDataList"/>
        </el-form-item>
        <el-form-item label="状态：">
          <el-select v-model="queryForm.status" placeholder="请选择" style="width: 120px;" clearable @change="getDataList">
            <el-option label="待发送" :value="0"/>
            <el-option label="发送中" :value="1"/>
            <el-option label="已完成" :value="2"/>
            <el-option label="已取消" :value="3"/>
          </el-select>
        </el-form-item>
        <el-form-item label="社媒平台：">
          <el-select v-model="queryForm.channelId" placeholder="请选择" style="width: 120px;" clearable @change="getDataList">
            <el-option label="Facebook" value="messenger"/>
            <el-option label="Instagram" value="instagram"/>
          </el-select>
        </el-form-item>
        <el-form-item label="发送规则：">
          <el-select v-model="queryForm.sendRule" placeholder="请选择" style="width: 120px;" clearable @change="getDataList">
            <el-option label="立即发送" :value="1"/>
            <el-option label="预约发送" :value="2"/>
          </el-select>
        </el-form-item>
        <el-form-item label="创建时间：">
          <el-date-picker
              v-model="dateCreateTimeRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleCreateTimeDateChange"
              style="width: 300px"
          />
        </el-form-item>
        <el-form-item label="发送时间：">
          <el-date-picker
              v-model="dateSendTimeRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              placeholder="请选择"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleSendTimeDateChange"
              style="width: 300px"
          />
        </el-form-item>
        <el-form-item label="创建人：">
          <el-select
              v-model="queryForm.createdBy"
              placeholder="请选择"
              clearable
              style="width: 150px;"
              @change="getDataList"
          >
            <el-option
                v-for="item in subAccountList"
                :key="item.id"
                :label="item.employeeName"
                :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button color="#5861FE" @click="getDataList">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <div class="flex items-center">
        <el-text>操作：</el-text>
        <el-button color="#5861FE" @click="addMassSend">新增群发</el-button>
      </div>
    </div>

    <div ref="tableWrapperRef" class="mt-4">
      <vxe-table
          ref="tableRef"
          border
          align="center"
          show-overflow
          :data="dataList"
          v-loading="loading"
          :height="tableViewHeight"
          :row-config="{isHover: true}"
          :column-config="{resizable: true}"
          :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
          :tooltip-config="tooltipConfig"
          style="width: 100%"
      >
        <vxe-column type="seq" title="序号" width="60" fixed="left"/>
        <vxe-column field="taskName" title="任务名称" width="320" fixed="left">
          <template #default="{row}">
            <div class="flex justify-center items-center w-full">
              <div class="cursor-pointer w-fit" @click="handleTaskDetail(row)">
                <OverflowTooltip
                    :text="row.taskName"
                    :use-cell-width="true"
                    :offset="50"
                    placement="top"
                    customClass="text-[#5861FE]"

                />
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="status" title="状态" width="100">
          <template #default="{row}">
            <el-tag :type="row.status === 0 ? 'info' : row.status === 1 ? 'warning' : row.status === 2 ? 'success' : 'danger'">
              {{ row.status === 0 ? '待发送' : row.status === 1 ? '发送中' : row.status === 2 ? '已完成' : '已取消' }}
            </el-tag>
          </template>
        </vxe-column>
        <vxe-column field="channelType" title="社媒平台" width="120">
          <template #default="{row}">
            {{ row.channelType === 'messenger' ? 'Facebook' : row.channelType === 'instagram' ? 'Instagram' : '' }}
          </template>
        </vxe-column>
        <vxe-column field="sendRule" title="发送规则" width="100">
          <template #default="{row}">
            {{ row.sendRule === 1 ? '立即发送' : row.sendRule === 2 ? '预约发送' : '' }}
          </template>
        </vxe-column>
        <vxe-column field="userCount" title="计划发送人数" width="120"/>
        <vxe-column field="progress" width="150">
          <template #title>
            <div class="flex justify-center items-center w-full">
              <span class="">发送进度</span>
              <el-tooltip
                  class="box-item"
                  effect="dark"
                  content="发送进度：(发送成功人数+发送失败人数)/计划发送人数"
                  placement="top"
              >
                <el-icon class="cursor-pointer ml-1" :size="14">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <template #default="{row}">
            <div class="flex flex-col justify-center items-center w-full px-2">
              <span class="text-xs">{{ row.successCount + row.failCount }} / {{ row.userCount }}</span>
              <div class="w-full mt-1">
                <el-progress :percentage="Math.min(100, Math.max(0, ((row.successCount + row.failCount) / (row.userCount || 1)) * 100))" :show-text="false"/>
              </div>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="successCount" title="发送成功人数" width="120">
          <template #default="{row}">
            <el-text>{{ row.successCount > 0 ? row.successCount : '-' }}</el-text>
          </template>
        </vxe-column>
        <vxe-column field="successRate" title="成功率" width="120">
          <template #default="{row}">
            <el-text>{{ formatRate(row.successCount, row.userCount) }}</el-text>
          </template>
        </vxe-column>
        <vxe-column field="readCount" title="已读人数" width="120">
          <template #default="{row}">
            <el-text>{{ row.readCount }}</el-text>
          </template>
        </vxe-column>
        <vxe-column field="readRate" title="已读率" width="120">
          <template #default="{row}">
            <el-text>{{ formatRate(row.readCount, row.successCount) }}</el-text>
          </template>
        </vxe-column>
        <vxe-column field="replyCount" width="120">
          <template #title>
            <div class="flex justify-center items-center w-full">
              <span class="">回复人数</span>
              <el-tooltip
                  class="box-item"
                  effect="dark"
                  content="回复人数：用户接收消息后，7天内有发送消息将标记为已回复"
                  placement="top"
              >
                <el-icon class="cursor-pointer ml-1" :size="14">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <template #default="{row}">
            <el-text>{{ row.replyCount }}</el-text>
          </template>
        </vxe-column>
        <vxe-column field="replyRate" width="120">
          <template #title>
            <div class="flex justify-center items-center w-full">
              <span class="">回复率</span>
              <el-tooltip
                  class="box-item"
                  effect="dark"
                  content="回复率计算公式：(回复人数/发送成功人数)*100%"
                  placement="top"
              >
                <el-icon class="cursor-pointer ml-1" :size="14">
                  <InfoFilled/>
                </el-icon>
              </el-tooltip>
            </div>
          </template>
          <template #default="{row}">
            <el-text>{{ formatRate(row.replyCount, row.successCount) }}</el-text>
          </template>
        </vxe-column>
        <vxe-column field="startTime" title="发送时间" width="180">
          <template #default="{row}">
            {{ row.startTime || '-' }}
          </template>
        </vxe-column>
        <vxe-column field="createdByName" title="创建人" width="120"/>
        <vxe-column field="createTime" title="创建时间" width="180">
          <template #default="{row}">
            {{ row.createTime || '-' }}
          </template>
        </vxe-column>
        <vxe-column title="操作" width="200" fixed="right">
          <template #default="{row}">
            <div class="flex justify-center items-center">
              <template v-if="row.taskType === 1">
                <el-link v-if="row.status === 0" underline="never" type="primary" @click="handleEdit(row)">编辑</el-link>
                <el-link underline="never" type="primary" style="margin: 0 10px" @click="handleCopy(row)">复制</el-link>
                <el-link v-if="row.status === 0 || row.status === 1" underline="never" type="primary" style="margin-right: 10px;" @click="handleCancelTask(row)">取消任务</el-link>
                <el-link v-else underline="never" type="primary" @click="handleDeleteTask(row)">删除</el-link>
              </template>

              <template v-else-if="row.taskType === 2">
                <el-link underline="never" type="primary" style="margin-right: 10px;" @click="handleCircularPlan(row)">查看循环计划</el-link>
                <el-link v-if="row.status === 0 || row.status === 1" type="primary" underline="never" style="margin-right: 10px;" @click="handleCancelTask(row)">取消任务</el-link>
              </template>
            </div>
          </template>
        </vxe-column>
      </vxe-table>
    </div>

    <div ref="tableFooterRef">
      <pagination
          class="fle justify-end mt-1.5"
          :total="total"
          :current-page="queryForm.current"
          :page-size="queryForm.size"
          :page-sizes="[20,50,100,300,500]"
          layout="total, sizes, prev, pager, next, jumper"
          @update:currentPage="handleUpdateCurrentPage"
          @update:pageSize="handleUpdateCurrentSize"
      />
    </div>

    <SelectMassTypeDialog
        task-type="massSendPlan"
        :mass-type-visible="selectMassTypeVisible"
        @update:mass-type-visible="selectMassTypeVisible = $event"
    />
  </div>
</template>