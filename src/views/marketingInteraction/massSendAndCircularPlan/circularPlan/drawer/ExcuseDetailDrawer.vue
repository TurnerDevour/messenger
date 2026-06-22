<script setup>
import {getMassSendTaskPage} from "@/api/massSendTask.js";
import {VxeColumn, VxeTable} from "vxe-table";
import useTableHeight from "@/hooks/useTableHeight.js";
import useAvailableHeight from "@/hooks/useAvailableHeight.js";
import {InfoFilled} from "@element-plus/icons-vue";
import {useRouter} from "vue-router";
import {formatRate} from "@/utils/tools.js";

const router = useRouter();
const {tableHeight} = useTableHeight();
const pageControlsRef = ref()
const tableWrapperRef = ref()
const tableFooterRef = ref()
const {availableHeight: tableViewHeight, refreshAvailableHeight} = useAvailableHeight(tableHeight, [], {
  containerRef: tableWrapperRef,
  observeRefs: [pageControlsRef],
  bottomRefs: [tableFooterRef],
  minHeight: 180,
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

  ;[120, 320, 640].forEach((delay) => {
    const timer = setTimeout(() => {
      void refreshAvailableHeight()
    }, delay)
    heightRefreshTimers.push(timer)
  })
}

const props = defineProps({
  rowData: {
    type: Object,
    default: null
  },
  excuseDetailVisible: {
    type: Boolean,
    default: false
  }
})
const emit = defineEmits(['update:excuseDetailVisible'])

watch(() => props.excuseDetailVisible, (newValue) => {
  if (newValue) {
    scheduleHeightRefresh()
    getExcuseDetailList()
  }
})

const intervalWeekText = computed(() => {
  const intervalWeekMap = {
    1: '每周',
    2: '周两周',
    3: '周三周',
    4: '周四周',
  }

  if (!props.rowData?.intervalWeek) {
    return ''
  }

  return intervalWeekMap[props.rowData.intervalWeek] || ''
})
const dayOfWeekText = computed(() => {
  const weekMap = {
    '1': '一',
    '2': '二',
    '3': '三',
    '4': '四',
    '5': '五',
    '6': '六',
    '7': '日'
  }

  if (!props.rowData?.dayOfWeek) {
    return ''
  }

  return String(props.rowData.dayOfWeek)
      .split(',')
      .map(item => item.trim())
      .filter(item => weekMap[item])
      .map(item => weekMap[item])
      .join('、')
})
const sendTimeText = computed(() => {
  const hour = props.rowData?.sendTimeHour
  const minute = props.rowData?.sendTimeMinute

  if (hour === null || hour === undefined || minute === null || minute === undefined) {
    return ''
  }

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
})
const channelTypeText = computed(() => {
  const channelTypeMap = {
    'messenger': 'Facebook',
    'instagram': 'Instagram',
  }

  if (!props.rowData?.channelType) {
    return ''
  }

  return channelTypeMap[props.rowData.channelType] || ''
})

// 获取执行详情
const scrollToTop = ref(false)
const tooltipConfig = ref({
  theme: 'dark',
  maxWidth: 400,
  maxHeight: 300
})
const tableRef = ref()
const loading = ref(false)
const dataList = ref([])
const total = ref(0)
const queryForm = ref({
  cycleTaskId: null,
  current: 1,
  size: 100
})
const getExcuseDetailList = async () => {
  queryForm.value.cycleTaskId = props.rowData?.id
  loading.value = true
  try {
    const res = await getMassSendTaskPage(queryForm.value)
    if (res.status === 0) {
      console.log(res)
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

// 分页
const handleUpdateCurrentPage = (val) => {
  queryForm.value.current = val
  getExcuseDetailList()
  scrollToTop.value = true
}

// 分条
const handleUpdateCurrentSize = (val) => {
  queryForm.value.size = val
  getExcuseDetailList()
  scrollToTop.value = true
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


const handleClose = () => {
  emit('update:excuseDetailVisible', false)
}

onBeforeUnmount(() => {
  clearHeightRefreshTimers()
})

</script>

<template>
  <CustomDrawer
      size="70%"
      title="查看执行明细"
      :model-value="excuseDetailVisible"
      :with-header="true"
      :show-footer="false"
      :show-close-icon="false"
      :destroy-on-close="true"
      @close="handleClose"
  >
    <div class="px-3">
      <div ref="pageControlsRef" class="py-3">
        <el-descriptions>
          <el-descriptions-item label="循环计划:">{{ rowData?.taskName }}</el-descriptions-item>
          <el-descriptions-item label="循环规则:">{{ intervalWeekText }}[{{ dayOfWeekText }}]{{ sendTimeText }}执行</el-descriptions-item>
          <el-descriptions-item label="时区:">亚洲/上海(GMT+08:00)</el-descriptions-item>
          <el-descriptions-item label="开始日期:">{{ rowData?.startTime }}</el-descriptions-item>
          <el-descriptions-item label="结束日期:">{{ rowData?.endTime }}</el-descriptions-item>
          <el-descriptions-item label="社媒平台:">{{ channelTypeText }}</el-descriptions-item>
        </el-descriptions>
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
          <vxe-column field="taskName" title="任务名称" width="300" fixed="left">
            <template #default="{row}">
              <div class="cursor-pointer truncate text-[#5861FE] w-full" @click="handleTaskDetail(row)">
                {{ row.taskName }}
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
    </div>
  </CustomDrawer>
</template>

<style scoped lang="scss">

</style>
