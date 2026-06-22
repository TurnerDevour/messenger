<script setup>
import dayjs from "dayjs";
import {onBeforeRouteLeave, useRoute, useRouter} from "vue-router";
import {VxeTable, VxeColumn} from 'vxe-table';
import {ElMessage, ElMessageBox} from "element-plus";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {getSubAccountPageApi} from "@/api/tenantAccount.js";
import {cycleSendTaskCancel, cycleSendTaskPage} from "@/api/cycleSendTask.js";
import SelectMassTypeDialog from "@/views/marketingInteraction/massSendAndCircularPlan/dialog/SelectMassTypeDialog.vue";
import ExcuseDetailDrawer from "@/views/marketingInteraction/massSendAndCircularPlan/circularPlan/drawer/ExcuseDetailDrawer.vue";
import {MoreFilled} from "@element-plus/icons-vue";


const route = useRoute();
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
  maxWidth: 300,
  maxHeight: 300
})

const tableRef = ref()
const dataList = ref([])
const total = ref(0)
const loading = ref(false)
const shouldReloadOnNextActivate = ref(false)
const LIST_REFRESH_FLAG_KEY = 'massSending:circularPlan-refresh'
const createDefaultQueryForm = () => ({
  taskName: null,
  channelType: null,
  channelId: null,
  createdBy: null,
  status: null, // 0-未开始、1-进行中、2-已完成，3-已取消
  createTimeStart: null,
  createTimeEnd: null,
  current: 1,
  size: 100,
})
const queryForm = ref(createDefaultQueryForm())
const circularPlanRouteNames = new Set([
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

const resetListState = () => {
  queryForm.value = createDefaultQueryForm()
  dateCreateTimeRange.value = null
  dataList.value = []
  total.value = 0
  scrollToTop.value = false
  loading.value = false
}

const handleReset = () => {
  queryForm.value = createDefaultQueryForm()
  dateCreateTimeRange.value = null
  getDataList(true)
}

const getRouteTaskName = () => {
  const {taskName} = route.query
  return taskName || null
}

const syncTaskNameFromRoute = () => {
  const taskName = getRouteTaskName()

  if (queryForm.value.taskName === taskName) {
    return false
  }

  queryForm.value.taskName = taskName
  queryForm.value.current = 1
  return true
}

const getCircularPlanList = async () => {
  loading.value = true
  try {
    const res = await cycleSendTaskPage(queryForm.value)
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

watch(() => [route.query.tab, route.query.taskName, route.query.refresh], ([tab, taskName, refresh], [, prevTaskName, prevRefresh]) => {
  if (tab !== 'circularPlan') {
    return
  }

  if (taskName === prevTaskName && refresh === prevRefresh) {
    return
  }

  getDataList(true)
})

// 获取客服账号列表
const subAccountList = ref([])
const getSubAccountList = async () => {
  const res = await getSubAccountPageApi({page: {current: 1, size: 9999}})
  if (res.status === 0) {
    subAccountList.value = res.data.records
  }
}

// 创建时间范围选择
const dateCreateTimeRange = ref(null)
const handleCreateTimeDateChange = (val) => {
  if (val) {
    queryForm.value.createTimeStart = dayjs(val[0]).format('YYYY-MM-DD 00:00:00')
    queryForm.value.createTimeEnd = dayjs(val[1]).format('YYYY-MM-DD 23:59:59')
    getCircularPlanList()
  } else {
    queryForm.value.createTimeStart = null
    queryForm.value.createTimeEnd = null
    getCircularPlanList()
  }
}

// 新增循环计划
const selectMassTypeVisible = ref(false)
const addCircularPlan = () => {
  selectMassTypeVisible.value = true
}

// 执行明细
const rowData = ref(null)
const excuseDetailVisible = ref(false)
const handleExcuseDetail = (row) => {
  rowData.value = row
  excuseDetailVisible.value = true
}

// 复制循环计划
const handleCopyCircularPlan = (row) => {
  router.push({
    name: 'circularPlanCreate',
    query: {
      channelType: row.channelType,
      taskId: row.id
    }
  })
}

// 修改话术
const handleModifyScript = (row) => {
  router.push({
    name: 'circularPlanCreate',
    query: {
      channelType: row.channelType,
      taskId: row.id,
      mode: 'updateContent'
    }
  })
}

// 修改群发对象
const handleModifyMassSendingObject = (row) => {
  router.push({
    name: 'circularPlanCreate',
    query: {
      channelType: row.channelType,
      taskId: row.id,
      mode: 'updateObject'
    }
  })
}

// 取消计划
const handleCancelPlan = (row) => {
  ElMessageBox.confirm('提交后，剩余未发送的所有任务都会取消。', '是否确定取消本次群发计划？', {
    confirmButtonText: '确认',
    cancelButtonText: '取消',
    type: 'warning',
  }).then(async () => {
    try {
      const res = await cycleSendTaskCancel({taskId: row.id})
      if (res.status === 0) {
        ElMessage.success('任务已取消');
        await getCircularPlanList();
      }
    } catch (e) {
      console.log(e);
    }
  }).catch(() => {
  });
}

// 分页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getCircularPlanList()
  scrollToTop.value = true
}

// 分条
const handleUpdateCurrentSize = (val) => {
  queryForm.value.size = val
  getCircularPlanList()
  scrollToTop.value = true
}

const getDataList = async (syncRouteTaskName = false) => {
  if (syncRouteTaskName) {
    syncTaskNameFromRoute()
  }

  await getCircularPlanList()

  if (!subAccountList.value.length) {
    await getSubAccountList()
  }
}

onBeforeRouteLeave((to) => {
  if (!circularPlanRouteNames.has(to.name)) {
    resetListState()
    shouldReloadOnNextActivate.value = true
  }
})

onMounted(() => {
  getDataList(true)
})

onActivated(() => {
  if (consumeListRefreshFlag() || shouldReloadOnNextActivate.value) {
    shouldReloadOnNextActivate.value = false
    getDataList(true)
  }
})

defineExpose({
  getDataList,
})
</script>

<template>
  <div class="">
    <div ref="pageControlsRef">
      <el-form :model="queryForm" inline @keyup.enter="getCircularPlanList">
        <el-form-item label="循环计划：">
          <el-input v-model="queryForm.taskName" placeholder="请输入" style="width: 200px;" clearable @clear="getCircularPlanList"/>
        </el-form-item>
        <el-form-item label="状态：">
          <el-select v-model="queryForm.status" placeholder="请选择" style="width: 120px;" clearable @change="getCircularPlanList">
            <el-option label="未开始" :value="0"/>
            <el-option label="进行中" :value="1"/>
            <el-option label="已完成" :value="2"/>
            <el-option label="已取消" :value="3"/>
          </el-select>
        </el-form-item>
        <el-form-item label="社媒平台：">
          <el-select v-model="queryForm.channelType" placeholder="请选择" style="width: 120px;" clearable @change="getCircularPlanList">
            <el-option label="Facebook" value="messenger"/>
            <el-option label="Instagram" value="instagram"/>
          </el-select>
        </el-form-item>
        <el-form-item label="创建人：">
          <el-select
              v-model="queryForm.createdBy"
              placeholder="请选择"
              clearable
              style="width: 150px;"
              @change="getCircularPlanList"
          >
            <el-option
                v-for="item in subAccountList"
                :key="item.id"
                :label="item.employeeName"
                :value="item.id"
            />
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
        <el-form-item>
          <el-button color="#5861FE" @click="getCircularPlanList">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <div class="flex items-center">
        <el-text>操作：</el-text>
        <el-button color="#5861FE" @click="addCircularPlan">新增群发</el-button>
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
          :tooltip-config="tooltipConfig"
          :virtual-y-config="{enabled: true, gt: 50, scrollToTopOnChange: scrollToTop}"
          style="width: 100%"
      >
        <vxe-column type="seq" title="序号" width="60" fixed="left"/>
        <vxe-column field="taskName" title="循环计划" width="220" fixed="left"/>
        <vxe-column field="channelType" title="社媒平台" width="100">
          <template #default="{row}">
            <div v-if="row.channelType === 'instagram'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/instagram.png" alt=""/>
            </div>
            <div v-else-if="row.channelType === 'messenger'" class="flex items-center justify-center">
              <img class="w-4 h-4" src="@/assets/images/messenger3.png" alt=""/>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="status" title="状态" width="100">
          <template #default="{row}">
            <el-tag :type="row.status === 0 ? 'info' : row.status === 1 ? 'warning' : row.status === 2 ? 'success' : 'danger'">
              {{ row.status === 0 ? '未开始' : row.status === 1 ? '进行中' : row.status === 2 ? '已完成' : '已取消' }}
            </el-tag>
          </template>
        </vxe-column>
        <vxe-column field="startTime" title="开始日期" width="180"/>
        <vxe-column field="endTime" title="结束日期" width="180"/>
        <vxe-column field="progress" title="执行次数" width="250">
          <template #default="{row}">
            <div class="flex justify-center items-center w-full px-2">
              <span class="text-xs">总共{{ row.totalRoundCount || 0 }}次</span>
              <span class="text-gray-400 px-1">|</span>
              <span class="text-xs">已完成{{ row.completedRoundCount || 0 }}次</span>
              <span class="text-gray-400 px-1">|</span>
              <span class="text-xs">取消{{ row.cancelRoundCount || 0 }}次</span>
            </div>
          </template>
        </vxe-column>
        <vxe-column field="nextRoundSendTime" title="下一次执行时间" width="180"/>
        <vxe-column field="createdByName" title="创建人" width="120"/>
        <vxe-column field="createTime" title="创建时间" width="180"/>
        <vxe-column title="操作" width="150" fixed="right">
          <template #default="{row}">
            <div class="flex justify-center items-center">
              <el-link underline="never" type="primary" style="margin: 0 10px" @click="handleExcuseDetail(row)">执行明细</el-link>
              <el-dropdown>
                <div class="flex items-center">
                  <div class="text-primary">更多</div>
                  <el-icon color="#5861FE" class="rotate-90">
                    <MoreFilled/>
                  </el-icon>
                </div>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="handleCopyCircularPlan(row)">复制</el-dropdown-item>
                    <el-dropdown-item v-if="row.status === 0 || row.status === 1" @click="handleModifyScript(row)">修改话术</el-dropdown-item>
                    <el-dropdown-item v-if="row.status === 0 || row.status === 1" @click="handleModifyMassSendingObject(row)">修改群发对象</el-dropdown-item>
                    <el-dropdown-item v-if="row.status === 0 || row.status === 1" @click="handleCancelPlan(row)">取消计划</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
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
        task-type="circularPlan"
        :mass-type-visible="selectMassTypeVisible"
        @update:mass-type-visible="selectMassTypeVisible = $event"
    />

    <ExcuseDetailDrawer
        :row-data="rowData"
        :excuse-detail-visible="excuseDetailVisible"
        @update:excuse-detail-visible="excuseDetailVisible = $event"
    />
  </div>
</template>